const turf = require('@turf/turf');

const line = turf.lineString([
  [106.820, -6.305],
  [106.823, -6.308]
]);

const lengthM = turf.length(line, { units: 'meters' });
const lengthK = turf.length(line, { units: 'kilometers' });

console.log('Length (meters):', lengthM);
console.log('Length (kilometers):', lengthK);
