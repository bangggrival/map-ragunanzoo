import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { groupId, memberId, latitude, longitude } = body
    
    if (!groupId || !memberId || latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Update this member's location
    await prisma.groupMember.update({
      where: { id: memberId },
      data: { latitude, longitude, lastUpdated: new Date() }
    })

    // Auto-cleanup: delete stale members not updated in 2 hours
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000)
    await prisma.groupMember.deleteMany({
      where: {
        groupId,
        lastUpdated: { lt: twoHoursAgo }
      }
    })

    // Fetch all active members in the group (updated within the last 5 minutes)
    const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000)
    const members = await prisma.groupMember.findMany({
      where: { 
        groupId,
        lastUpdated: { gte: fiveMinsAgo }
      }
    })
    
    return NextResponse.json(members)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to sync group data' }, { status: 500 })
  }
}
