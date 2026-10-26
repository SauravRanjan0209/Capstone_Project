'use client'

import {
  Card, CardContent,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Loader2, CheckCircle2, AlertTriangle, ArrowRight, Target,
  GraduationCap, Building2,
} from 'lucide-react'
import {
  type CandidateMatch,
  RECO_BADGE, PROF_BADGE,
  scoreColor, progressBarClass, candidateLabel,
} from './shared'

interface CandidateCardProps {
  match: CandidateMatch
  rank: number
  updating: boolean
  hasApplication: boolean
  onShortlist: (m: CandidateMatch) => void
  onInterview: (m: CandidateMatch) => void
  onSelect: (m: CandidateMatch) => void
}

export function CandidateCard({
  match, rank, updating, hasApplication,
  onShortlist, onInterview, onSelect,
}: CandidateCardProps) {
  const score = Math.round(match.match_score)
  const reco = RECO_BADGE[match.shortlist_recommendation] || RECO_BADGE.maybe
  const s = match.student

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4 md:p-5">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Score column */}
          <div className="md:w-40 shrink-0 flex md:flex-col items-center md:items-start gap-3">
            <div className="flex items-center gap-2 md:gap-0 md:flex-col md:items-start">
              <span className="text-[10px] text-muted-foreground">#{rank}</span>
              <p className={`text-3xl font-bold ${scoreColor(score)}`}>{score}</p>
              <p className="text-[10px] text-muted-foreground -mt-1">match score</p>
            </div>
            <Progress value={score} className={`h-2 md:w-32 ${progressBarClass(score)}`} />
            <Badge className={reco.className}>
              <Target className="h-3 w-3 mr-1" />
              {reco.label}
            </Badge>
          </div>

          {/* Body */}
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold leading-tight">{candidateLabel(s)}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 flex-wrap">
                  <GraduationCap className="h-3 w-3" />
                  {s?.degree ?? '—'}
                  {' · '}CGPA {s?.cgpa ?? '—'}
                  {' · '}{s?.graduationYear ?? '—'}
                  {s?.university && (
                    <>
                      {' · '}
                      <Building2 className="h-3 w-3" />
                      {s.university}
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Fit reasons */}
            {match.fit_reasons.length > 0 && (
              <div className="rounded-md bg-emerald-50/60 border border-emerald-100 p-2">
                <p className="text-[10px] uppercase font-semibold tracking-wide text-emerald-700 mb-1 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Fit reasons
                </p>
                <ul className="space-y-0.5">
                  {match.fit_reasons.slice(0, 4).map((r, i) => (
                    <li key={i} className="text-xs flex items-start gap-1.5">
                      <ArrowRight className="h-3 w-3 mt-0.5 text-emerald-600 shrink-0" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Risk factors */}
            {match.risk_factors.length > 0 && (
              <div className="rounded-md bg-rose-50/60 border border-rose-100 p-2">
                <p className="text-[10px] uppercase font-semibold tracking-wide text-rose-700 mb-1 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" /> Risk factors
                </p>
                <ul className="space-y-0.5">
                  {match.risk_factors.slice(0, 3).map((r, i) => (
                    <li key={i} className="text-xs flex items-start gap-1.5">
                      <AlertTriangle className="h-3 w-3 mt-0.5 text-rose-600 shrink-0" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Skills */}
            {s?.skills && s.skills.length > 0 && (
              <div>
                <p className="text-[10px] uppercase font-semibold tracking-wide text-muted-foreground mb-1.5">
                  Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {s.skills.slice(0, 10).map((sk, i) => (
                    <Badge key={i} variant="outline" className="text-[10px] gap-1">
                      {sk.name}
                      {sk.proficiency && (
                        <span className={PROF_BADGE[sk.proficiency] + ' px-1 rounded text-[9px]'}>
                          {sk.proficiency}
                        </span>
                      )}
                    </Badge>
                  ))}
                  {s.skills.length > 10 && (
                    <Badge variant="outline" className="text-[10px]">
                      +{s.skills.length - 10} more
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                size="sm"
                variant="outline"
                disabled={updating || !hasApplication}
                onClick={() => onShortlist(match)}
                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Shortlist
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={updating || !hasApplication}
                onClick={() => onInterview(match)}
                className="border-violet-200 text-violet-700 hover:bg-violet-50"
              >
                Interview
              </Button>
              <Button
                size="sm"
                disabled={updating || !hasApplication}
                onClick={() => onSelect(match)}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {updating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                Select
              </Button>
              {!hasApplication && (
                <span className="text-[10px] text-amber-700 self-center ml-1">
                  (has not applied — status update disabled)
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
