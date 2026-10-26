import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { predictSkillDemand } from '@/lib/ai/modules'

// GET /api/ai/demand — fetch historical demand + run prediction
export async function GET() {
  // Group skill_demand by skill + industry, ordered by month
  const rows = await db.skillDemand.findMany({
    include: { skill: true },
    orderBy: { observationMonth: 'asc' },
  })
  // group by skill+industry
  const grouped: Record<string, { skill: string; industry: string | null; months: Array<{ month: string; count: number }> }> = {}
  for (const r of rows) {
    const key = `${r.skillId}|${r.industry || ''}`
    if (!grouped[key]) grouped[key] = { skill: r.skill.skillName, industry: r.industry, months: [] }
    grouped[key].months.push({ month: r.observationMonth, count: r.demandCount })
  }
  const history = Object.values(grouped)

  let predictions: Awaited<ReturnType<typeof predictSkillDemand>> = []
  try {
    predictions = await predictSkillDemand(history)
    // Persist predictions to DB
    for (const p of predictions) {
      const skill = await db.skill.findUnique({ where: { skillName: p.skill } })
      if (!skill) continue
      const thisMonth = new Date().toISOString().slice(0, 7)
      await db.skillDemand.updateMany({
        where: { skillId: skill.id, observationMonth: thisMonth },
        data: { predictedDemand: p.predicted_demand },
      })
    }
  } catch (e) {
    console.error('[demand prediction] error', e)
  }

  return NextResponse.json({ history, predictions })
}
