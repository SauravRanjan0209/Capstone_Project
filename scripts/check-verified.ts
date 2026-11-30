import { db } from '../src/lib/db'
async function main() {
  const u = await db.user.findUnique({ where: { email: 'test.verify@example.com' } })
  console.log('User:', u?.email, 'isEmailVerified:', u?.isEmailVerified, 'token:', u?.emailVerificationToken)
}
main().then(() => db.$disconnect())
