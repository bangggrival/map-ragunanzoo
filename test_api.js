const http = require('http');

http.get('http://localhost:3005/api/route?start=106.8211686,-6.3019156&end=106.8248340,-6.3215997', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log('Response:', data));
}).on('error', err => console.error('Error:', err));
