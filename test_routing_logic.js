const { PrismaClient } = require('@prisma/client');
const turf = require('@turf/turf');
const PathFinder = require('geojson-path-finder');

const prisma = new PrismaClient();

async function test() {
  const dbPaths = await prisma.routePath.findMany();
  console.log('Found paths:', dbPaths.length);
  
  const features = dbPaths.map(p => {
    return turf.lineString(p.coordinates, { name: p.name });
  });
  const geojson = turf.featureCollection(features);
  
  // Snap to nearest vertex
  const startPt = turf.point([106.820, -6.305]);
  const endPt = turf.point([106.823, -6.308]);
  
  const vertices = turf.explode(geojson);
  const startSnap = turf.nearestPoint(startPt, vertices);
  const endSnap = turf.nearestPoint(endPt, vertices);
  
  // Initialize PathFinder with low precision to merge close nodes
  const pathFinder = new (PathFinder.default || PathFinder)(geojson, { precision: 1e-4 });
  
  const route = pathFinder.findPath(startSnap, endSnap);
  if (route) {
    console.log('Found route with distance:', route.weight);
  } else {
    console.log('No route found! Paths might still be disconnected.');
  }
}

test().catch(console.error).finally(() => prisma.$disconnect());
