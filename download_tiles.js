const fs = require('fs');
const path = require('path');
const https = require('https');

function lon2tile(lon,zoom) { return (Math.floor((lon+180)/360*Math.pow(2,zoom))); }
function lat2tile(lat,zoom)  { return (Math.floor((1-Math.log(Math.tan(lat*Math.PI/180) + 1/Math.cos(lat*Math.PI/180))/Math.PI)/2 *Math.pow(2,zoom))); }

const n = -6.300;
const s = -6.320;
const w = 106.810;
const e = 106.830;

const publicTilesDir = path.join(__dirname, 'public', 'tiles');

async function downloadTile(z, x, y) {
  const dir = path.join(publicTilesDir, z.toString(), x.toString());
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  const destPath = path.join(dir, `${y}.jpg`);
  if (fs.existsSync(destPath)) {
    return; // Already downloaded
  }

  // Esri World Imagery (Satellite)
  const url = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;

  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        resolve(); // Ignore 404s
        return;
      }
      const file = fs.createWriteStream(destPath);
      res.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(destPath, () => {});
      resolve();
    });
  });
}

async function main() {
  console.log('Starting tile download...');
  let total = 0;
  let downloaded = 0;
  
  const tasks = [];
  
  for(let z=15; z<=19; z++) {
    const x1 = lon2tile(w, z);
    const x2 = lon2tile(e, z);
    const y1 = lat2tile(n, z);
    const y2 = lat2tile(s, z);
    
    for (let x = x1; x <= x2; x++) {
      for (let y = y1; y <= y2; y++) {
        total++;
        tasks.push({z, x, y});
      }
    }
  }
  
  console.log(`Total tiles to check/download: ${total}`);
  
  // Download with concurrency 10
  const concurrency = 10;
  for (let i = 0; i < tasks.length; i += concurrency) {
    const chunk = tasks.slice(i, i + concurrency);
    await Promise.all(chunk.map(t => downloadTile(t.z, t.x, t.y)));
    downloaded += chunk.length;
    process.stdout.write(`\rProgress: ${downloaded}/${total}`);
  }
  
  console.log('\nFinished downloading tiles!');
}

main();
