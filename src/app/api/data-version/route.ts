import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Get the most recent updatedAt timestamp from all locations
    const latest = await prisma.location.findFirst({
      orderBy: { updatedAt: 'desc' },
      select: { updatedAt: true }
    })

    const count = await prisma.location.count()

    return NextResponse.json({
      version: latest?.updatedAt?.toISOString() ?? new Date(0).toISOString(),
      count,
      ok: true
    })
  } catch {
    return NextResponse.json({ ok: false, version: null, count: 0 }, { status: 500 })
  }
}
