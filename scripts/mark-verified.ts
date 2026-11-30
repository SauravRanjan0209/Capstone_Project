import { db } from '../src/lib/db'
async function main() {
  const r1 = await db.user.updateMany({
    where: { isEmailVerified: false },
    data: { isEmailVerified: true, emailVerificationToken: null, emailVerificationExpires: null },
  })
  console.log(`Marked ${r1.count} existing users as email-verified.`)
  const opps = await db.opportunity.findMany()
  let updated = 0
  for (const o of opps) {
    const expLevel = o.opportunityType === 'job' ? 'mid' : 'entry'
    await db.opportunity.update({ where: { id: o.id }, data: { experienceLevel: expLevel, isSample: true } })
    updated++
  }
  console.log(`Updated ${updated} opportunities with experienceLevel + isSample.`)
}
main().then(() => db.$disconnect()).catch(e => { console.error(e); process.exit(1); })
