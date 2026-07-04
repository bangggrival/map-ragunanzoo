const PathFinder = require('geojson-path-finder').default;
const turf = require('@turf/turf');
const fs = require('fs');
const path = require('path');

const geojsonPath = path.join(__dirname, 'ragunan_paths.geojson');
const geojson = JSON.parse(fs.readFileSync(geojsonPath, 'utf8'));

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

// User location in the screenshot: approx -6.3073, 106.8208 (Masjid Darussalam area)
// Gudang Perkakas location: approx -6.315, 106.823 (from previous knowledge)

const start = turf.point([106.8208, -6.3073]);
const finish = turf.point([106.8227, -6.314]); 

const startSnap = findNearest(start, geojson);
const finishSnap = findNearest(finish, geojson);

function testPrecision(p) {
  try {
    const pf = new PathFinder(geojson, { precision: p });
    const route = pf.findPath(startSnap, finishSnap);
    console.log(`Precision ${p}: ${route ? 'Found (len ' + route.path.length + ')' : 'Not found'}`);
  } catch(e) {
    console.log(`Precision ${p}: Error`);
  }
}

testPrecision(1e-5);
testPrecision(1e-4);
testPrecision(1e-3);
testPrecision(undefined);

