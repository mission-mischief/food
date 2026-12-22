# food

Standalone data repo for [Mission Mischief](https://missionmischief.online) — a community discovery game that sends players on real-world missions at real nearby locations.

Covers fast food, diners, and grocery stores across the US.

**Live data:** https://mission-mischief.github.io/food/data/food.json

**Records:** <!-- RECORD_COUNT_START -->90102<!-- RECORD_COUNT_END -->

---

## Schema

```json
{
  "id": "food_ny_albany_mcdonalds_a1b2c3",
  "name": "McDonald's",
  "brand": "McDonald's",
  "type": "food",
  "subtype": "fast_food",
  "address": "123 Main St",
  "city": "Albany",
  "state": "NY",
  "zip": "12201",
  "lat": 42.6526,
  "lng": -73.7562,
  "phone": "+15185551234",
  "website": "https://www.mcdonalds.com/...",
  "hasEvents": false,
  "overtureId": "abc123-...",
  "lastUpdated": "2025-01-06"
}
```

| Field | Type | Notes |
|---|---|---|
| `id` | string | `food_{state}_{city}_{brand}_{suffix}` |
| `name` | string | |
| `brand` | string | Chain brand name |
| `type` | string | Always `food` |
| `subtype` | string | `fast_food`, `diner`, or `grocery` |
| `address` | string\|null | |
| `city` | string\|null | |
| `state` | string\|null | |
| `zip` | string\|null | |
| `lat` | number | |
| `lng` | number | |
| `phone` | string\|null | |
| `website` | string\|null | |
| `hasEvents` | boolean | Always `false` |
| `overtureId` | string\|null | Overture Maps place ID |
| `lastUpdated` | string | ISO date |

> Future fields to consider: `verified`, `active`, `flagged`, `flagCount`, `ratingAvg`, `ratingCount` — for moderation and user ratings once that system is built.

---

## Brands

| Subtype | Brands |
|---|---|
| `fast_food` | McDonald's, Burger King, Wendy's, Taco Bell, Chick-fil-A, Subway, Chipotle, Sonic, Jack in the Box, Whataburger, In-N-Out Burger, Five Guys, Shake Shack, Popeyes, KFC, Panda Express, Raising Cane's, Wingstop |
| `diner` | Denny's, IHOP, Waffle House, Cracker Barrel, Village Inn, Bob Evans, Perkins, Shari's |
| `grocery` | Walmart, Target, Kroger, Safeway, Albertsons, Publix, H-E-B, Whole Foods Market, Trader Joe's, Aldi, Costco, Meijer, Wegmans |

---

## Refresh schedule

GitHub Action runs quarterly. Validates ≥ 70,000 records before committing.

---

## Data source

Location data sourced from the **Overture Maps Foundation Places dataset** via **AWS Athena**.

> Overture Maps Foundation — [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/)

---

## License

MIT © 2026 Loyal9 LLC
