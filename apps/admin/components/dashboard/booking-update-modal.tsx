'use client'

import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Calendar, Clock, Loader2, Trash2, UserMinus, User, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
} from '@/components/ui/alert-dialog'
import { ModalHeader, AlertModalHeader } from '@/components/dashboard/modal-header'
import { StatusBadge } from '@/components/dashboard/status-badge'
import { updateBooking, type Booking, type TourPlan, type TourTime, type TravelerDetail } from '@/app/lib/api'
import { splitTravelers, ticketCount } from '@/app/lib/booking-travelers'
import { useAuth } from '@/app/contexts/auth-context'

const STATUSES = ['processing', 'confirmed', 'completed', 'cancelled'] as const

const CATEGORIES = [
  { key: 'num_adults', label: 'Adult', price: 'price_adult' },
  { key: 'num_children', label: 'Child', price: 'price_child' },
  { key: 'num_infants', label: 'Infant', price: 'price_infant' },
  { key: 'num_youth', label: 'Youth', price: 'price_youth' },
  { key: 'num_student_eu', label: 'Student EU', price: 'price_student_eu' },
] as const
type CatKey = (typeof CATEGORIES)[number]['key']

interface DraftItem {
  id: number
  tour: TourPlan | null
  slot: TourTime | null
  counts: Record<CatKey, number>
  original: Record<CatKey, number>
  travelers: TravelerDetail[]
  /** Cancelled by the customer: kept for the record, no longer part of the total. */
  cancelled: boolean
}

const countsOf = (i: Record<CatKey, number>) =>
  Object.fromEntries(CATEGORIES.map((c) => [c.key, i[c.key] || 0])) as Record<CatKey, number>

const priceOf = (d: DraftItem) =>
  d.tour
    ? CATEGORIES.reduce((sum, c) => sum + d.counts[c.key] * parseFloat((d.tour as any)[c.price] || '0'), 0)
    : 0

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  booking: Booking
  onSaved: () => void
}

type Pending =
  | { kind: 'item'; itemId: number }
  | { kind: 'traveler'; itemId: number; row: number; name: string }

