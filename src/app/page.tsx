'use client'

import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import jsPDF from 'jspdf'
import {
  GraduationCap,
  Target,
  User,
  ClipboardList,
  Rocket,
  Map,
  Sparkles,
  Loader2,
  AlertCircle,
  RotateCcw,
  Download,
  Copy,
  Check,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'

type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced'

interface ProfileData {
  interests: string
  currentSkills: string
  experienceLevel: ExperienceLevel
  careerGoals: string
}

interface RoadmapResponse {
  success: boolean
  roadmap: string
  profileId: string
  error?: string
}

const experienceLevels: ExperienceLevel[] = ['Beginner', 'Intermediate', 'Advanced']

export default function Home() {
  const { toast } = useToast()
  const [profile, setProfile] = useState<ProfileData>({
    interests: '',
    currentSkills: '',
    experienceLevel: 'Beginner',
    careerGoals: '',
  })
  const [roadmap, setRoadmap] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [isCopied, setIsCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const roadmapRef = useRef<HTMLDivElement>(null)

  const handleGenerateRoadmap = async () => {
    // Validate that at least one meaningful field is filled
    if (!profile.interests.trim() && !profile.currentSkills.trim() && !profile.careerGoals.trim()) {
      setError('Please fill in at least one field to generate a roadmap.')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/generate-roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      })

      const data: RoadmapResponse = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate roadmap. Please try again.')
      }

      setRoadmap(data.roadmap)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopyText = async () => {
    if (!roadmap) return
    try {
      await navigator.clipboard.writeText(roadmap)
      setIsCopied(true)
      toast({
        title: 'Success',
        description: 'Roadmap copied to clipboard!',
      })
      setTimeout(() => setIsCopied(false), 2000)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to copy text.',
      })
    }
  }

  const handleDownloadPDF = async () => {
    if (!roadmap) return
    setIsDownloading(true)
    try {
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 20
      const contentWidth = pageWidth - margin * 2
      let y = margin
      let pageNum = 1

      // ── helpers ──────────────────────────────────────────────────
      const stripMd = (s: string) =>
        s.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/`(.*?)`/g, '$1')

      const drawFooter = () => {
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(8)
        pdf.setTextColor(180, 180, 180)
        pdf.text('Career Roadmap  •  AI Generated', margin, pageHeight - 8)
        pdf.text(`Page ${pageNum}`, pageWidth - margin, pageHeight - 8, { align: 'right' })
        pdf.setDrawColor(230, 230, 230)
        pdf.setLineWidth(0.2)
        pdf.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12)
      }

      const newPage = () => {
        drawFooter()
        pdf.addPage()
        pageNum++
        y = margin
      }

      const checkPage = (needed: number) => {
        if (y + needed > pageHeight - 18) newPage()
      }

      // ── Cover banner ─────────────────────────────────────────────
      pdf.setFillColor(236, 72, 153)
      pdf.rect(0, 0, pageWidth, 36, 'F')
      pdf.setFillColor(190, 24, 93)
      pdf.rect(0, 26, pageWidth, 10, 'F')

      // icon circle
      pdf.setFillColor(255, 255, 255)
      pdf.circle(margin + 6, 14, 6, 'F')
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(8)
      pdf.setTextColor(236, 72, 153)
      pdf.text('CR', margin + 6, 15.5, { align: 'center' })

      // title
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(20)
      pdf.setTextColor(255, 255, 255)
      pdf.text('Career Roadmap', margin + 16, 16)

      // date
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(8.5)
      pdf.setTextColor(255, 210, 230)
      pdf.text(
        `Generated  ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`,
        margin + 16, 23
      )

      // tagline strip
      pdf.setFont('helvetica', 'italic')
      pdf.setFontSize(8)
      pdf.setTextColor(255, 240, 248)
      pdf.text('Powered by AI  •  Personalized for You', margin + 16, 31)

      y = 48   // content starts below banner

      // ── Parse markdown ───────────────────────────────────────────
      const lines = roadmap.split('\n')

      for (let i = 0; i < lines.length; i++) {
        const raw = lines[i]
        const trimmed = raw.trim()

        if (!trimmed) { y += 3; continue }

        // ── H1
        if (/^# [^#]/.test(trimmed)) {
          checkPage(16)
          const text = stripMd(trimmed.replace(/^# /, ''))
          pdf.setFillColor(236, 72, 153)
          pdf.rect(margin, y - 4.5, 3, 11, 'F')
          pdf.setFont('helvetica', 'bold')
          pdf.setFontSize(14)
          pdf.setTextColor(25, 25, 25)
          const wrapped = pdf.splitTextToSize(text, contentWidth - 7)
          pdf.text(wrapped, margin + 6, y)
          y += wrapped.length * 7.5 + 3
          pdf.setDrawColor(236, 72, 153)
          pdf.setLineWidth(0.35)
          pdf.line(margin, y - 1, pageWidth - margin, y - 1)
          pdf.setLineWidth(0.2)
          y += 4
          continue
        }

        // ── H2
        if (/^## [^#]/.test(trimmed)) {
          checkPage(13)
          const text = stripMd(trimmed.replace(/^## /, ''))
          pdf.setFillColor(249, 168, 212)
          pdf.rect(margin, y - 3.5, 2.5, 9, 'F')
          pdf.setFont('helvetica', 'bold')
          pdf.setFontSize(12)
          pdf.setTextColor(131, 24, 67)
          const wrapped = pdf.splitTextToSize(text, contentWidth - 7)
          pdf.text(wrapped, margin + 6, y)
          y += wrapped.length * 6.5 + 2
          pdf.setDrawColor(249, 168, 212)
          pdf.setLineWidth(0.25)
          pdf.line(margin + 6, y - 1, pageWidth - margin, y - 1)
          pdf.setLineWidth(0.2)
          y += 3
          continue
        }

        // ── H3
        if (/^### /.test(trimmed)) {
          checkPage(10)
          const text = stripMd(trimmed.replace(/^### /, ''))
          pdf.setFont('helvetica', 'bold')
          pdf.setFontSize(10.5)
          pdf.setTextColor(157, 23, 77)
          const wrapped = pdf.splitTextToSize(text, contentWidth - 4)
          pdf.text(wrapped, margin + 2, y)
          y += wrapped.length * 6 + 2
          continue
        }

        // ── HR
        if (/^[-*_]{3,}$/.test(trimmed)) {
          checkPage(8)
          pdf.setDrawColor(215, 215, 215)
          pdf.setLineWidth(0.3)
          pdf.line(margin, y, pageWidth - margin, y)
          pdf.setLineWidth(0.2)
          y += 6
          continue
        }

        // ── Blockquote
        if (trimmed.startsWith('> ')) {
          const text = stripMd(trimmed.slice(2))
          const wrapped = pdf.splitTextToSize(text, contentWidth - 12)
          checkPage(wrapped.length * 5.5 + 8)
          const boxH = wrapped.length * 5.5 + 6
          pdf.setFillColor(253, 242, 248)
          pdf.rect(margin, y - 4, contentWidth, boxH, 'F')
          pdf.setFillColor(236, 72, 153)
          pdf.rect(margin, y - 4, 2.5, boxH, 'F')
          pdf.setFont('helvetica', 'italic')
          pdf.setFontSize(9.5)
          pdf.setTextColor(107, 23, 65)
          pdf.text(wrapped, margin + 6, y)
          y += boxH + 3
          continue
        }

        // ── Unordered list
        if (/^[-*+]\s/.test(trimmed)) {
          const depth = Math.min(Math.floor((raw.match(/^(\s*)/)?.[1].length ?? 0) / 2), 3)
          const indentX = margin + 5 + depth * 5
          const bulletW = contentWidth - 6 - depth * 5
          const text = stripMd(trimmed.replace(/^[-*+]\s/, ''))
          const wrapped = pdf.splitTextToSize(text, bulletW - 4)
          checkPage(wrapped.length * 5.5 + 2)
          pdf.setFillColor(236, 72, 153)
          pdf.circle(indentX - 1, y - 1.5, depth === 0 ? 1.2 : 0.8, 'F')
          pdf.setFont('helvetica', 'normal')
          pdf.setFontSize(10)
          pdf.setTextColor(45, 45, 45)
          pdf.text(wrapped, indentX + 2, y)
          y += wrapped.length * 5.5 + 1.5
          continue
        }

        // ── Ordered list
        if (/^\d+\.\s/.test(trimmed)) {
          const num = trimmed.match(/^(\d+)/)?.[1] ?? ''
          const text = stripMd(trimmed.replace(/^\d+\.\s/, ''))
          const wrapped = pdf.splitTextToSize(text, contentWidth - 12)
          checkPage(wrapped.length * 5.5 + 2)
          pdf.setFont('helvetica', 'bold')
          pdf.setFontSize(10)
          pdf.setTextColor(219, 39, 119)
          pdf.text(`${num}.`, margin + 2, y)
          pdf.setFont('helvetica', 'normal')
          pdf.setTextColor(45, 45, 45)
          pdf.text(wrapped, margin + 11, y)
          y += wrapped.length * 5.5 + 1.5
          continue
        }

        // ── Paragraph
        const text = stripMd(trimmed)
        const wrapped = pdf.splitTextToSize(text, contentWidth)
        checkPage(wrapped.length * 5.5 + 3)
        pdf.setFont('helvetica', 'normal')
        pdf.setFontSize(10)
        pdf.setTextColor(55, 55, 55)
        pdf.text(wrapped, margin, y)
        y += wrapped.length * 5.5 + 3
      }

      drawFooter()
      pdf.save(`Career_Roadmap_${new Date().getTime()}.pdf`)
      toast({ title: 'Success', description: 'PDF downloaded successfully!' })
    } catch (err) {
      console.error('PDF Error:', err)
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to generate PDF. Please try again.' })
    } finally {
      setIsDownloading(false)
    }
  }



  const handleReset = () => {
    setProfile({
      interests: '',
      currentSkills: '',
      experienceLevel: 'Beginner',
      careerGoals: '',
    })
    setRoadmap(null)
    setError(null)
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-white via-pink-50/30 to-rose-50/40">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-md">
            <Map className="size-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">Career Roadmap</h1>
            <p className="text-sm text-muted-foreground hidden sm:block">
              Get a personalized AI-powered career roadmap based on your profile
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Profile Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="shadow-md border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <User className="size-5 text-pink-500" />
                Your Profile
              </CardTitle>
              <CardDescription>
                Tell us about yourself to get a personalized roadmap
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Interests */}
              <div className="space-y-2">
                <Label htmlFor="interests" className="flex items-center gap-2 text-sm font-medium">
                  <GraduationCap className="size-4 text-pink-500" />
                  Interests
                </Label>
                <Input
                  id="interests"
                  placeholder="AI, web development, cloud..."
                  value={profile.interests}
                  onChange={(e) => setProfile({ ...profile, interests: e.target.value })}
                  disabled={isLoading}
                  className="transition-all focus-visible:border-pink-300 focus-visible:ring-pink-200/50"
                />
              </div>

              {/* Current Skills */}
              <div className="space-y-2">
                <Label htmlFor="currentSkills" className="flex items-center gap-2 text-sm font-medium">
                  <Target className="size-4 text-pink-500" />
                  Current Skills
                </Label>
                <Input
                  id="currentSkills"
                  placeholder="Python, React, SQL..."
                  value={profile.currentSkills}
                  onChange={(e) => setProfile({ ...profile, currentSkills: e.target.value })}
                  disabled={isLoading}
                  className="transition-all focus-visible:border-pink-300 focus-visible:ring-pink-200/50"
                />
              </div>

              {/* Experience Level */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <User className="size-4 text-pink-500" />
                  Experience Level
                </Label>
                <div className="flex gap-2">
                  {experienceLevels.map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setProfile({ ...profile, experienceLevel: level })}
                      disabled={isLoading}
                      className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 border cursor-pointer ${
                        profile.experienceLevel === level
                          ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white border-pink-500 shadow-md shadow-pink-200'
                          : 'bg-white text-muted-foreground border-border hover:border-pink-200 hover:text-pink-600'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Career Goals */}
              <div className="space-y-2">
                <Label htmlFor="careerGoals" className="flex items-center gap-2 text-sm font-medium">
                  <ClipboardList className="size-4 text-pink-500" />
                  Career Goals
                </Label>
                <Textarea
                  id="careerGoals"
                  placeholder="I want to become a senior engineer in 2 years..."
                  value={profile.careerGoals}
                  onChange={(e) => setProfile({ ...profile, careerGoals: e.target.value })}
                  disabled={isLoading}
                  className="min-h-[100px] transition-all focus-visible:border-pink-300 focus-visible:ring-pink-200/50"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={handleGenerateRoadmap}
                  disabled={isLoading}
                  className="flex-1 h-12 text-base font-semibold bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white shadow-lg shadow-pink-200/50 transition-all duration-300 hover:shadow-pink-300/50 hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="size-5 animate-spin" />
                      Generating Roadmap...
                    </>
                  ) : (
                    <>
                      <Rocket className="size-5" />
                      Generate Roadmap
                    </>
                  )}
                </Button>

                {(roadmap || error) && (
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    disabled={isLoading}
                    className="h-12 px-4 cursor-pointer hover:border-pink-200 hover:text-pink-600"
                  >
                    <RotateCcw className="size-4" />
                  </Button>
                )}
              </div>

              {/* Error Message */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-start gap-2 p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-100"
                  >
                    <AlertCircle className="size-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.div>

        {/* Roadmap Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <Card className="shadow-md border-0 bg-white/90 backdrop-blur-sm overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sparkles className="size-5 text-pink-500" />
                Your Personalized Roadmap
              </CardTitle>
              {roadmap && !isLoading && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyText}
                    className="h-9 px-3 gap-2 cursor-pointer border-pink-100 hover:bg-pink-50 hover:text-pink-600"
                  >
                    {isCopied ? <Check className="size-4" /> : <Copy className="size-4" />}
                    <span className="hidden sm:inline">{isCopied ? 'Copied' : 'Copy'}</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadPDF}
                    disabled={isDownloading}
                    className="h-9 px-3 gap-2 cursor-pointer border-pink-100 hover:bg-pink-50 hover:text-pink-600"
                  >
                    {isDownloading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Download className="size-4" />
                    )}
                    <span className="hidden sm:inline">
                      {isDownloading ? 'Downloading...' : 'PDF'}
                    </span>
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-8 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/6" />
                  <div className="mt-4 space-y-3">
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                  <div className="mt-4 space-y-3">
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                  <div className="mt-4 space-y-3">
                    <Skeleton className="h-6 w-1/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                  </div>
                </div>
              ) : roadmap ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6 }}
                  className="roadmap-content prose prose-slate max-w-none p-4 rounded-xl border border-pink-50 bg-white shadow-sm"
                  ref={roadmapRef}
                >
                  <ReactMarkdown>{roadmap}</ReactMarkdown>
                </motion.div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 rounded-full bg-pink-50 flex items-center justify-center mb-4">
                    <Map className="size-8 text-pink-300" />
                  </div>
                  <h3 className="text-lg font-semibold text-muted-foreground mb-1">No roadmap yet</h3>
                  <p className="text-sm text-muted-foreground/70 max-w-sm">
                    Fill in your profile to generate a personalized career roadmap
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t bg-white/80 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 text-center">
          <p className="text-sm text-muted-foreground">
            Powered by AI — Personalized career roadmaps in seconds
          </p>
        </div>
      </footer>
    </div>
  )
}
