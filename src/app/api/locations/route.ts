import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const locations = await prisma.location.findMany({
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(locations, {
      headers: {
        // Cache for 5 minutes on CDN/proxy, allow serving stale for 10 mins while revalidating
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      }
    })
  } catch (error) {
    console.error('Failed to fetch locations:', error)
    return NextResponse.json({ error: 'Failed to fetch locations' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, description, type, latitude, longitude, iconUrl, imageUrl, audioUrl, feedingTime } = body

    if (!name || !type || latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const location = await prisma.location.create({
      data: { name, description, type, latitude, longitude, iconUrl, imageUrl, audioUrl, feedingTime }
    })
    
    return NextResponse.json(location, { status: 201 })
  } catch (error) {
    console.error('Failed to create location:', error)
    return NextResponse.json({ error: 'Failed to create location' }, { status: 500 })
  }
}
