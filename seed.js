const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  const hashedPassword = await bcrypt.hash('adminragunan', 10)
  
  const user = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
      password: hashedPassword
    },
    create: {
      name: 'Administrator',
      username: 'admin',
      password: hashedPassword,
      role: 'ADMIN'
    }
  })
  
  console.log('Admin user seeded:', user.username)
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
