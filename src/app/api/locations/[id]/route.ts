import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.location.delete({
      where: { id }
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete location:', error)
    return NextResponse.json({ error: 'Failed to delete location' }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, description, type, latitude, longitude, iconUrl, imageUrl, audioUrl, feedingTime } = body

    const location = await prisma.location.update({
      where: { id },
      data: { name, description, type, latitude, longitude, iconUrl, imageUrl, audioUrl, feedingTime }
    })
    
    return NextResponse.json(location)
  } catch (error) {
    console.error('Failed to update location:', error)
    return NextResponse.json({ error: 'Failed to update location' }, { status: 500 })
  }
}
