const PathFinder = require('geojson-path-finder').default;
const turf = require('@turf/turf');
const fs = require('fs');
const path = require('path');

const geojsonPath = path.join(__dirname, 'ragunan_paths.geojson');
const geojson = JSON.parse(fs.readFileSync(geojsonPath, 'utf8'));

// Find nearest point on the network for a given location
function findNearest(pt, lines) {
  let nearestPoint = null;
  let minDistance = Infinity;
  
  turf.featureEach(lines, (currentFeature) => {
    if(currentFeature.geometry.type !== 'LineString') return;
    const snapped = turf.nearestPointOnLine(currentFeature, pt);
    const dist = snapped.properties.dist;
    if(dist < minDistance) {
      minDistance = dist;
      nearestPoint = snapped;
    }
  });
  
  return nearestPoint;
}

try {
  const pathFinder = new PathFinder(geojson);
  
  const start = turf.point([106.8211686,-6.3019156]); // Jalan RM Harsono (near entrance)
  const finish = turf.point([106.8248340,-6.3215997]); // South end
  
  const startSnap = findNearest(start, geojson);
  const finishSnap = findNearest(finish, geojson);
  
  const route = pathFinder.findPath(startSnap, finishSnap);
  console.log(route ? 'Route found! Weight: ' + route.weight : 'No route found');
  if(route) {
    console.log('Route coords:', route.path.length);
  }
} catch(e) {
  console.error(e);
}