export function BookingUpdateModal({ open, onOpenChange, booking, onSaved }: Props) {
  const { token } = useAuth()
  const [items, setItems] = useState<DraftItem[]>([])
  const [deleted, setDeleted] = useState<number[]>([])
  const [status, setStatus] = useState(booking.status)
  const [reason, setReason] = useState(booking.cancelled_reason || '')
  const [pending, setPending] = useState<Pending | null>(null)
  const [deductFrom, setDeductFrom] = useState<CatKey | ''>('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fresh draft every time the modal opens.
  useEffect(() => {
    if (!open) return
    const split = splitTravelers(booking.items, booking.traveler_details)
    setItems(
      booking.items.map((it, i) => ({
        id: it.id,
        tour: typeof it.tour_plan === 'object' ? it.tour_plan : null,
        slot: typeof it.time_slot === 'object' ? it.time_slot : null,
        counts: countsOf(it),
        original: countsOf(it),
        travelers: split[i].map((s) => s.traveler),
        cancelled: it.status === 'cancelled',
      }))
    )
    setDeleted([])
    setStatus(STATUSES.includes(booking.status as any) ? booking.status : 'processing')
    setReason(booking.cancelled_reason || '')
    setError(null)
  }, [open, booking])

  const totalTickets = items.reduce((n, d) => n + ticketCount(d.counts), 0)
  const total = items.reduce((n, d) => n + (d.cancelled ? 0 : priceOf(d)), 0)
  // Cancelling always needs a reason.
  const reasonMissing = status === 'cancelled' && !reason.trim()

  const dirty =
    deleted.length > 0 ||
    status !== booking.status ||
    (status === 'cancelled' && reason !== (booking.cancelled_reason || '')) ||
    items.some((d) => CATEGORIES.some((c) => d.counts[c.key] !== d.original[c.key]))

  const pendingItem = useMemo(
    () => (pending ? items.find((d) => d.id === pending.itemId) ?? null : null),
    [pending, items]
  )
  const deductOptions = pendingItem ? CATEGORIES.filter((c) => pendingItem.counts[c.key] > 0) : []

  const askRemoveTraveler = (item: DraftItem, row: number) => {
    const name = item.travelers[row]?.name || `Traveler ${row + 1}`
    const options = CATEGORIES.filter((c) => item.counts[c.key] > 0)
    setDeductFrom(options.length === 1 ? options[0].key : '')
    setPending({ kind: 'traveler', itemId: item.id, row, name })
  }

  const confirmPending = () => {
    if (!pending) return
    if (pending.kind === 'item') {
      setItems((prev) => prev.filter((d) => d.id !== pending.itemId))
      setDeleted((prev) => [...prev, pending.itemId])
    } else {
      const cat = deductFrom || deductOptions[0]?.key
      const d = items.find((x) => x.id === pending.itemId)
      if (!cat || !d) return
      const counts = { ...d.counts, [cat]: d.counts[cat] - 1 }
      const travelers = d.travelers.filter((_, i) => i !== pending.row)
      if (ticketCount(counts) === 0) {
        // Last ticket gone: the whole item leaves the reservation.
        setItems(items.filter((x) => x.id !== d.id))
        setDeleted([...deleted, d.id])
      } else {
        setItems(items.map((x) => (x.id === d.id ? { ...x, counts, travelers } : x)))
      }
    }
    setPending(null)
  }

  const save = async () => {
    if (!token) return
    setSubmitting(true)
    setError(null)
    try {
      await updateBooking(token, String(booking.id), {
        status,
        cancelled_reason: status === 'cancelled' ? reason : null,
        deleted_item_ids: deleted,
        items: items
          .filter((d) => CATEGORIES.some((c) => d.counts[c.key] !== d.original[c.key]))
          .map((d) => ({ id: d.id, ...d.counts })),
        traveler_details: items.flatMap((d) => d.travelers),
      })
      onSaved()
      onOpenChange(false)
    } catch (e: any) {
      const msg =
        e?.non_field_errors?.join(' ') ||
        e?.status?.join?.(' ') ||
        e?.detail ||
        'Failed to update the booking.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-3xl max-h-[88vh] flex flex-col gap-0 p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-border/70 bg-warm-wash shrink-0">
            <ModalHeader
              icon={BookOpen}
              title={<>Update <span className="text-primary italic">Booking</span> #{booking.id}</>}
              description="Remove reservation items, deduct travelers, or change the status."
            />
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
            {error && (
              <div className="flex items-center gap-3 p-4 bg-destructive/5 rounded-xl border border-destructive/15 text-destructive">
                <AlertCircle size={18} className="shrink-0" />
                <span className="text-sm font-semibold">{error}</span>
              </div>
            )}

            {/* Status */}
            <section className="bg-card rounded-2xl p-5 border border-border/60 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor="booking-status" className="text-foreground font-semibold">Booking status</Label>
                <StatusBadge status={booking.status} />
              </div>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="booking-status" className="border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {status === 'cancelled' && (
                <div className="space-y-2">
                  <Label htmlFor="cancel-reason" className="text-foreground">
                    Cancellation reason <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="cancel-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Why is this booking cancelled?"
                    className="border-border min-h-[80px]"
                  />
                </div>
              )}
            </section>

            {/* Reservation items */}
            <section className="space-y-4">
              <h3 className="font-display text-base font-semibold text-foreground">Reservation items</h3>
              {items.map((d) => {
                const rows = ticketCount(d.counts)
                const onlyTicketLeft = totalTickets <= 1
                return (
                  <div key={d.id} className="bg-card rounded-2xl p-5 border border-border/60 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground leading-snug">{d.tour?.title ?? 'Tour'}</p>
                        {d.cancelled && (
                          <StatusBadge status="cancelled" label="cancelled by customer" className="mt-1.5" />
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar size={13} />
                            {d.slot?.tour_date?.date
                              ? new Date(d.slot.tour_date.date + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                              : 'N/A'}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock size={13} />
                            {d.slot?.start_time ?? 'N/A'}
                          </span>
                          <span className="tabular-nums font-semibold text-foreground">€{priceOf(d).toFixed(2)}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {CATEGORIES.filter((c) => d.counts[c.key] > 0).map((c) => (
                            <span key={c.key} className="rounded-full bg-secondary/50 px-2.5 py-0.5 text-xs font-medium text-foreground">
                              {c.label} × {d.counts[c.key]}
                            </span>
                          ))}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={items.length <= 1}
                        title={items.length <= 1 ? 'A booking needs at least one item — cancel the booking instead' : undefined}
                        onClick={() => setPending({ kind: 'item', itemId: d.id })}
                        className="shrink-0 border-destructive/30 text-destructive hover:bg-destructive/5 cursor-pointer"
                      >
                        <Trash2 size={14} /> Delete item
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {Array.from({ length: rows }).map((_, row) => {
                        const t = d.travelers[row]
                        return (
                          <div key={row} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary/25 px-3 py-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <User size={14} className="text-muted-foreground shrink-0" />
                              <div className="min-w-0">
                                <p className={`text-sm truncate ${t?.name ? 'font-medium text-foreground' : 'italic text-muted-foreground'}`}>
                                  {t?.name || `Traveler ${row + 1} (no name)`}
                                </p>
                                {t?.email && <p className="text-xs text-muted-foreground truncate">{t.email}</p>}
                              </div>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={onlyTicketLeft}
                              onClick={() => askRemoveTraveler(d, row)}
                              className="shrink-0 text-destructive hover:bg-destructive/5 cursor-pointer"
                            >
                              <UserMinus size={14} /> Deduct
                            </Button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </section>
          </div>

          <div className="px-6 py-4 border-t border-border/70 bg-secondary/30 shrink-0 flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-gold">Total price</span>
              <span className="font-display text-xl font-semibold text-foreground tabular-nums">€{total.toFixed(2)}</span>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting} className="cursor-pointer">
                Cancel
              </Button>
              <Button onClick={save} disabled={!dirty || submitting || reasonMissing} className="cursor-pointer">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Update booking
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm before deleting an item or deducting a traveler */}
      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent className="max-w-md">
          {pending?.kind === 'item' ? (
            <AlertModalHeader
              icon={Trash2}
              tone="destructive"
              title="Delete this item?"
              description={`"${pendingItem?.tour?.title ?? 'This tour'}" and its ${pendingItem ? ticketCount(pendingItem.counts) : 0} ticket(s) will be removed from the reservation, and the tickets go back on sale when you save.`}
            />
          ) : (
            <AlertModalHeader
              icon={UserMinus}
              tone="destructive"
              title={`Deduct ${pending?.kind === 'traveler' ? pending.name : 'traveler'}?`}
              description="This removes the traveler and one ticket from this tour. The ticket goes back on sale when you save."
            />
          )}

          {pending?.kind === 'traveler' && deductOptions.length > 1 && (
            <div className="space-y-2">
              <Label className="text-sm text-foreground">Which ticket type?</Label>
              <RadioGroup value={deductFrom} onValueChange={(v) => setDeductFrom(v as CatKey)} className="gap-2">
                {deductOptions.map((c) => (
                  <label key={c.key} className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 cursor-pointer">
                    <RadioGroupItem value={c.key} />
                    <span className="text-sm">{c.label}</span>
                    <span className="ml-auto text-xs text-muted-foreground tabular-nums">{pendingItem?.counts[c.key]} booked</span>
                  </label>
                ))}
              </RadioGroup>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Keep</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmPending}
              disabled={pending?.kind === 'traveler' && deductOptions.length > 1 && !deductFrom}
              className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
            >
              {pending?.kind === 'item' ? 'Delete item' : 'Deduct'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
