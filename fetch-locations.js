/**
 * Papa Johns US Location Fetcher
 * Uses the Yext API to fetch all US Papa Johns locations with coordinates
 */

const https = require('https');
const fs = require('fs');

const API_KEY = 'c6ca3cce7f13b34701a25cba845759be';
const BASE_URL = 'https://liveapi.yext.com/v2/accounts/me/entities';
const LIMIT = 50; // Max allowed by API

function fetchPage(offset = 0) {
  return new Promise((resolve, reject) => {
    const filter = encodeURIComponent(JSON.stringify({
      "address.countryCode": { "$eq": "US" }
    }));

    const url = `${BASE_URL}?api_key=${API_KEY}&entityTypes=location&limit=${LIMIT}&offset=${offset}&filter=${filter}&v=20231001`;

    https.get(url, (response) => {
      let data = '';
      response.on('data', chunk => data += chunk);
      response.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve(json);
        } catch (e) {
          reject(new Error(`Failed to parse JSON: ${e.message}`));
        }
      });
    }).on('error', reject);
  });
}

function extractLocationData(entity) {
  const address = entity.address || {};
  const geo = entity.geocodedCoordinate || entity.yextDisplayCoordinate || {};

  return {
    id: entity.meta?.id || entity.id || `pj-${Date.now()}`,
    name: entity.name || 'Papa Johns Pizza',
    address: [address.line1, address.line2].filter(Boolean).join(', '),
    city: address.city || '',
    state: address.region || '',
    zip: address.postalCode || '',
    country: address.countryCode || 'US',
    phone: entity.mainPhone || '',
    lat: geo.latitude || null,
    lng: geo.longitude || null,
    hours: entity.hours || null,
    url: entity.c_pagesURL || null
  };
}

async function fetchAllLocations() {
  console.log('='.repeat(60));
  console.log('Papa Johns US Location Fetcher (Yext API)');
  console.log('='.repeat(60));

  const allLocations = [];
  let offset = 0;
  let totalCount = null;

  console.log('\nFetching locations...');

  while (true) {
    process.stdout.write(`\rFetching offset ${offset}...`);

    try {
      const response = await fetchPage(offset);

      if (response.meta?.errors?.length > 0) {
        console.error('\nAPI Error:', response.meta.errors);
        break;
      }

      const entities = response.response?.entities || [];

      if (totalCount === null) {
        totalCount = response.response?.count || 0;
        console.log(`\nTotal locations available: ${totalCount}`);
      }

      if (entities.length === 0) {
        break;
      }

      for (const entity of entities) {
        const location = extractLocationData(entity);
        if (location.lat && location.lng) {
          allLocations.push(location);
        }
      }

      process.stdout.write(`\rFetched ${allLocations.length} locations...`);

      offset += LIMIT;

      if (offset >= totalCount) {
        break;
      }

      // Small delay to be respectful to the API
      await new Promise(resolve => setTimeout(resolve, 100));

    } catch (error) {
      console.error(`\nError at offset ${offset}:`, error.message);
      // Retry once after a longer delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      continue;
    }
  }

  console.log(`\n\nTotal locations fetched: ${allLocations.length}`);

  // Filter to only US locations (double-check)
  const usLocations = allLocations.filter(loc =>
    loc.country === 'US' && loc.lat && loc.lng
  );

  console.log(`US locations with coordinates: ${usLocations.length}`);

  // Save to JSON
  fs.writeFileSync('locations.json', JSON.stringify(usLocations, null, 2));
  console.log('\nSaved to locations.json');

  // Generate state summary
  const byState = {};
  usLocations.forEach(loc => {
    byState[loc.state] = (byState[loc.state] || 0) + 1;
  });

  console.log('\n' + '='.repeat(60));
  console.log('LOCATIONS BY STATE');
  console.log('='.repeat(60));

  const sortedStates = Object.entries(byState)
    .sort((a, b) => b[1] - a[1]);

  for (const [state, count] of sortedStates) {
    console.log(`  ${state}: ${count}`);
  }

  // Save summary
  const summary = {
    totalLocations: usLocations.length,
    fetchDate: new Date().toISOString(),
    byState: Object.fromEntries(sortedStates),
    topStates: sortedStates.slice(0, 10)
  };

  fs.writeFileSync('summary.json', JSON.stringify(summary, null, 2));
  console.log('\nSaved summary to summary.json');

  return usLocations;
}

fetchAllLocations().catch(console.error);
