'use client'

import { useEffect, useMemo, useState } from 'react'
import { format, eachDayOfInterval } from 'date-fns'
import type { DateRange } from 'react-day-picker'
import { CalendarRange, CheckCircle2, Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Calendar } from '@/components/ui/calendar'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { ModalHeader } from '@/components/dashboard/modal-header'
import { bulkCreateTourDates, apiErrorMessage, type BulkDatesResult } from '@/app/lib/api'
import { useAuth } from '@/app/contexts/auth-context'
import { cn } from '@/lib/utils'

interface BulkDatesModalProps {
  isOpen: boolean
  onClose: () => void
  /** Called after a successful upload so the page can reload its dates. */
  onSaved: () => void
  tourId: number | string
}

// Monday first, as on the calendar. Values are JS weekdays (0 = Sunday).
const WEEKDAYS = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
]

// Half-hour grid from 06:00 to 22:00; anything else can be typed in.
const GRID_TIMES = Array.from({ length: 33 }, (_, i) => {
  const minutes = 6 * 60 + i * 30
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
})

const INVENTORY = [
  { key: 'available_adults', label: 'Adults' },
  { key: 'available_children', label: 'Children' },
  { key: 'available_infants', label: 'Infants' },
  { key: 'available_youth', label: 'Youth' },
] as const
type InventoryKey = (typeof INVENTORY)[number]['key']

const emptyInventory: Record<InventoryKey, string> = {
  available_adults: '20',
  available_children: '10',
  available_infants: '5',
  available_youth: '10',
}

