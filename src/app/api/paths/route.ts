import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const paths = await prisma.routePath.findMany({
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(paths, {
      headers: {
        // Paths rarely change — cache aggressively for 10 minutes
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
      }
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch paths' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json()
    const newPath = await prisma.routePath.create({
      data: {
        name: data.name,
        coordinates: data.coordinates
      }
    })
    return NextResponse.json(newPath)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to create path' }, { status: 500 })
  }
}
