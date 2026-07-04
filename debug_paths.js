const { PrismaClient } = require('@prisma/client');
const turf = require('@turf/turf');
const PathFinder = require('geojson-path-finder');

const prisma = new PrismaClient();

async function debug() {
  const dbPaths = await prisma.routePath.findMany();
  console.log(`Total paths in DB: ${dbPaths.length}`);
  
  dbPaths.forEach(p => {
    const coords = p.coordinates;
    console.log(`  Path: "${p.name}", points: ${coords.length}, start: [${coords[0]}], end: [${coords[coords.length-1]}]`);
  });

  const features = dbPaths.map(p => turf.lineString(p.coordinates, { name: p.name }));
  const geojson = turf.featureCollection(features);

  // Simulate: user at Kantor Pelayanan, going to Pusat Informasi
  // These are approximate coordinates — log them from the server
  // User position near Kantor Pelayanan dan Informasi
  const startLng = 106.8195;
  const startLat = -6.3105;

  // Destination: Pusat Informasi
  const endLng = 106.8202;
  const endLat = -6.3115;

  const pathFinder = new PathFinder(geojson, { precision: 1e-4 });
  
  const vertices = turf.explode(geojson);
  console.log(`\nTotal vertices in network: ${vertices.features.length}`);
  
  const startPt = turf.point([startLng, startLat]);
  const endPt = turf.point([endLng, endLat]);
  
  const startSnap = turf.nearestPoint(startPt, vertices);
  const endSnap = turf.nearestPoint(endPt, vertices);
  
  console.log(`\nStart snap dist: ${startSnap.properties.distanceToPoint * 111000}m`);
  console.log(`End snap dist: ${endSnap.properties.distanceToPoint * 111000}m`);
  console.log(`Start snapped to: [${startSnap.geometry.coordinates}]`);
  console.log(`End snapped to: [${endSnap.geometry.coordinates}]`);
  
  const route = pathFinder.findPath(startSnap, endSnap);
  if (route) {
    const line = turf.lineString(route.path);
    const dist = turf.length(line, { units: 'meters' });
    console.log(`\nRoute found! Distance: ${dist}m, waypoints: ${route.path.length}`);
  } else {
    console.log('\nNo route found! Paths may be disconnected.');
  }
  
  await prisma.$disconnect();
}

debug().catch(console.error);
