import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const locations = [
    {
      name: 'Kandang Gajah',
      description: 'Gajah Sumatera yang besar dan jinak.',
      type: 'KANDANG',
      latitude: -6.3115,
      longitude: 106.8210,
    },
    {
      name: 'Kandang Harimau',
      description: 'Harimau Sumatera yang langka.',
      type: 'KANDANG',
      latitude: -6.3105,
      longitude: 106.8220,
    },
    {
      name: 'Pusat Informasi',
      description: 'Informasi dan bantuan pengunjung.',
      type: 'FASILITAS',
      latitude: -6.3120,
      longitude: 106.8200,
    },
    {
      name: 'Toilet Utama',
      description: 'Toilet bersih untuk pengunjung pria dan wanita.',
      type: 'FASILITAS',
      latitude: -6.3110,
      longitude: 106.8215,
    }
  ]

  for (const loc of locations) {
    await prisma.location.create({
      data: loc
    })
  }

  console.log('Seeded database with initial locations.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
