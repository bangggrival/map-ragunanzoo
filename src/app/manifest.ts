import { MetadataRoute } from 'next'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let logoUrl = "/icon-512.png"
  
  try {
    const setting = await prisma.setting.findUnique({ where: { key: 'INFO_TIKET' } })
    if (setting?.value) {
      const parsed = JSON.parse(setting.value)
      if (parsed.logoUrl) {
        logoUrl = parsed.logoUrl
      }
    }
  } catch (e) {
    console.error("Failed to parse settings for manifest")
  }

  return {
    name: 'Ragunan Zoo Map',
    short_name: 'Ragunan Map',
    description: 'Peta Pintar Taman Margasatwa Ragunan',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#3b82f6',
    icons: [
      {
        src: logoUrl,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: logoUrl,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ]
  }
}
