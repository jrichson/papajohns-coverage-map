# Papa Johns US Location Coverage Analysis

**Generated:** January 1, 2026
**Data Source:** Yext API (Papa Johns official store locator)

---

## Summary Statistics

| Metric | Value |
|--------|-------|
| **Total US Locations** | 3,497 |
| **Locations with Overlapping Coverage** | 2,848 (81.4%) |
| **Total Overlapping Pairs** | 10,207 |
| **States/Territories Covered** | 51 (50 states + DC) |

---

## Coverage Analysis

### What This Means

- **81.4% of Papa Johns locations** have at least one other location within a 10-mile diameter (5-mile radius overlap)
- This indicates **high market density** in most areas
- The 10,207 overlap pairs suggest significant coverage redundancy in urban/suburban markets

### Locations by State (Top 15)

| Rank | State | Locations | % of Total |
|------|-------|-----------|------------|
| 1 | Florida | 324 | 9.3% |
| 2 | Texas | 256 | 7.3% |
| 3 | California | 213 | 6.1% |
| 4 | Georgia | 200 | 5.7% |
| 5 | North Carolina | 193 | 5.5% |
| 6 | Ohio | 181 | 5.2% |
| 7 | Virginia | 150 | 4.3% |
| 8 | Indiana | 146 | 4.2% |
| 9 | Pennsylvania | 119 | 3.4% |
| 10 | Tennessee | 117 | 3.3% |
| 11 | Kentucky | 111 | 3.2% |
| 12 | Illinois | 108 | 3.1% |
| 13 | Maryland | 100 | 2.9% |
| 14 | New York | 99 | 2.8% |
| 15 | Alabama | 96 | 2.7% |

### States with Lowest Coverage

| State | Locations |
|-------|-----------|
| Vermont | 1 |
| New Hampshire | 4 |
| Rhode Island | 5 |
| Maine | 5 |
| South Dakota | 9 |

---

## Overlap Analysis

### Highest Overlap Concentrations

Metropolitan areas with the most overlapping store coverage:
1. **Miami/South Florida** - Dense cluster of overlapping coverage
2. **Atlanta Metro** - Extensive overlap throughout the metro
3. **Los Angeles Basin** - Heavy saturation with multiple overlaps
4. **Houston/Dallas-Fort Worth** - Major Texas metros show significant overlap
5. **Washington D.C./Baltimore Corridor** - Continuous overlapping coverage

### Notes on Data Quality

Some locations appear to have **duplicate entries** at identical coordinates (0.00 miles apart). These may represent:
- Data entry variations (e.g., "St Joseph" vs "Saint Joseph")
- Temporary/seasonal locations at same address
- Ghost kitchens or co-located operations

---

## Files Included

| File | Description |
|------|-------------|
| `locations.json` | All 3,497 US locations with coordinates |
| `overlaps.json` | All 10,207 overlapping location pairs |
| `summary.json` | Statistics summary by state |
| `index.html` | Interactive map visualization |
| `screenshot.png` | Map overview screenshot |

---

## How to Use the Map

1. Open `index.html` in a web browser (requires local server for JSON loading)
2. **Toggle Controls:**
   - Show/hide 5-mile radius circles
   - Highlight/unhighlight overlapping zones
   - Enable/disable marker clustering
3. **Filter by State:** Select a state to zoom and filter
4. **Click Markers:** View location details and overlap information
5. **Export Data:** Download overlap pair data as JSON

### Running Locally

```bash
cd papajohns-map
npx serve -p 3000
# Then open http://localhost:3000
```

---

## Data Schema

### locations.json
```json
{
  "id": "string",
  "name": "Papa Johns Pizza",
  "address": "street address",
  "city": "city name",
  "state": "XX",
  "zip": "XXXXX",
  "country": "US",
  "phone": "+1XXXXXXXXXX",
  "lat": 00.0000000,
  "lng": -00.0000000,
  "hours": { ... },
  "url": "store page URL"
}
```

### overlaps.json
```json
{
  "location1": { "id", "address", "city", "state", "lat", "lng" },
  "location2": { "id", "address", "city", "state", "lat", "lng" },
  "distance_miles": "X.XX"
}
```
