'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'
import { useMe } from '@/lib/session'
import {
  ResumeAnalysisResult,
  type AnalysisResult as ParsedAnalysis,
} from './resume-analysis-result'
import {
  Sparkles, Upload, FileText, Loader2, Wand2, Download, Trash2,
  ChevronRight, FileUp, AlertCircle, X, Target,
} from 'lucide-react'

interface ResumeRecord {
  id: string
  fileName: string
  fileExtension?: string | null
  fileSize?: number | null
  analysisStatus: string
  uploadedAt: string
  analysisResult?: string | null
}

interface UploadResponse {
  ok: boolean
  resume?: { id: string; fileName: string; fileExtension?: string; fileSize?: number; uploadedAt: string; analysisStatus: string }
  analysis?: ParsedAnalysis
  addedSkills?: string[]
  warnings?: string[]
  error?: string
  modelAvailable?: boolean
  llmAvailable?: boolean
}

const MAX_SIZE = 5 * 1024 * 1024 // 5MB
const ACCEPTED_EXT = ['pdf', 'docx', 'txt']

const SAMPLE_RESUME = `Aarav Sharma
MCA Candidate — NIT Surat | aarav.sharma@student.ac.in | +91 9876543210

SUMMARY
Final-year Master of Computer Applications student passionate about backend engineering
and ML systems. Built 6+ academic projects in Python, Java and Node.js. CGPA 8.7.

EXPERIENCE
Software Engineering Intern, Tech Mahindra (May 2024 - Jul 2024)
- Built REST APIs in Spring Boot serving 50k requests/day.
- Wrote unit tests with JUnit; reduced production bugs by 20%.

PROJECTS
- Smart Attendance System (Python, OpenCV, Flask) — face recognition with 95% accuracy.
- Resume Analyzer (Node.js, React, OpenAI) — parses resumes and extracts structured skills.

EDUCATION
MCA, National Institute of Technology Surat (2023-2026) — CGPA 8.7
BCA, St. Xavier's College (2020-2023) — 88%

SKILLS
Python (advanced), Java (intermediate), JavaScript (advanced), React (intermediate),
SQL (advanced), Docker (beginner), Git (intermediate), Spring Boot (intermediate),
Machine Learning (intermediate), AWS (beginner)`

