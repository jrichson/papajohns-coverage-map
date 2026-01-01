/**
 * Papa Johns Store Location Scraper
 * Collects all US locations with coordinates from locations.papajohns.com
 */

const https = require('https');
const fs = require('fs');

const US_STATES = [
  'al', 'ak', 'az', 'ar', 'ca', 'co', 'ct', 'de', 'fl', 'ga',
  'hi', 'id', 'il', 'in', 'ia', 'ks', 'ky', 'la', 'me', 'md',
  'ma', 'mi', 'mn', 'ms', 'mo', 'mt', 'ne', 'nv', 'nh', 'nj',
  'nm', 'ny', 'nc', 'nd', 'oh', 'ok', 'or', 'pa', 'ri', 'sc',
  'sd', 'tn', 'tx', 'ut', 'vt', 'va', 'wa', 'wv', 'wi', 'wy', 'dc'
];

const STATE_NAMES = {
  'al': 'Alabama', 'ak': 'Alaska', 'az': 'Arizona', 'ar': 'Arkansas',
  'ca': 'California', 'co': 'Colorado', 'ct': 'Connecticut', 'de': 'Delaware',
  'fl': 'Florida', 'ga': 'Georgia', 'hi': 'Hawaii', 'id': 'Idaho',
  'il': 'Illinois', 'in': 'Indiana', 'ia': 'Iowa', 'ks': 'Kansas',
  'ky': 'Kentucky', 'la': 'Louisiana', 'me': 'Maine', 'md': 'Maryland',
  'ma': 'Massachusetts', 'mi': 'Michigan', 'mn': 'Minnesota', 'ms': 'Mississippi',
  'mo': 'Missouri', 'mt': 'Montana', 'ne': 'Nebraska', 'nv': 'Nevada',
  'nh': 'New Hampshire', 'nj': 'New Jersey', 'nm': 'New Mexico', 'ny': 'New York',
  'nc': 'North Carolina', 'nd': 'North Dakota', 'oh': 'Ohio', 'ok': 'Oklahoma',
  'or': 'Oregon', 'pa': 'Pennsylvania', 'ri': 'Rhode Island', 'sc': 'South Carolina',
  'sd': 'South Dakota', 'tn': 'Tennessee', 'tx': 'Texas', 'ut': 'Utah',
  'vt': 'Vermont', 'va': 'Virginia', 'wa': 'Washington', 'wv': 'West Virginia',
  'wi': 'Wisconsin', 'wy': 'Wyoming', 'dc': 'District of Columbia'
};

const locations = [];
let processedCount = 0;
let errorCount = 0;

function fetch(url) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    }, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        fetch(response.headers.location).then(resolve).catch(reject);
        return;
      }
      let data = '';
      response.on('data', chunk => data += chunk);
      response.on('end', () => resolve(data));
    });
    request.on('error', reject);
    request.setTimeout(30000, () => {
      request.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Extract store URLs from state/city pages
function extractStoreUrls(html, baseUrl) {
  const urls = [];
  // Match location links - they contain full path to individual stores
  const linkRegex = /href="(\/united-states\/[a-z]{2}\/\d{5}\/[^"]+)"/gi;
  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    const path = match[1];
    // Only include if it looks like a store page (has address component after zip)
    const parts = path.split('/');
    if (parts.length >= 6) { // /united-states/state/zip/city/address
      urls.push('https://locations.papajohns.com' + path);
    }
  }
  return [...new Set(urls)]; // Remove duplicates
}

