# missionmischief-food — Repo Roadmap & Handoff Notes

## What This Repo Is

Brand location data for Mission Mischief — food locations.
Fast food, diners, and grocery stores.
All food-adjacent missions live here.
Pulls from Overture Maps Places via AWS Athena. Serves via GitHub Pages.

Fetch URL:
```
https://mission-mischief.github.io/missionmischief-food/data/food.json
```

---

## Brands Covered

| Category | Brands |
|---|---|
| Fast Food | McDonald's, Burger King, Wendy's, Taco Bell, Chick-fil-A, Subway, Chipotle, Sonic, Jack in the Box, Whataburger, In-N-Out Burger, Five Guys, Shake Shack, Popeyes, KFC, Panda Express, Raising Cane's, Wingstop |
| Diner | Denny's, IHOP, Waffle House, Cracker Barrel, Village Inn, Bob Evans, Perkins, Shari's |
| Grocery | Walmart, Target, Kroger, Safeway, Albertsons, Publix, H-E-B, Whole Foods Market, Trader Joe's, Aldi, Costco, Meijer, Wegmans |

---

## Missions That Use This Data

- M31 — American Pie: Order apple pie at local diner, point at it with two fingers
- M32 — Give A Piece: Buy pie for stranger at diner

New missions unlocked by this data:
- Fast food chaos — order something that doesn't exist with complete confidence
- Grocery store mission — fill cart with only items that start with same letter
- Costco mission — eat every free sample, rate each one dramatically out loud

Confession templates:
```
M31: #iorderedapplepieata[LOCATION]andpointedatitlikeownedtheplace
M32: #iboughtacompletestrangerpieat[LOCATION]andleftbeforetheycouldsaythankyou
```

---

## Data Source

Overture Maps Places Dataset — same Athena setup as missionmischief-coffee.
See missionmischief-coffee ROADMAP.md for full Athena setup instructions.
Org-level secrets handle AWS credentials.

---

## Repo Structure

```
missionmischief-food/
├── data/
│   └── food.json
├── scripts/
│   └── fetch-food.js
├── .github/
│   └── workflows/
│       └── refresh.yml
└── ROADMAP.md
```

---

## The Athena Query

```sql
SELECT
  id,
  names.primary AS name,
  brand.name AS brand,
  categories.primary AS category,
  addresses.list[1].element.freeform AS address,
  addresses.list[1].element.locality AS city,
  addresses.list[1].element.region AS state,
  addresses.list[1].element.postcode AS zip,
  ST_X(ST_GeomFromBinary(geometry)) AS lng,
  ST_Y(ST_GeomFromBinary(geometry)) AS lat,
  websites.list[1].element AS website,
  phones.list[1].element AS phone
FROM overture.release__2025_01_22.place
WHERE addresses.list[1].element.country = 'US'
AND brand.name IN (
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
```

---

## Brand → Subtype Mapping

```js
const BRAND_SUBTYPES = {
  'McDonald\'s': 'fast_food', 'Burger King': 'fast_food',
  'Wendy\'s': 'fast_food', 'Taco Bell': 'fast_food',
  'Chick-fil-A': 'fast_food', 'Subway': 'fast_food',
  'Chipotle Mexican Grill': 'fast_food', 'Sonic Drive-In': 'fast_food',
  'Jack in the Box': 'fast_food', 'Whataburger': 'fast_food',
  'In-N-Out Burger': 'fast_food', 'Five Guys': 'fast_food',
  'Shake Shack': 'fast_food', 'Popeyes': 'fast_food',
  'KFC': 'fast_food', 'Panda Express': 'fast_food',
  'Raising Cane\'s Chicken Fingers': 'fast_food', 'Wingstop': 'fast_food',
  'Denny\'s': 'diner', 'IHOP': 'diner', 'Waffle House': 'diner',
  'Cracker Barrel': 'diner', 'Village Inn': 'diner',
  'Bob Evans': 'diner', 'Perkins': 'diner', 'Shari\'s': 'diner',
  'Walmart': 'grocery', 'Target': 'grocery', 'Kroger': 'grocery',
  'Safeway': 'grocery', 'Albertsons': 'grocery', 'Publix': 'grocery',
  'H-E-B': 'grocery', 'Whole Foods Market': 'grocery',
  'Trader Joe\'s': 'grocery', 'Aldi': 'grocery', 'Costco': 'grocery',
  'Meijer': 'grocery', 'Wegmans': 'grocery'
};
```

---

## Output Schema

```json
{
  "id": "food_tx_austin_whataburger_001",
  "name": "Whataburger",
  "brand": "Whataburger",
  "type": "food",
  "subtype": "fast_food",
  "address": "1234 Congress Ave",
  "city": "Austin",
  "state": "TX",
  "zip": "78701",
  "lat": 30.2672,
  "lng": -97.7431,
  "website": "https://www.whataburger.com",
  "phone": "(512) 555-0123",
  "verified": false,
  "active": true,
  "flagged": false,
  "flagCount": 0,
  "ratingAvg": null,
  "ratingCount": 0,
  "overtureId": "08f2a100...",
  "lastUpdated": "2025-01-01"
}
```

---

## GitHub Action — .github/workflows/refresh.yml

```yaml
name: Refresh Food Data

on:
  schedule:
    - cron: '0 4 1 */3 *'   # Quarterly — offset 2hrs from coffee repo
  workflow_dispatch:

jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Install dependencies
        run: npm install
      - name: Fetch food locations from Overture
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          AWS_DEFAULT_REGION: us-east-1
          ATHENA_OUTPUT_BUCKET: ${{ secrets.ATHENA_OUTPUT_BUCKET }}
        run: node scripts/fetch-food.js
      - name: Commit updated data
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add data/food.json
          git diff --staged --quiet || git commit -m "chore: refresh food data $(date -u +%Y-%m-%d)"
          git push
```

---

## package.json

```json
{
  "name": "missionmischief-food",
  "version": "1.0.0",
  "type": "module",
  "scripts": { "fetch": "node scripts/fetch-food.js" },
  "dependencies": {
    "@aws-sdk/client-athena": "^3.0.0",
    "@aws-sdk/client-s3": "^3.0.0"
  }
}
```

---

## First Run Checklist

- [ ] Athena connection already set up (shared from coffee repo)
- [ ] Create repo under mission-mischief org
- [ ] Enable GitHub Pages + `.nojekyll` + `_config.yml`
- [ ] `npm install` + `npm run fetch` locally
- [ ] Commit and push `data/food.json`
- [ ] Add GitHub Action
- [ ] Confirm live at GitHub Pages URL

---

## Status
- [ ] Repo created
- [ ] Initial data seeded
- [ ] GitHub Action running
- [ ] GitHub Pages live
