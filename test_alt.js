const https = require('https');

https.get('https://routing.openstreetmap.de/routed-foot/route/v1/foot/106.8208,-6.3073;106.8227,-6.314?overview=full&geometries=geojson&alternatives=3', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const json = JSON.parse(data);
    if(json.routes) {
        console.log(`Found ${json.routes.length} routes:`);
        json.routes.forEach((r, i) => {
            console.log(`Route ${i+1}: ${r.distance} meters`);
        });
    }
  });
}).on('error', err => console.error('Error:', err));
