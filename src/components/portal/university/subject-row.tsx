'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Table, TableRow, TableCell,
} from '@/components/ui/table'
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion'
import {
  BookOpen, Sparkles, Layers, FileText, Save, Loader2,
} from 'lucide-react'

export interface SubjectSkillInline {
  skill: { id: string; skillName: string; category: string | null }
  coverageLevel: string
  mappingScore: number | null
}

export interface SubjectRow {
  id: string
  subjectName: string
  subjectCode: string | null
  semester: number | null
  syllabusText: string | null
  learningOutcomes: string | null
  course: { id: string; courseName: string; department: { id: string; name: string } }
  subjectSkills: SubjectSkillInline[]
}

export interface EditState {
  syllabus: string
  outcomes: string
  saving: boolean
}

const COVERAGE_BADGE: Record<string, string> = {
  basic: 'bg-slate-100 text-slate-700',
  intermediate: 'bg-sky-100 text-sky-700',
  advanced: 'bg-violet-100 text-violet-700',
}

export function SubjectRowItem({
  subject,
  editState,
  onInitEdit,
  onSetField,
  onSave,
}: {
  subject: SubjectRow
  editState?: EditState
  onInitEdit: () => void
  onSetField: (k: 'syllabus' | 'outcomes', v: string) => void
  onSave: () => void
}) {
  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/40"
      onClick={() => !editState && onInitEdit()}
    >
      <TableCell className="align-top">
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value={subject.id} className="border-0">
            <AccordionTrigger
              className="hover:no-underline py-0 pr-2"
              onClick={(e) => { e.stopPropagation(); if (!editState) onInitEdit() }}
            >
              <div className="flex items-center gap-2 text-left">
                <div className="rounded-md bg-emerald-50 text-emerald-600 p-1.5 shrink-0">
                  <BookOpen className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{subject.subjectName}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {subject.subjectCode || 'No code'}
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-3 pb-2" onClick={(e) => e.stopPropagation()}>
              {/* Existing skill mappings */}
              <div className="mb-3">
                <p className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> Mapped skills
                </p>
                {subject.subjectSkills.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    No skills mapped yet. Run AI mapping from the Skill Mapping view.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {subject.subjectSkills.map((ms) => (
                      <Badge
                        key={ms.skill.id}
                        variant="outline"
                        className={`text-[10px] gap-1 ${COVERAGE_BADGE[ms.coverageLevel] || 'bg-slate-100 text-slate-700'}`}
                      >
                        {ms.skill.skillName}
                        <span className="opacity-60">· {ms.coverageLevel}</span>
                        {ms.mappingScore != null && (
                          <span className="opacity-60">· {Math.round(ms.mappingScore)}%</span>
                        )}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Edit form */}
              <div className="grid md:grid-cols-2 gap-3 mt-2">
                <div className="space-y-1.5">
                  <Label htmlFor={`syl-${subject.id}`} className="text-xs flex items-center gap-1">
                    <FileText className="h-3 w-3" /> Syllabus
                  </Label>
                  <Textarea
                    id={`syl-${subject.id}`}
                    rows={5}
                    placeholder="Edit syllabus..."
                    value={editState?.syllabus ?? ''}
                    onChange={(e) => onSetField('syllabus', e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`out-${subject.id}`} className="text-xs flex items-center gap-1">
                    <Layers className="h-3 w-3" /> Learning outcomes
                  </Label>
                  <Textarea
                    id={`out-${subject.id}`}
                    rows={5}
                    placeholder="Edit learning outcomes..."
                    value={editState?.outcomes ?? ''}
                    onChange={(e) => onSetField('outcomes', e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end mt-2">
                <Button
                  size="sm"
                  onClick={(e) => { e.stopPropagation(); onSave() }}
                  disabled={editState?.saving}
                >
                  {editState?.saving
                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    : <Save className="h-3.5 w-3.5" />}
                  Save changes
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </TableCell>
      <TableCell className="hidden md:table-cell text-sm text-muted-foreground align-top pt-4">
        {subject.course.courseName}
      </TableCell>
      <TableCell className="hidden sm:table-cell align-top pt-4">
        {subject.semester
          ? <Badge variant="outline">Sem {subject.semester}</Badge>
          : <span className="text-xs text-muted-foreground">—</span>}
      </TableCell>
      <TableCell className="align-top pt-4">
        <Badge className={subject.subjectSkills.length === 0
          ? 'bg-slate-100 text-slate-600'
          : 'bg-violet-100 text-violet-700'}>
          {subject.subjectSkills.length}
        </Badge>
      </TableCell>
    </TableRow>
  )
}
