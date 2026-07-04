import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
// @ts-ignore
import PathFinder from 'geojson-path-finder'
import * as turf from '@turf/turf'

// Maximum distance (meters) user can be from the path and still get a path route.
// Beyond this, we use pure straight-line fallback.
const MAX_SNAP_DISTANCE_M = 300

function findNearest(pt: any, lines: any) {
  const vertices = turf.explode(lines)
  if (vertices.features.length === 0) return null
  return turf.nearestPoint(pt, vertices)
}

/**
 * Find the nearest point ON a line segment (not just nearest vertex).
 * Returns { point: [lng,lat], distanceM: number, lineIndex: number, segmentIndex: number }
 */
function nearestPointOnNetwork(
  pt: [number, number],
  features: any[]
): { coords: [number, number]; distanceM: number } | null {
  let best: { coords: [number, number]; distanceM: number } | null = null
  const turfPt = turf.point(pt)

  for (const feature of features) {
    const snapped = turf.nearestPointOnLine(feature, turfPt, { units: 'meters' })
    const dist = snapped.properties.dist ?? Infinity
    if (!best || dist < best.distanceM) {
      best = {
        coords: snapped.geometry.coordinates as [number, number],
        distanceM: dist,
      }
    }
  }
  return best
}

/**
 * Find shortest sub-segment of a line between two snapped points.
 * Handles closed loops by comparing forward and backward arc.
 */
function findShortestSubSegment(
  startSnap: any,
  endPt: any,
  features: any[]
): { coords: number[][]; distance: number } | null {
  let best: { coords: number[][]; distance: number } | null = null

  for (const feature of features) {
    const coords: number[][] = feature.geometry.coordinates

    let startIdx = -1, endIdx = -1
    let startDist = Infinity, endDist = Infinity

    for (let i = 0; i < coords.length; i++) {
      const pt = turf.point(coords[i])
      const ds = turf.distance(startSnap, pt, { units: 'meters' })
      const de = turf.distance(endPt, pt, { units: 'meters' })
      if (ds < startDist) { startDist = ds; startIdx = i }
      if (de < endDist) { endDist = de; endIdx = i }
    }

    if (startDist > 50 || endDist > 50) continue
    if (startIdx === endIdx) continue

    // Forward arc
    let fwdCoords: number[][] = []
    if (startIdx <= endIdx) {
      fwdCoords = coords.slice(startIdx, endIdx + 1)
    } else {
      fwdCoords = coords.slice(endIdx, startIdx + 1).reverse()
    }
    
    if (fwdCoords.length >= 2) {
      const fwdDist = turf.length(turf.lineString(fwdCoords), { units: 'meters' })
      if (!best || fwdDist < best.distance) best = { coords: fwdCoords, distance: fwdDist }
    }

    // Check if the path is a closed loop (start and end points are very close)
    const firstPt = turf.point(coords[0])
    const lastPt = turf.point(coords[coords.length - 1])
    const isClosedLoop = turf.distance(firstPt, lastPt, { units: 'meters' }) < 5

    // Backward arc (only valid for closed loops)
    if (isClosedLoop) {
      let backCoords: number[][] = []
      if (startIdx <= endIdx) {
        // e.g. start=1, end=3 in [0..4]. Path: 1 -> 0 -> 4 -> 3
        backCoords = [...coords.slice(0, startIdx + 1).reverse(), ...coords.slice(endIdx).reverse()]
      } else {
        // e.g. start=3, end=1 in [0..4]. Path: 3 -> 4 -> 0 -> 1
        backCoords = [...coords.slice(startIdx), ...coords.slice(0, endIdx + 1)]
      }
      
      if (backCoords.length >= 2) {
        const backDist = turf.length(turf.lineString(backCoords), { units: 'meters' })
        if (!best || backDist < best.distance) best = { coords: backCoords, distance: backDist }
      }
    }
  }

  return best
}

/**
 * Build a "first-mile / last-mile" route:
 * [actualStart] → (straight) → [snapStart on path] → (path) → [snapEnd on path] → (straight) → [actualEnd]
 * This ensures the route is always shown even when user is far from the drawn path.
 */
