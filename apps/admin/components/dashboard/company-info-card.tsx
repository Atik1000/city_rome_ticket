'use client'

import { useEffect, useState } from 'react'
import { Building2, CheckCircle2, AlertCircle, Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageLoader } from '@/components/dashboard/page-loader'
import { getCompanyInfo, updateCompanyInfo, CompanyInfo } from '@/app/lib/api'

const EMPTY: CompanyInfo = { email: '', phone: '', facebook: '', instagram: '', tiktok: '' }

const FIELDS: {
  key: keyof CompanyInfo
  label: string
  type: string
  placeholder: string
  hint: string
}[] = [
  {
    key: 'email',
    label: 'Email',
    type: 'email',
    placeholder: 'info@iconicrometours.com',
    hint: 'Shown in the footer, contact, about and legal pages.',
  },
  {
    key: 'phone',
    label: 'Phone number',
    type: 'tel',
    placeholder: '+39 371 046 2213',
    hint: 'Include the country code. Also used in booking confirmation emails.',
  },
  {
    key: 'facebook',
    label: 'Facebook',
    type: 'url',
    placeholder: 'https://facebook.com/yourpage',
    hint: 'Leave empty to hide the Facebook icon in the footer.',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    type: 'url',
    placeholder: 'https://instagram.com/yourprofile',
    hint: 'Leave empty to hide the Instagram icon in the footer.',
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    type: 'url',
    placeholder: 'https://tiktok.com/@yourprofile',
    hint: 'Leave empty to hide the TikTok icon in the footer.',
  },
]

export function CompanyInfoCard({ token }: { token: string | null }) {
  const [form, setForm] = useState<CompanyInfo>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof CompanyInfo, string>>>({})
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    getCompanyInfo(token)
      .then((info) => {
        if (!cancelled) setForm({ ...EMPTY, ...info })
      })
      .catch(() => {
        if (!cancelled) setStatus({ type: 'error', message: 'Could not load company info. Reload the page to try again.' })
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    setSaving(true)
    setErrors({})
    setStatus(null)
    try {
      const saved = await updateCompanyInfo(token, form)
      setForm({ ...EMPTY, ...saved })
      setStatus({ type: 'success', message: 'Company info saved. The website now shows these details.' })
    } catch (err: any) {
      const fieldErrors: Partial<Record<keyof CompanyInfo, string>> = {}
      if (err && typeof err === 'object') {
        for (const { key } of FIELDS) {
          const value = err[key]
          if (value) fieldErrors[key] = Array.isArray(value) ? value.join(' ') : String(value)
        }
      }
      setErrors(fieldErrors)
      setStatus({
        type: 'error',
        message:
          Object.keys(fieldErrors).length > 0
            ? 'Fix the highlighted fields, then save again.'
            : err?.detail || 'Could not save company info. Try again.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="border-border/80 overflow-hidden shadow-warm p-0 gap-0">
      <div className="p-4 sm:p-5 border-b border-border/70 bg-warm-wash flex items-center gap-2">
        <Building2 size={18} className="text-gold" aria-hidden="true" />
        <h2 className="font-display font-semibold tracking-tight text-foreground text-base sm:text-lg">Company Info</h2>
      </div>

      {loading ? (
        <PageLoader label="Loading company info" className="min-h-[200px] p-12" />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="p-4 sm:p-6 space-y-5">
          <p className="text-sm text-muted-foreground">
            All fields are optional. Email and phone replace the contact details shown on the website; social
            icons appear in the footer only for the links you fill in.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
            {FIELDS.map((field) => {
              const id = `company-${field.key}`
              const error = errors[field.key]
              return (
                <div key={field.key} className="space-y-1.5">
                  <Label htmlFor={id}>{field.label}</Label>
                  <Input
                    id={id}
                    type={field.type}
                    value={form[field.key]}
                    placeholder={field.placeholder}
                    autoComplete="off"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={`${id}-hint`}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                    className="border-border bg-background"
                  />
                  <p id={`${id}-hint`} className={`text-xs ${error ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {error || field.hint}
                  </p>
                </div>
              )
            })}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <p
              role="status"
              aria-live="polite"
              className={`flex items-center gap-2 text-sm min-h-5 ${
                status?.type === 'error' ? 'text-destructive' : 'text-success'
              }`}
            >
              {status && (
                <>
                  {status.type === 'error' ? <AlertCircle size={16} aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
                  {status.message}
                </>
              )}
            </p>
            <Button
              type="submit"
              disabled={saving}
              className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 h-10 px-5 rounded-lg cursor-pointer shadow-lg shadow-primary/15"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {saving ? 'Saving…' : 'Save Company Info'}
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