const today = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export function BulkDatesModal({ isOpen, onClose, onSaved, tourId }: BulkDatesModalProps) {
  const { token } = useAuth()
  const [range, setRange] = useState<DateRange | undefined>()
  const [weekdays, setWeekdays] = useState<number[]>(WEEKDAYS.map((w) => w.value))
  const [times, setTimes] = useState<string[]>([])
  const [customTime, setCustomTime] = useState('')
  const [inventory, setInventory] = useState(emptyInventory)
  const [overwrite, setOverwrite] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<BulkDatesResult | null>(null)

  // Fresh form every time the modal opens.
  useEffect(() => {
    if (!isOpen) return
    setRange(undefined)
    setWeekdays(WEEKDAYS.map((w) => w.value))
    setTimes([])
    setCustomTime('')
    setInventory(emptyInventory)
    setOverwrite(false)
    setError(null)
    setResult(null)
  }, [isOpen])

  const days = useMemo(() => {
    if (!range?.from) return []
    return eachDayOfInterval({ start: range.from, end: range.to ?? range.from }).filter((d) =>
      weekdays.includes(d.getDay())
    )
  }, [range, weekdays])

  const toggleTime = (time: string) =>
    setTimes((prev) => (prev.includes(time) ? prev.filter((t) => t !== time) : [...prev, time].sort()))

  const addCustomTime = () => {
    if (!/^\d{2}:\d{2}$/.test(customTime)) return
    setTimes((prev) => (prev.includes(customTime) ? prev : [...prev, customTime].sort()))
    setCustomTime('')
  }

  const toggleWeekday = (value: number) =>
    setWeekdays((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]))

  const extraTimes = times.filter((t) => !GRID_TIMES.includes(t))
  const slotTotal = days.length * times.length
  const canSubmit = !!range?.from && days.length > 0 && times.length > 0 && !saving

  const submit = async () => {
    if (!token || !range?.from || !canSubmit) return
    setSaving(true)
    setError(null)
    try {
      const res = await bulkCreateTourDates(token, tourId, {
        date_from: format(range.from, 'yyyy-MM-dd'),
        date_to: format(range.to ?? range.from, 'yyyy-MM-dd'),
        weekdays,
        times,
        available_adults: parseInt(inventory.available_adults) || 0,
        available_children: parseInt(inventory.available_children) || 0,
        available_infants: parseInt(inventory.available_infants) || 0,
        available_youth: parseInt(inventory.available_youth) || 0,
        overwrite,
      })
      setResult(res)
      onSaved()
    } catch (err) {
      setError(apiErrorMessage(err, 'The bulk upload failed. Nothing was saved.'))
    } finally {
      setSaving(false)
    }
  }

  const rangeText = range?.from
    ? `${format(range.from, 'd MMM yyyy')} – ${format(range.to ?? range.from, 'd MMM yyyy')}`
    : 'Pick the first and the last day on the calendar'

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !saving) onClose() }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <ModalHeader
          icon={CalendarRange}
          title="Bulk Add Dates, Times & Tickets"
          description="Create a range of dates, the same start times on each, and their ticket inventory in one go"
        />

        {result ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-success/25 bg-success-soft p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div className="text-sm text-foreground">
                <p className="font-semibold">Bulk upload saved</p>
                <ul className="mt-1.5 space-y-0.5 text-foreground/80">
                  <li>{result.dates_created} new date{result.dates_created === 1 ? '' : 's'} created ({result.dates_total} in the range)</li>
                  <li>{result.times_created} time slot{result.times_created === 1 ? '' : 's'} created</li>
                  {result.times_updated > 0 && <li>{result.times_updated} existing time slot{result.times_updated === 1 ? '' : 's'} updated</li>}
                  {result.times_skipped > 0 && <li>{result.times_skipped} existing time slot{result.times_skipped === 1 ? '' : 's'} left unchanged</li>}
                </ul>
              </div>
            </div>
            <div className="flex justify-end border-t border-border/70 pt-5">
              <Button onClick={onClose} className="cursor-pointer px-8">Done</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-7">
            {/* 1. Date range */}
            <section className="space-y-3">
              <div>
                <h3 className="font-display text-base font-semibold text-foreground">1. Date range</h3>
                <p className="text-sm text-muted-foreground" aria-live="polite">{rangeText}</p>
              </div>
              <div className="flex justify-center rounded-xl border border-border bg-card">
                <Calendar
                  mode="range"
                  selected={range}
                  onSelect={setRange}
                  numberOfMonths={2}
                  weekStartsOn={1}
                  disabled={{ before: today() }}
                  className="max-w-full overflow-x-auto"
                />
              </div>
              <div>
                <p className="mb-2 text-sm font-medium text-foreground">On these weekdays</p>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((w) => {
                    const on = weekdays.includes(w.value)
                    return (
                      <button
                        key={w.value}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleWeekday(w.value)}
                        className={cn(
                          'cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                          on
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card text-muted-foreground hover:bg-secondary'
                        )}
                      >
                        {w.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>

            {/* 2. Times */}
            <section className="space-y-3">
              <div>
                <h3 className="font-display text-base font-semibold text-foreground">2. Start times</h3>
                <p className="text-sm text-muted-foreground">
                  {times.length === 0 ? 'Select every start time the tour runs at' : `${times.length} selected: ${times.join(', ')}`}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
                {[...GRID_TIMES, ...extraTimes].map((time) => {
                  const on = times.includes(time)
                  return (
                    <button
                      key={time}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleTime(time)}
                      className={cn(
                        'cursor-pointer rounded-lg border px-2 py-1.5 text-sm font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                        on
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-foreground hover:bg-secondary'
                      )}
                    >
                      {time}
                    </button>
                  )
                })}
              </div>
              <div className="flex items-end gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="bulk-custom-time">Another time</Label>
                  <Input
                    id="bulk-custom-time"
                    type="time"
                    value={customTime}
                    onChange={(e) => setCustomTime(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomTime() } }}
                    className="w-36 border-border"
                  />
                </div>
                <Button type="button" variant="outline" onClick={addCustomTime} disabled={!customTime} className="cursor-pointer">
                  <Plus size={16} /> Add time
                </Button>
              </div>
            </section>

            {/* 3. Ticket inventory */}
            <section className="space-y-3">
              <div>
                <h3 className="font-display text-base font-semibold text-foreground">3. Ticket inventory</h3>
                <p className="text-sm text-muted-foreground">Tickets available at every time on every date</p>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {INVENTORY.map((f) => (
                  <div key={f.key} className="space-y-1.5">
                    <Label htmlFor={`bulk-${f.key}`}>{f.label}</Label>
                    <Input
                      id={`bulk-${f.key}`}
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={inventory[f.key]}
                      onChange={(e) => setInventory((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      className="border-border"
                    />
                  </div>
                ))}
              </div>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-foreground">
                <Checkbox
                  checked={overwrite}
                  onCheckedChange={(v) => setOverwrite(v === true)}
                  className="mt-0.5 cursor-pointer"
                />
                <span>
                  Also reset the inventory of time slots that already exist
                  <span className="block text-xs text-muted-foreground">
                    Off: existing time slots are left exactly as they are.
                  </span>
                </span>
              </label>
            </section>

            {error && (
              <p role="alert" className="rounded-lg border border-destructive/15 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {days.length} date{days.length === 1 ? '' : 's'} × {times.length} time{times.length === 1 ? '' : 's'} ={' '}
                <span className="font-semibold text-foreground">{slotTotal} time slot{slotTotal === 1 ? '' : 's'}</span>
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={onClose} disabled={saving} className="cursor-pointer border-border bg-transparent">
                  Cancel
                </Button>
                <Button onClick={submit} disabled={!canSubmit} className="cursor-pointer shadow-lg shadow-primary/15">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {saving ? 'Saving…' : 'Create dates & times'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