function buildFirstLastMileRoute(
  actualStart: [number, number],
  snapStart: [number, number],
  pathCoords: number[][],
  snapEnd: [number, number],
  actualEnd: [number, number]
): { coords: number[][]; distance: number } {
  const startApproachDist = turf.distance(
    turf.point(actualStart), turf.point(snapStart), { units: 'meters' }
  )
  const endApproachDist = turf.distance(
    turf.point(snapEnd), turf.point(actualEnd), { units: 'meters' }
  )
  const pathLine = turf.lineString(pathCoords)
  const pathDist = turf.length(pathLine, { units: 'meters' })

  // Combine: approach + path + departure
  const fullCoords: number[][] = []

  // Add start approach (only if meaningful distance)
  if (startApproachDist > 5) fullCoords.push(actualStart)

  // Add path
  fullCoords.push(...pathCoords)

  // Add end departure (only if meaningful distance)
  if (endApproachDist > 5) fullCoords.push(actualEnd)

  const totalDistance = startApproachDist + pathDist + endApproachDist

  return { coords: fullCoords, distance: totalDistance }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const startParam = searchParams.get('start')
  const endParam = searchParams.get('end')

  if (!startParam || !endParam) {
    return NextResponse.json({ error: 'Missing start or end parameters' }, { status: 400 })
  }

  const [startLng, startLat] = startParam.split(',').map(Number)
  const [endLng, endLat] = endParam.split(',').map(Number)

  if (isNaN(startLat) || isNaN(startLng) || isNaN(endLat) || isNaN(endLng)) {
    return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 })
  }

  const actualStart: [number, number] = [startLng, startLat]
  const actualEnd: [number, number] = [endLng, endLat]

  try {
    const dbPaths = await prisma.routePath.findMany()

    if (dbPaths.length === 0) {
      return NextResponse.json({ error: 'No paths mapped yet.' }, { status: 404 })
    }

    const features = dbPaths.map(p =>
      turf.lineString(p.coordinates as number[][], { name: p.name })
    )
    const geojson = turf.featureCollection(features)

    // --- Step 1: Find nearest point ON LINE (not just vertex) ---
    const startOnLine = nearestPointOnNetwork(actualStart, features)
    const endOnLine = nearestPointOnNetwork(actualEnd, features)

    if (!startOnLine || !endOnLine) {
      return NextResponse.json({ error: 'Could not project points onto network' }, { status: 404 })
    }

    // --- Step 2: Log snap distances ---
    console.log(`[ROUTE API] Start snap: ${startOnLine.distanceM.toFixed(1)}m from path`)
    console.log(`[ROUTE API] End snap: ${endOnLine.distanceM.toFixed(1)}m from path`)

    // --- Step 3: Find shortest path between snapped points ---
    const startSnapPt = turf.point(startOnLine.coords)
    const endSnapPt = turf.point(endOnLine.coords)

    // Try shortest sub-segment first (efficient for single-loop paths)
    const subSegment = findShortestSubSegment(startSnapPt, turf.point(actualEnd), features)

    if (subSegment) {
      const result = buildFirstLastMileRoute(
        actualStart,
        startOnLine.coords,
        subSegment.coords,
        endOnLine.coords,
        actualEnd
      )
      const durationSeconds = result.distance / 1.4
      console.log(`[ROUTE API] Sub-segment route: ${result.distance.toFixed(1)}m (snap: ${startOnLine.distanceM.toFixed(0)}m + ${endOnLine.distanceM.toFixed(0)}m approach)`)

      return NextResponse.json({
        code: 'Ok',
        routes: [{
          distance: result.distance,
          duration: durationSeconds,
          geometry: { coordinates: result.coords }
        }]
      })
    }

    // --- Step 4: PathFinder graph search (multi-path networks) ---
    try {
      const startSnap = findNearest(startSnapPt, geojson)
      const endSnap = findNearest(endSnapPt, geojson)

      if (startSnap && endSnap) {
        const pathFinder = new PathFinder(geojson, { precision: 1e-4 } as any)
        const route = pathFinder.findPath(startSnap, endSnap)

        if (route && route.path.length >= 2) {
          const result = buildFirstLastMileRoute(
            actualStart,
            startOnLine.coords,
            route.path,
            endOnLine.coords,
            actualEnd
          )
          const durationSeconds = result.distance / 1.4
          console.log(`[ROUTE API] PathFinder route: ${result.distance.toFixed(1)}m`)

          return NextResponse.json({
            code: 'Ok',
            routes: [{
              distance: result.distance,
              duration: durationSeconds,
              geometry: { coordinates: result.coords }
            }]
          })
        }
      }
    } catch (pfErr: any) {
      console.warn('[ROUTE API] PathFinder failed:', pfErr.message)
    }

    console.log('[ROUTE API] No path found between snapped points.')
    return NextResponse.json({ error: 'No route found. Paths may be disconnected.' }, { status: 404 })

  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
