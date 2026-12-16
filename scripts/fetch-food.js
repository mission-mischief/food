import 'dotenv/config';
import { AthenaClient, StartQueryExecutionCommand, GetQueryExecutionCommand, GetQueryResultsCommand } from '@aws-sdk/client-athena';
import { writeFileSync, mkdirSync } from 'fs';

const athena = new AthenaClient({ region: process.env.AWS_DEFAULT_REGION || 'us-east-1' });
const OUTPUT_BUCKET = process.env.ATHENA_OUTPUT_BUCKET;

const BRAND_SUBTYPES = {
  "McDonald's": 'fast_food', 'Burger King': 'fast_food',
  "Wendy's": 'fast_food', 'Taco Bell': 'fast_food',
  'Chick-fil-A': 'fast_food', 'Subway': 'fast_food',
  'Chipotle Mexican Grill': 'fast_food', 'Sonic Drive-In': 'fast_food',
  'Jack in the Box': 'fast_food', 'Whataburger': 'fast_food',
  'In-N-Out Burger': 'fast_food', 'Five Guys': 'fast_food',
  'Shake Shack': 'fast_food', 'Popeyes': 'fast_food',
  'KFC': 'fast_food', 'Panda Express': 'fast_food',
  "Raising Cane's Chicken Fingers": 'fast_food', 'Wingstop': 'fast_food',
  "Denny's": 'diner', 'IHOP': 'diner', 'Waffle House': 'diner',
  'Cracker Barrel': 'diner', 'Village Inn': 'diner',
  'Bob Evans': 'diner', 'Perkins': 'diner', "Shari's": 'diner',
  'Walmart': 'grocery', 'Target': 'grocery', 'Kroger': 'grocery',
  'Safeway': 'grocery', 'Albertsons': 'grocery', 'Publix': 'grocery',
  'H-E-B': 'grocery', 'Whole Foods Market': 'grocery',
  "Trader Joe's": 'grocery', 'Aldi': 'grocery', 'Costco': 'grocery',
  'Meijer': 'grocery', 'Wegmans': 'grocery'
};

const QUERY = `
SELECT
  id,
  names.primary AS name,
  brand.names.primary AS brand,
  categories.primary AS category,
  addresses[1].freeform AS address,
  addresses[1].locality AS city,
  addresses[1].region AS state,
  addresses[1].postcode AS zip,
  to_hex(cast(geometry AS varbinary)) AS geometry,
  websites[1] AS website,
  phones[1] AS phone
FROM overture.places
WHERE addresses[1].country = 'US'
AND brand.names.primary IN (
  'McDonald''s','Burger King','Wendy''s','Taco Bell','Chick-fil-A',
  'Subway','Chipotle Mexican Grill','Sonic Drive-In','Jack in the Box',
  'Whataburger','In-N-Out Burger','Five Guys','Shake Shack','Popeyes',
  'KFC','Panda Express','Raising Cane''s Chicken Fingers','Wingstop',
  'Denny''s','IHOP','Waffle House','Cracker Barrel','Village Inn',
  'Bob Evans','Perkins','Shari''s',
  'Walmart','Target','Kroger','Safeway','Albertsons','Publix',
  'H-E-B','Whole Foods Market','Trader Joe''s','Aldi','Costco',
  'Meijer','Wegmans'
)
`;

function parsePoint(geometry) {
  if (!geometry) return null;
  try {
    const buf = Buffer.from(geometry, 'hex');
    if (buf.length < 21) return null;
    const lng = buf.readDoubleLE(5);
    const lat = buf.readDoubleLE(13);
    if (!isFinite(lng) || !isFinite(lat)) return null;
    return { lng, lat };
  } catch { return null; }
}

function slugify(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

async function waitForQuery(queryExecutionId) {
  while (true) {
    const { QueryExecution } = await athena.send(new GetQueryExecutionCommand({ QueryExecutionId: queryExecutionId }));
    const state = QueryExecution.Status.State;
    if (state === 'SUCCEEDED') return;
    if (state === 'FAILED' || state === 'CANCELLED') {
      throw new Error(`Query ${state}: ${QueryExecution.Status.StateChangeReason}`);
    }
    await new Promise(r => setTimeout(r, 3000));
  }
}

async function fetchAllResults(queryExecutionId) {
  const rows = [];
  let nextToken;
  let headers;

  do {
    const params = { QueryExecutionId: queryExecutionId, MaxResults: 1000 };
    if (nextToken) params.NextToken = nextToken;
    const result = await athena.send(new GetQueryResultsCommand(params));

    if (!headers) {
      headers = result.ResultSet.ResultSetMetadata.ColumnInfo.map(c => c.Name);
      result.ResultSet.Rows.slice(1).forEach(r => rows.push(r));
    } else {
      result.ResultSet.Rows.forEach(r => rows.push(r));
    }
    nextToken = result.NextToken;
  } while (nextToken);

  return { headers, rows };
}

function rowToObject(headers, row) {
  const obj = {};
  headers.forEach((h, i) => { obj[h] = row.Data[i]?.VarCharValue ?? null; });
  return obj;
}

async function main() {
  console.log('Starting Athena query...');

  const { QueryExecutionId } = await athena.send(new StartQueryExecutionCommand({
    QueryString: QUERY,
    ResultConfiguration: { OutputLocation: `s3://${OUTPUT_BUCKET}/athena-results/` }
  }));

  console.log(`Query ID: ${QueryExecutionId}`);
  await waitForQuery(QueryExecutionId);
  console.log('Query succeeded. Fetching results...');

  const { headers, rows } = await fetchAllResults(QueryExecutionId);
  console.log(`Fetched ${rows.length} rows`);

  const today = new Date().toISOString().slice(0, 10);

  const places = rows.map(row => {
    const r = rowToObject(headers, row);
    const brand = r.brand || '';
    const state = (r.state || '').replace(/^US-/, '');
    const coords = parsePoint(r.geometry);
    if (!coords) return null;

    const suffix = (r.id || '').slice(-6) || Math.random().toString(36).slice(2, 8);
    return {
      id: `food_${slugify(state)}_${slugify(r.city)}_${slugify(brand)}_${suffix}`,
      name: r.name || brand,
      brand,
      type: 'food',
      subtype: BRAND_SUBTYPES[brand] || 'other',
      address: r.address || null,
      city: r.city || null,
      state,
      zip: r.zip || null,
      lat: coords.lat,
      lng: coords.lng,
      website: r.website || null,
      phone: r.phone || null,
      verified: false,
      active: true,
      flagged: false,
      flagCount: 0,
      ratingAvg: null,
      ratingCount: 0,
      overtureId: r.id || null,
      lastUpdated: today
    };
  }).filter(Boolean);

  mkdirSync('data', { recursive: true });
  writeFileSync('data/food.json', JSON.stringify(places, null, 2));
  console.log(`Wrote ${places.length} places to data/food.json`);
}

main().catch(err => { console.error(err); process.exit(1); });
