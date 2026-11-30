import { db } from '../src/lib/db'
async function main() {
  await db.user.update({ where: { email: 'test.verify@example.com' }, data: { isEmailVerified: false } })
  console.log('Marked test.verify@example.com as unverified')
}
main().then(() => db.$disconnect())
