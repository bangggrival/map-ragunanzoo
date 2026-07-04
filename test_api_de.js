const http = require('https');

http.get('https://routing.openstreetmap.de/routed-foot/route/v1/foot/106.8208,-6.3073;106.8227,-6.314?overview=full&geometries=geojson', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log('Response:', data));
}).on('error', err => console.error('Error:', err));