function formatBytes(n?: number | null): string {
  if (!n) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

function extBadgeClass(ext?: string | null): string {
  if (!ext) return 'bg-slate-100 text-slate-700'
  switch (ext.toLowerCase()) {
    case 'pdf': return 'bg-rose-100 text-rose-700'
    case 'docx': return 'bg-violet-100 text-violet-700'
    case 'txt': return 'bg-slate-100 text-slate-700'
    default: return 'bg-slate-100 text-slate-700'
  }
}

export function ResumeAnalyzerView() {
  const { refresh } = useMe()
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload')
  const [targetRole, setTargetRole] = useState('')
  const [pasteText, setPasteText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [progress, setProgress] = useState<string>('')
  const [result, setResult] = useState<ParsedAnalysis | null>(null)

  const [resumes, setResumes] = useState<ResumeRecord[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ResumeRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadList = useCallback(async () => {
    setLoadingList(true)
    try {
      const res = await fetch('/api/resumes', { cache: 'no-store' })
      const data = await res.json()
      setResumes(data.resumes || [])
    } catch {
      /* silent */
    } finally {
      setLoadingList(false)
    }
  }, [])

  useEffect(() => {
    void loadList()
  }, [loadList])

  const pickFile = (f: File | null) => {
    if (!f) {
      setFile(null)
      return
    }
    const ext = f.name.split('.').pop()?.toLowerCase() || ''
    if (!ACCEPTED_EXT.includes(ext)) {
      toast({
        title: 'Unsupported file type',
        description: `Only PDF, DOCX, and TXT files are accepted (.${ext} not supported).`,
        variant: 'destructive',
      })
      return
    }
    if (f.size > MAX_SIZE) {
      toast({
        title: 'File too large',
        description: 'Max file size is 5 MB.',
        variant: 'destructive',
      })
      return
    }
    setFile(f)
  }

  const handleUpload = async () => {
    if (!file) {
      toast({ title: 'No file selected', description: 'Pick a PDF, DOCX, or TXT resume first.', variant: 'destructive' })
      return
    }
    setAnalyzing(true)
    setProgress('Uploading file…')
    setResult(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      if (targetRole.trim()) fd.append('targetRole', targetRole.trim())
      fd.append('addSkillsToProfile', 'true')

      const res = await fetch('/api/resumes/upload', { method: 'POST', body: fd, cache: 'no-store' })
      setProgress('AI is reading your resume and extracting skills…')
      const data: UploadResponse = await res.json().catch(() => ({ ok: false }))
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Upload failed (${res.status})`)
      }
      setResult(data.analysis || null)
      const addedCount = data.addedSkills?.length || 0
      const isFallback = (data.analysis as { _source?: string } | null)?._source === 'builtin-fallback'

      // Show appropriate notice based on which analyser was used
      if (isFallback) {
        toast({
          title: 'Analysis complete (offline mode)',
          description: 'Built-in analyser extracted your skills and computed a resume score. For deeper AI analysis (improvement suggestions, missing skills), configure .z-ai-config or start the Python model service.',
          variant: 'default',
        })
      } else if (data.llmAvailable === false && data.modelAvailable === true) {
        toast({
          title: 'Analysis complete (limited mode)',
          description: 'The custom ML model extracted your skills and predicted your role. LLM deep analysis (improvement suggestions, missing skills) was unavailable — see .z-ai-config.example to enable it.',
          variant: 'default',
        })
      } else if (addedCount > 0) {
        toast({
          title: 'Analysis complete',
          description: `${addedCount} skill${addedCount === 1 ? '' : 's'} added to your profile.`,
        })
      } else {
        toast({ title: 'Analysis complete', description: 'No new skills were added (all were already on your profile).' })
      }
      if (data.warnings && data.warnings.length > 0) {
        toast({
          title: 'Extraction warnings',
          description: data.warnings.join(' '),
          variant: 'destructive',
        })
      }
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      await Promise.all([loadList(), refresh()])
    } catch (e) {
      toast({
        title: 'Resume analysis failed',
        description: e instanceof Error ? e.message : 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setAnalyzing(false)
      setProgress('')
    }
  }

  const handlePasteAnalyze = async () => {
    if (pasteText.trim().length < 20) {
      toast({ title: 'Resume text too short', description: 'Paste at least 20 characters.', variant: 'destructive' })
      return
    }
    setAnalyzing(true)
    setResult(null)
    try {
      const res = await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          text: pasteText,
          targetRole: targetRole.trim() || undefined,
          addSkillsToProfile: true,
        }),
      })
      const data: UploadResponse = await res.json().catch(() => ({ ok: false }))
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Analysis failed (${res.status})`)
      }
      setResult(data.analysis || null)
      const addedCount = data.addedSkills?.length || 0
      if (addedCount > 0) {
        toast({
          title: 'Analysis complete',
          description: `${addedCount} skill${addedCount === 1 ? '' : 's'} added to your profile.`,
        })
      } else {
        toast({ title: 'Analysis complete', description: 'All extracted skills were already on your profile.' })
      }
      await Promise.all([loadList(), refresh()])
    } catch (e) {
      toast({
        title: 'AI analysis failed',
        description: e instanceof Error ? e.message : 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setAnalyzing(false)
    }
  }

  const handleDownload = (r: ResumeRecord) => {
    // Opens the download endpoint in a new tab; the browser streams the file
    window.open(`/api/resumes/${r.id}/download`, '_blank', 'noopener,noreferrer')
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/resumes/${deleteTarget.id}`, { method: 'DELETE', cache: 'no-store' })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.error || `Failed (${res.status})`)
      }
      setResumes((prev) => prev.filter((r) => r.id !== deleteTarget.id))
      if (expandedId === deleteTarget.id) setExpandedId(null)
      await refresh()
      toast({ title: 'Resume deleted', description: deleteTarget.fileName })
      setDeleteTarget(null)
    } catch (e) {
      toast({
        title: 'Could not delete resume',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Resume Analyzer</h1>
        <p className="text-sm text-muted-foreground">
          Upload a PDF/DOCX/TXT resume or paste the text — AI extracts skills, experience, projects, and a resume score.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'upload' | 'paste')}>
        <TabsList>
          <TabsTrigger value="upload"><FileUp className="h-3.5 w-3.5 mr-1" /> Upload Resume</TabsTrigger>
          <TabsTrigger value="paste"><FileText className="h-3.5 w-3.5 mr-1" /> Paste Text</TabsTrigger>
        </TabsList>

        {/* Upload tab */}
        <TabsContent value="upload" className="space-y-4 mt-4">
          <Card className="border-emerald-200/60 bg-gradient-to-br from-emerald-50/50 via-white to-violet-50/40">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <span className="rounded-md bg-emerald-100 text-emerald-700 p-1.5">
                  <Sparkles className="h-4 w-4" />
                </span>
                AI Resume Analysis
              </CardTitle>
              <CardDescription>
                Drop your resume below (PDF, DOCX, or TXT — max 5 MB). AI will extract skills, experience, projects, certifications, keywords, a resume score, and improvement suggestions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="targetRole" className="text-xs flex items-center gap-1">
                    <Target className="h-3 w-3" /> Target role (optional)
                  </Label>
                  <Input
                    id="targetRole"
                    placeholder="e.g. Machine Learning Engineer"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Providing a target role enables missing-skills detection.
                  </p>
                </div>
              </div>

              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragOver(false)
                  const f = e.dataTransfer.files?.[0]
                  if (f) pickFile(f)
                }}
                className={`rounded-lg border-2 border-dashed p-6 text-center transition ${
                  dragOver
                    ? 'border-emerald-400 bg-emerald-50/60'
                    : 'border-muted-foreground/25 hover:border-emerald-300 hover:bg-emerald-50/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => pickFile(e.target.files?.[0] || null)}
                />
                {file ? (
                  <div className="space-y-2">
                    <FileText className="h-8 w-8 mx-auto text-emerald-600" />
                    <p className="text-sm font-medium break-all">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(file.size)} · .{file.name.split('.').pop()}
                    </p>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = '' }}
                      >
                        <X className="h-3.5 w-3.5" /> Remove
                      </Button>
                      <Button size="sm" onClick={handleUpload} disabled={analyzing}>
                        {analyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                        Analyze with AI
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                    <p className="text-sm">
                      Drag &amp; drop your resume here, or{' '}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-emerald-700 underline underline-offset-2 font-medium"
                      >
                        browse
                      </button>
                    </p>
                    <p className="text-xs text-muted-foreground">PDF, DOCX, or TXT — up to 5 MB</p>
                  </div>
                )}
              </div>

              {analyzing && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-3 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                  <p className="text-xs text-emerald-800">
                    {progress || 'Analyzing…'} This can take 5–15 seconds.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Paste tab */}
        <TabsContent value="paste" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <span className="rounded-md bg-violet-100 text-violet-700 p-1.5">
                  <FileText className="h-4 w-4" />
                </span>
                Paste Resume Text
              </CardTitle>
              <CardDescription>
                Copy the plain text of your resume and run the same AI analysis without uploading a file.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="targetRolePaste" className="text-xs flex items-center gap-1">
                  <Target className="h-3 w-3" /> Target role (optional)
                </Label>
                <Input
                  id="targetRolePaste"
                  placeholder="e.g. Backend Engineer"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                />
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Tip: you can copy the text from your PDF resume.</p>
                <Button variant="outline" size="sm" onClick={() => setPasteText(SAMPLE_RESUME)}>
                  <Wand2 className="h-3.5 w-3.5" /> Use sample
                </Button>
              </div>
              <Textarea
                rows={8}
                placeholder="Paste your resume text here..."
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
              <div className="flex justify-end">
                <Button onClick={handlePasteAnalyze} disabled={analyzing || pasteText.trim().length < 20}>
                  {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  Analyze with AI
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Analysis result */}
      {analyzing && !result && (
        <Card>
          <CardContent className="py-10">
            <div className="flex flex-col items-center gap-3 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              <p className="text-sm text-muted-foreground">{progress || 'AI is analyzing your resume…'}</p>
              <Skeleton className="h-32 w-full max-w-xl" />
            </div>
          </CardContent>
        </Card>
      )}

      {result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600" /> Latest Analysis
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setResult(null)}>
              <X className="h-3.5 w-3.5" /> Dismiss
            </Button>
          </div>
          <ResumeAnalysisResult analysis={result} />
        </div>
      )}

      {/* Past resumes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Past Resumes</CardTitle>
          <CardDescription>
            Previously analyzed resumes. Click a row to view its analysis, download the original file, or delete it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingList ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          ) : resumes.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
              No resumes analyzed yet. Upload or paste your first resume above.
            </div>
          ) : (
            <Accordion
              type="single"
              collapsible
              className="w-full"
              value={expandedId || undefined}
              onValueChange={(v) => setExpandedId(v || null)}
            >
              {resumes.map((r) => {
                let parsed: ParsedAnalysis | null = null
                try {
                  parsed = r.analysisResult ? JSON.parse(r.analysisResult) : null
                } catch { /* ignore */ }
                return (
                  <AccordionItem key={r.id} value={r.id}>
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center justify-between w-full pr-3 gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="text-sm font-medium truncate">{r.fileName}</span>
                          {r.fileExtension && (
                            <Badge className={`text-[10px] ${extBadgeClass(r.fileExtension)}`}>
                              .{r.fileExtension}
                            </Badge>
                          )}
                          {r.fileSize != null && (
                            <span className="text-[10px] text-muted-foreground hidden sm:inline">
                              {formatBytes(r.fileSize)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px]">{r.analysisStatus}</Badge>
                          <span className="text-xs text-muted-foreground hidden md:inline">
                            {new Date(r.uploadedAt).toLocaleDateString()}
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-3 pt-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>Uploaded {new Date(r.uploadedAt).toLocaleString()}</span>
                          {r.fileSize != null && <span>· {formatBytes(r.fileSize)}</span>}
                          <div className="ml-auto flex items-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleDownload(r)}>
                              <Download className="h-3.5 w-3.5" /> Download
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                              onClick={() => setDeleteTarget(r)}
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </Button>
                          </div>
                        </div>
                        {parsed ? (
                          <ResumeAnalysisResult analysis={parsed} />
                        ) : (
                          <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>No parsed analysis available for this resume.</span>
                          </div>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )
              })}
            </Accordion>
          )}
        </CardContent>
      </Card>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this resume?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{deleteTarget?.fileName}</strong> and any
              skills that originated from it (and are not present in another resume).
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Delete resume
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
