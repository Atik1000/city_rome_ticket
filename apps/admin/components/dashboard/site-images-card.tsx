'use client'

import { useEffect, useRef, useState } from 'react'
import { ImageIcon, ImagePlus, Loader2, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageLoader } from '@/components/dashboard/page-loader'
import {
  getSiteImages,
  updateSiteImages,
  uploadSiteImage,
  apiErrorMessage,
  SiteImages,
} from '@/app/lib/api'

const WEB_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://iconicrometours.com'

const SLOTS: { key: keyof SiteImages; title: string; hint: string; fallback: string }[] = [
  {
    key: 'hero_image',
    title: 'Hero section',
    hint: 'Background of the top of the homepage, behind the search bar. Landscape, at least 1920px wide.',
    fallback: '/images/carousel1.jpg',
  },
  {
    key: 'cta_image',
    title: 'CTA section',
    hint: 'Background of the "Book the Past, Experience the Eternal" section. Replaces the default video.',
    fallback: '',
  },
]

/** Pick the homepage hero and CTA images. Each change is saved right away. */
export function SiteImagesCard({ token }: { token: string | null }) {
  const [images, setImages] = useState<SiteImages>({ hero_image: '', cta_image: '' })
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<keyof SiteImages | null>(null)
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const inputs = useRef<Partial<Record<keyof SiteImages, HTMLInputElement | null>>>({})

  useEffect(() => {
    if (!token) return
    let cancelled = false
    getSiteImages(token)
      .then((data) => { if (!cancelled) setImages(data) })
      .catch(() => { if (!cancelled) setStatus({ type: 'error', message: 'Could not load the homepage images. Reload the page to try again.' }) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [token])

  const save = async (key: keyof SiteImages, value: string, message: string) => {
    if (!token) return
    const saved = await updateSiteImages(token, { [key]: value })
    setImages(saved)
    setStatus({ type: 'success', message })
  }

  const handleFile = async (key: keyof SiteImages, file: File | undefined) => {
    if (!token || !file) return
    setBusy(key)
    setStatus(null)
    try {
      const { file: path } = await uploadSiteImage(token, file)
      await save(key, path, 'Image saved. The homepage now shows it.')
    } catch (err) {
      setStatus({ type: 'error', message: apiErrorMessage(err, 'Could not upload this image. Try again.') })
    } finally {
      setBusy(null)
      const input = inputs.current[key]
      if (input) input.value = ''
    }
  }

  const reset = async (key: keyof SiteImages) => {
    setBusy(key)
    setStatus(null)
    try {
      await save(key, '', 'Back to the default. The homepage now shows it.')
    } catch (err) {
      setStatus({ type: 'error', message: apiErrorMessage(err, 'Could not reset this image. Try again.') })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card className="border-border/80 overflow-hidden shadow-warm p-0 gap-0">
      <div className="p-4 sm:p-5 border-b border-border/70 bg-warm-wash flex items-center gap-2">
        <ImageIcon size={18} className="text-gold" aria-hidden="true" />
        <h2 className="font-display font-semibold tracking-tight text-foreground text-base sm:text-lg">Homepage Images</h2>
      </div>

      {loading ? (
        <PageLoader label="Loading homepage images" className="min-h-[200px] p-12" />
      ) : (
        <div className="p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {SLOTS.map((slot) => {
              const current = images[slot.key]
              const preview = current
                ? current
                : slot.fallback
                  ? `${WEB_URL}${slot.fallback}`
                  : ''
              return (
                <div key={slot.key} className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{slot.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{slot.hint}</p>
                  </div>
                  <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border bg-secondary">
                    {preview ? (
                      <img src={preview} alt={`${slot.title} image`} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Default video</div>
                    )}
                    {!current && (
                      <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">Default</span>
                    )}
                    {busy === slot.key && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/60">
                        <Loader2 className="animate-spin text-primary" size={28} />
                      </div>
                    )}
                  </div>
                  <input
                    ref={(el) => { inputs.current[slot.key] = el }}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => handleFile(slot.key, e.target.files?.[0])}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy !== null}
                      onClick={() => inputs.current[slot.key]?.click()}
                      className="cursor-pointer border-primary text-primary hover:bg-primary/10"
                    >
                      <ImagePlus size={16} />
                      {current ? 'Change image' : 'Choose image'}
                    </Button>
                    {current && (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={busy !== null}
                        onClick={() => reset(slot.key)}
                        className="cursor-pointer text-muted-foreground"
                      >
                        <RotateCcw size={16} />
                        Use default
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {status && (
            <p
              role={status.type === 'error' ? 'alert' : 'status'}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${status.type === 'error' ? 'border-destructive/15 bg-destructive/5 text-destructive' : 'border-success/20 bg-success/5 text-success'}`}
            >
              {status.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              {status.message}
            </p>
          )}
        </div>
      )}
    </Card>
  )
}