// Extract coordinates and details from individual store page
function extractStoreData(html, url) {
  const data = {
    url: url,
    name: 'Papa Johns Pizza',
    address: null,
    city: null,
    state: null,
    zip: null,
    phone: null,
    lat: null,
    lng: null
  };

  // Try to find JSON-LD schema data first
  const jsonLdMatch = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
  if (jsonLdMatch) {
    try {
      const jsonData = JSON.parse(jsonLdMatch[1]);
      if (jsonData.geo) {
        data.lat = parseFloat(jsonData.geo.latitude);
        data.lng = parseFloat(jsonData.geo.longitude);
      }
      if (jsonData.address) {
        data.address = jsonData.address.streetAddress;
        data.city = jsonData.address.addressLocality;
        data.state = jsonData.address.addressRegion;
        data.zip = jsonData.address.postalCode;
      }
      if (jsonData.telephone) {
        data.phone = jsonData.telephone;
      }
    } catch (e) {}
  }

  // Fallback: extract lat/lng from various patterns
  if (!data.lat || !data.lng) {
    // Pattern 1: data attributes
    const latMatch = html.match(/data-lat[itude]*=["']?([-\d.]+)/i);
    const lngMatch = html.match(/data-l[o]?ng[itude]*=["']?([-\d.]+)/i);
    if (latMatch && lngMatch) {
      data.lat = parseFloat(latMatch[1]);
      data.lng = parseFloat(lngMatch[1]);
    }
  }

  if (!data.lat || !data.lng) {
    // Pattern 2: latitude/longitude in JSON
    const latJsonMatch = html.match(/"latitude":\s*([-\d.]+)/i);
    const lngJsonMatch = html.match(/"longitude":\s*([-\d.]+)/i);
    if (latJsonMatch && lngJsonMatch) {
      data.lat = parseFloat(latJsonMatch[1]);
      data.lng = parseFloat(lngJsonMatch[1]);
    }
  }

  if (!data.lat || !data.lng) {
    // Pattern 3: geo coordinates in various formats
    const geoMatch = html.match(/geo[":{\s]+"?latitude[":]+\s*([-\d.]+)[\s\S]*?longitude[":]+\s*([-\d.]+)/i);
    if (geoMatch) {
      data.lat = parseFloat(geoMatch[1]);
      data.lng = parseFloat(geoMatch[2]);
    }
  }

  // Extract address from URL if not found
  if (!data.city || !data.state || !data.zip) {
    const urlParts = url.match(/\/united-states\/([a-z]{2})\/(\d{5})\/([^/]+)/i);
    if (urlParts) {
      data.state = urlParts[1].toUpperCase();
      data.zip = urlParts[2];
      data.city = urlParts[3].replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }
  }

  // Extract phone if not found
  if (!data.phone) {
    const phoneMatch = html.match(/tel:([^"]+)"|href="tel:([^"]+)"/i);
    if (phoneMatch) {
      data.phone = phoneMatch[1] || phoneMatch[2];
    }
  }

  // Extract full address from page content
  if (!data.address) {
    const addressMatch = html.match(/<span[^>]*class="[^"]*address[^"]*"[^>]*>([^<]+)</i) ||
                         html.match(/<address[^>]*>([^<]+)</i);
    if (addressMatch) {
      data.address = addressMatch[1].trim();
    }
  }

  return data;
}

async function scrapeState(stateCode) {
  const stateUrl = `https://locations.papajohns.com/united-states/${stateCode}`;
  console.log(`\nScraping ${STATE_NAMES[stateCode]} (${stateCode.toUpperCase()})...`);

  try {
    const stateHtml = await fetch(stateUrl);
    let storeUrls = extractStoreUrls(stateHtml, stateUrl);

    // If no direct store URLs, need to go through cities
    if (storeUrls.length === 0) {
      // Extract city links
      const cityRegex = /href="(\/united-states\/[a-z]{2}\/[^"]+)"/gi;
      const cityUrls = [];
      let match;
      while ((match = cityRegex.exec(stateHtml)) !== null) {
        cityUrls.push('https://locations.papajohns.com' + match[1]);
      }

      // Scrape each city page for store URLs
      for (const cityUrl of [...new Set(cityUrls)]) {
        try {
          await delay(100); // Rate limiting
          const cityHtml = await fetch(cityUrl);
          const cityStoreUrls = extractStoreUrls(cityHtml, cityUrl);
          storeUrls.push(...cityStoreUrls);
        } catch (e) {
          console.error(`  Error fetching city ${cityUrl}: ${e.message}`);
        }
      }
    }

    storeUrls = [...new Set(storeUrls)]; // Dedupe
    console.log(`  Found ${storeUrls.length} store URLs`);

    // Fetch each store page
    for (const storeUrl of storeUrls) {
      try {
        await delay(100); // Rate limiting
        const storeHtml = await fetch(storeUrl);
        const storeData = extractStoreData(storeHtml, storeUrl);

        if (storeData.lat && storeData.lng) {
          storeData.id = `pj-${stateCode}-${locations.length + 1}`;
          locations.push(storeData);
          processedCount++;
          process.stdout.write(`\r  Processed: ${processedCount} stores`);
        } else {
          console.error(`\n  Warning: No coordinates for ${storeUrl}`);
          errorCount++;
        }
      } catch (e) {
        console.error(`\n  Error fetching store ${storeUrl}: ${e.message}`);
        errorCount++;
      }
    }

    console.log(`\n  ${STATE_NAMES[stateCode]}: ${storeUrls.length} stores found`);

  } catch (e) {
    console.error(`Error scraping ${stateCode}: ${e.message}`);
  }
}

async function main() {
  console.log('='.repeat(60));
  console.log('Papa Johns US Location Scraper');
  console.log('='.repeat(60));
  console.log(`Starting scrape of ${US_STATES.length} states...\n`);

  const startTime = Date.now();

  for (const state of US_STATES) {
    await scrapeState(state);
    await delay(500); // Pause between states
  }

  const elapsed = ((Date.now() - startTime) / 1000 / 60).toFixed(1);

  console.log('\n' + '='.repeat(60));
  console.log('SCRAPING COMPLETE');
  console.log('='.repeat(60));
  console.log(`Total locations: ${locations.length}`);
  console.log(`Errors: ${errorCount}`);
  console.log(`Time elapsed: ${elapsed} minutes`);

  // Save to JSON
  fs.writeFileSync('locations.json', JSON.stringify(locations, null, 2));
  console.log('\nSaved to locations.json');

  // Generate summary by state
  const byState = {};
  locations.forEach(loc => {
    const st = loc.state || 'Unknown';
    byState[st] = (byState[st] || 0) + 1;
  });

  console.log('\nLocations by state:');
  Object.entries(byState)
    .sort((a, b) => b[1] - a[1])
    .forEach(([state, count]) => {
      console.log(`  ${state}: ${count}`);
    });
}

main().catch(console.error);
