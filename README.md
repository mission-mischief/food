# missionmischief-food

Food location data for the Mission Mischief app — covering fast food, diners, and grocery stores across the US.

Serves a static `food.json` via GitHub Pages, refreshed quarterly via GitHub Actions.

## Data

```
https://mission-mischief.github.io/missionmischief-food/data/food.json
```

Each record includes brand, category, address, coordinates, and metadata fields used by Mission Mischief missions.

## Brands

| Category | Brands |
|---|---|
| Fast Food | McDonald's, Burger King, Wendy's, Taco Bell, Chick-fil-A, Subway, Chipotle, Sonic, Jack in the Box, Whataburger, In-N-Out Burger, Five Guys, Shake Shack, Popeyes, KFC, Panda Express, Raising Cane's, Wingstop |
| Diner | Denny's, IHOP, Waffle House, Cracker Barrel, Village Inn, Bob Evans, Perkins, Shari's |
| Grocery | Walmart, Target, Kroger, Safeway, Albertsons, Publix, H-E-B, Whole Foods Market, Trader Joe's, Aldi, Costco, Meijer, Wegmans |

## Data Source

Location data is sourced from the [Overture Maps Foundation Places dataset](https://overturemaps.org/), queried via AWS Athena.

> Overture Maps data is made available under the [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/) license.

## License

MIT © 2026 [Loyal9 LLC](https://loyal9.com)
