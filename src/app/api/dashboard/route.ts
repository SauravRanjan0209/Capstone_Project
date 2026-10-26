import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/api-auth'

// GET /api/dashboard — role-specific aggregate stats
export async function GET() {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (user.role === 'student' && user.student) {
    const studentId = user.student.id
    const [apps, recommendations, placements, skills, resumes, assessments] = await Promise.all([
      db.application.findMany({
        where: { studentId },
        include: { opportunity: { include: { company: true } } },
        orderBy: { appliedAt: 'desc' },
      }),
      db.recommendation.findMany({
        where: { studentId },
        include: { opportunity: { include: { company: true } } },
        orderBy: { generatedAt: 'desc' },
        take: 8,
      }),
      db.placement.findMany({
        where: { studentId },
        include: { company: true, opportunity: true },
      }),
      db.studentSkill.count({ where: { studentId } }),
      db.resume.count({ where: { studentId } }),
      db.assessment.count({ where: { studentId } }),
    ])
    const statusBreakdown = apps.reduce<Record<string, number>>((acc, a) => {
      acc[a.applicationStatus] = (acc[a.applicationStatus] || 0) + 1
      return acc
    }, {})
    return NextResponse.json({
      role: 'student',
      stats: {
        applications: apps.length,
        recommendations: recommendations.length,
        placements: placements.length,
        skills,
        resumes,
        assessments,
        statusBreakdown,
      },
      recentApplications: apps.slice(0, 5),
      recommendations,
      placements,
    })
  }

  if (user.role === 'university' && user.university) {
    const universityId = user.university.id
    const [students, departments, courses, subjects, placements, applications] = await Promise.all([
      db.student.count({ where: { universityId } }),
      db.department.count({ where: { universityId } }),
      db.course.count({ where: { department: { universityId } } }),
      db.subject.count({ where: { course: { department: { universityId } } } }),
      db.placement.findMany({
        where: { student: { universityId } },
        include: { student: true, company: true },
      }),
      db.application.count({
        where: { student: { universityId } },
      }),
    ])
    // placement breakdown by company
    const byCompany: Record<string, number> = {}
    for (const p of placements) {
      const k = p.company?.name || 'Unknown'
      byCompany[k] = (byCompany[k] || 0) + 1
    }
    return NextResponse.json({
      role: 'university',
      stats: {
        students,
        departments,
        courses,
        subjects,
        placements: placements.length,
        applications,
        avgPackage: placements.length > 0
          ? Math.round(placements.reduce((s, p) => s + (p.packageAmount || 0), 0) / placements.length)
          : 0,
      },
      placementByCompany: byCompany,
      recentPlacements: placements.slice(0, 8),
    })
  }

  if (user.role === 'industry' && user.industryUser) {
    const companyId = user.industryUser.companyId
    const [opportunities, applications, placements, shortlisted] = await Promise.all([
      db.opportunity.findMany({
        where: { companyId },
        include: { _count: { select: { applications: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      db.application.count({
        where: { opportunity: { companyId } },
      }),
      db.placement.findMany({
        where: { companyId },
        include: { student: { include: { university: true } }, opportunity: true },
      }),
      db.application.count({
        where: { opportunity: { companyId }, applicationStatus: { in: ['shortlisted', 'interview', 'selected'] } },
      }),
    ])
    const statusBreakdown = await db.application.groupBy({
      by: ['applicationStatus'],
      where: { opportunity: { companyId } },
      _count: true,
    })
    return NextResponse.json({
      role: 'industry',
      stats: {
        opportunities: opportunities.length,
        applications,
        shortlisted,
        placements: placements.length,
      },
      recentOpportunities: opportunities.slice(0, 6),
      statusBreakdown: statusBreakdown.map((s) => ({ status: s.applicationStatus, count: s._count })),
      placements: placements.slice(0, 8),
    })
  }

  if (user.role === 'admin') {
    const [students, universities, companies, opportunities, applications, placements, verifiedCompanies, pendingCompanies] = await Promise.all([
      db.student.count(),
      db.university.count(),
      db.company.count(),
      db.opportunity.count(),
      db.application.count(),
      db.placement.count(),
      db.company.count({ where: { isVerified: true } }),
      db.company.count({ where: { isVerified: false } }),
    ])
    const placementByCompany = await db.placement.groupBy({
      by: ['companyId'],
      _count: true,
      take: 10,
      orderBy: { _count: { companyId: 'desc' } },
    })
    const companyIds = placementByCompany.map((p) => p.companyId)
    const companiesById = await db.company.findMany({ where: { id: { in: companyIds } } })
    const byCompany = placementByCompany.map((p) => ({
      name: companiesById.find((c) => c.id === p.companyId)?.name || 'Unknown',
      count: p._count,
    }))
    const appsByStatus = await db.application.groupBy({
      by: ['applicationStatus'],
      _count: true,
    })
    return NextResponse.json({
      role: 'admin',
      stats: {
        students,
        universities,
        companies,
        opportunities,
        applications,
        placements,
        verifiedCompanies,
        pendingCompanies,
      },
      placementByCompany: byCompany,
      applicationsByStatus: appsByStatus.map((s) => ({ status: s.applicationStatus, count: s._count })),
    })
  }

  return NextResponse.json({ error: 'Unknown role' }, { status: 400 })
}
