'use client'

import { useState } from 'react'
import { AlertCircle, X, MailCheck, Loader2, ExternalLink, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { useMe } from '@/lib/session'

interface ResendResponse {
  ok: boolean
  sent?: boolean
  devPreviewUrl?: string
  message?: string
  error?: string
}

export function EmailVerificationBanner() {
  const { user } = useMe()
  const { toast } = useToast()
  const [sending, setSending] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [devLink, setDevLink] = useState<string | null>(null)

  if (!user || user.isEmailVerified || dismissed) return null

  const handleResend = async () => {
    if (!user.email) return
    setSending(true)
    setDevLink(null)
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email }),
      })
      const data: ResendResponse = await res.json().catch(() => ({ ok: false }))
      if (!res.ok || !data.ok) {
        toast({
          title: 'Could not resend verification email',
          description: data.error || data.message || 'Please try again later.',
          variant: 'destructive',
        })
        return
      }
      if (data.devPreviewUrl) setDevLink(data.devPreviewUrl)
      toast({
        title: 'Verification email sent',
        description: data.message || `A verification link has been sent to ${user.email}.`,
      })
    } catch (e) {
      toast({
        title: 'Resend failed',
        description: e instanceof Error ? e.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      role="region"
      aria-label="Email verification reminder"
      className="w-full bg-gradient-to-r from-amber-50 via-amber-50/80 to-emerald-50 border-b border-amber-200/70"
    >
      <div className="px-4 md:px-6 py-2.5 flex items-start sm:items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
          <p className="text-xs sm:text-sm text-amber-900 leading-snug">
            Please verify your email{' '}
            <span className="font-semibold break-all">({user.email})</span>
            <span className="hidden sm:inline"> — unverified accounts have limited functionality.</span>
          </p>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs border-amber-300 text-amber-800 hover:bg-amber-100"
            onClick={handleResend}
            disabled={sending}
          >
            {sending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Resend verification email
          </Button>
          <button
            type="button"
            aria-label="Dismiss verification reminder"
            onClick={() => setDismissed(true)}
            className="text-amber-700 hover:text-amber-900 rounded p-1"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {devLink && (
          <div className="w-full flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/80 px-3 py-2 mt-1">
            <MailCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <p className="text-xs text-emerald-900 flex-1">
              <span className="font-semibold">Dev mode:</span> click to verify —{' '}
              <a
                href={devLink}
                className="font-medium underline underline-offset-2 inline-flex items-center gap-0.5 break-all"
              >
                {devLink}
                <ExternalLink className="h-3 w-3 inline" />
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
