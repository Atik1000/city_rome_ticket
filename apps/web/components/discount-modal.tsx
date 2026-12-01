"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { X, ArrowRight, Percent, Loader2 } from "lucide-react"
import { getTourNotice, type TourNotice } from "@/services/tourService"

export default function DiscountModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [notice, setNotice] = useState<TourNotice | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  // Which notice was dismissed, so a new or edited notice shows again right away.
  const [dismissKey, setDismissKey] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const initModal = async () => {
      setIsLoading(true)
      try {
        const data = await getTourNotice()
        const activeNotice = data.results?.find((n: TourNotice) => n.is_active)
        if (!activeNotice || cancelled) return

        // Show each notice at most once every 12 hours per browser.
        const key = `notice_last_closed_${activeNotice.id}_${hash(activeNotice.title + activeNotice.description)}`
        setDismissKey(key)
        let lastClosed: string | null = null
        try {
          lastClosed = localStorage.getItem(key)
        } catch {}
        const twelveHours = 12 * 60 * 60 * 1000
        if (!lastClosed || Date.now() - Number(lastClosed) > twelveHours) {
          setNotice(activeNotice)
          setIsOpen(true)
        }
      } catch (error) {
        console.error("Failed to load notice:", error)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    initModal()
    return () => {
      cancelled = true
    }
  }, [])

  const handleClose = () => {
    setIsOpen(false)
    if (dismissKey) {
      try {
        localStorage.setItem(dismissKey, Date.now().toString())
      } catch {}
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Handle email submission
    console.log("Email submitted:", email)
    handleClose()
    setEmail("")
  }

  if (!isOpen && !isLoading) return null
  if (!isOpen && isLoading) return null

  return (
    <>
      {/* Backdrop - changed from bg-black bg-opacity-40 to bg-black/30 for better transparency and website visibility */}
      <div className="fixed inset-0 bg-black/30 z-40 transition-opacity" onClick={handleClose} />

      {/* Modal */}
      <div className="fixed inset-0 flex items-center justify-center z-50 px-4">
        <div className="bg-white rounded-2xl shadow-warm-lg border border-gold/30 w-full max-w-md overflow-hidden">
          {/* Brand header */}
          <div className="bg-gradient-to-b from-[#3063a6] to-brand px-6 py-3 relative flex items-center justify-between gap-4">
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold-light/70 to-transparent" />
            <div className="flex items-center gap-3 justify-center">
              <div className="flex-shrink-0">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 ring-1 ring-gold-light/60">
                <Percent className="h-5 w-5 text-brand" />
              </div>
            </div>
            <h2 className="font-serif text-xl font-semibold text-white flex-1 leading-tight">
              Important Notice
            </h2>
            </div>
            {/* Close button */}
            <button
              onClick={handleClose}
              className="flex-shrink-0 text-white hover:bg-brand-dark p-1 rounded transition"
              aria-label="Close"
            >
              <X size={24} />
            </button>
          </div>

          {/* White Body */}
          <div className="px-6 py-6 space-y-4 min-h-[100px] flex flex-col justify-center">
            {isLoading ? (
              <div className="py-1">
                <Loader2 className="animate-spin text-brand" size={40} />
              </div>
            ) : (
              <>
                {notice && (
                  <div className=" space-y-2">
                    <h4 className="text-lg font-medium text-ink leading-relaxed">{notice.description}</h4>
                  </div>
                )}

                {/* <p className="text-gray-700 text-center font-medium">To receive your discount, enter your email below.</p> */}

                {/* Email Input Form */}
                {/* <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="flex items-center bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-500">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter email address"
                      required
                      className="flex-1 px-4 py-3 text-gray-700 placeholder-gray-400 focus:outline-none bg-white"
                    />
                    <button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 transition flex-shrink-0"
                      aria-label="Submit"
                    >
                      <ArrowRight size={20} />
                    </button>
                  </div>
                </form> */}

                {/* Disclaimer */}
                {/* <p className="text-xs text-gray-600 text-center leading-relaxed">
                  You'll receive occasional promotional emails for Iconic Rome Tickets products. You can opt out at any time.
                </p> */}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

/** Short, stable fingerprint of the notice text. */
function hash(text: string) {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}
