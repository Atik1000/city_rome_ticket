'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ChevronLeft, ChevronRight, X, AlertCircle, Calendar, Clock, Users, Euro, Mail, User, Phone, Globe, Trash2 } from 'lucide-react'
import { getBookingById, deleteBooking, apiErrorMessage, Booking, TourTime, TourPlan } from '@/app/lib/api'
import { StatusHistory } from '@/components/dashboard/status-history'
import { ConfirmDeleteDialog } from '@/components/dashboard/confirm-delete-dialog'
import { useAuth } from '@/app/contexts/auth-context'
import { BookingUpdateModal } from '@/components/dashboard/booking-update-modal'
import { PageHeader } from '@/components/dashboard/page-header'
import { PageLoader } from '@/components/dashboard/page-loader'
import { StatusBadge } from '@/components/dashboard/status-badge'
import { splitTravelers } from '@/app/lib/booking-travelers'

export default function BookingDetailsPage() {
  const params = useParams()
  const { token, can } = useAuth()
  const router = useRouter()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const bookingId = params.id as string
  const [booking, setBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [lightboxState, setLightboxState] = useState<{ isOpen: boolean; images: any[]; currentIndex: number }>({
    isOpen: false,
    images: [],
    currentIndex: 0
  })

  const openLightbox = (images: any[], index: number) => {
    setLightboxState({ isOpen: true, images, currentIndex: index })
  }

  const closeLightbox = () => {
    setLightboxState(prev => ({ ...prev, isOpen: false }))
  }

  const prevImage = () => {
    setLightboxState(prev => ({
      ...prev,
      currentIndex: (prev.currentIndex - 1 + prev.images.length) % prev.images.length
    }))
  }

  const nextImage = () => {
    setLightboxState(prev => ({
      ...prev,
      currentIndex: (prev.currentIndex + 1) % prev.images.length
    }))
  }

  const fetchBooking = async () => {
    if (!token || !bookingId) return
    try {
      setLoading(true)
      const data = await getBookingById(token, bookingId)
      setBooking(data)
      setError(null)
    } catch (err: any) {
      console.error('Error fetching booking detail:', err)
      setError(err.message || 'Failed to fetch booking details')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBooking()
  }, [token, bookingId])

  const travelersByItem = booking ? splitTravelers(booking.items, booking.traveler_details) : []

  if (loading) {
    return <PageLoader label="Loading booking" className="min-h-screen" />
  }

  if (error || !booking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <p className="text-lg font-medium text-foreground">{error || 'Booking not found'}</p>
        <Link href="/dashboard/bookings">
          <Button>Back to Bookings</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6 sm:space-y-8 pb-8">
      {/* Header */}
      <PageHeader
        eyebrow="Reservations"
        backHref="/dashboard/bookings"
        title="Booking Details"
        description={`Booking ID: #${booking.id}`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status Card */}
          <Card className="p-6 border-border shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight text-foreground mb-1">Booking Status</h2>
                <p className="text-sm text-muted-foreground">Current state of this reservation</p>
              </div>
              <StatusBadge status={booking.status} className="px-3.5 py-1 text-sm" />
            </div>
            {booking.status === 'cancelled' && booking.cancelled_reason && (
              <div className="mt-4 p-4 bg-destructive/5 rounded-lg border border-destructive/15 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-destructive mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-destructive mb-1">Cancellation Reason</p>
                  <p className="text-sm text-foreground/80 leading-relaxed">{booking.cancelled_reason}</p>
                </div>
              </div>
            )}
          </Card>

          {/* Items / Tour Info */}
          <Card className="p-6 border-border shadow-sm">
            <h2 className="font-display text-lg font-semibold tracking-tight text-foreground mb-6">Reserved Items</h2>
            <div className="space-y-6">
              {booking.items.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No items in this booking.</p>
              ) : (
                booking.items.map((item, index) => {
                  const timeSlot = typeof item.time_slot === 'object' ? item.time_slot as TourTime : null;
                  const tourPlan = typeof item.tour_plan === 'object' ? item.tour_plan : null;

                  return (
                    <div key={item.id} className={`${index !== 0 ? 'border-t border-border pt-8' : ''}`}>
                      {/* Tour Title & Description */}
                      {tourPlan && (
                        <div className="mb-6">
                          <h3 className="font-display text-xl font-semibold tracking-tight text-foreground mb-2">{tourPlan.title}</h3>
                          {item.status === 'cancelled' && (
                            <div className="mb-3 rounded-lg border border-destructive/15 bg-destructive/5 p-3">
                              <StatusBadge status="cancelled" label="cancelled by customer" />
                              {item.cancelled_reason && (
                                <p className="mt-2 text-sm text-foreground/80">
                                  <span className="font-semibold text-destructive">Reason: </span>
                                  {item.cancelled_reason}
                                </p>
                              )}
                            </div>
                          )}
                          <p className="text-sm text-muted-foreground transition-all cursor-pointer">
                            {tourPlan.description}
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-1 lg:grid-cols-1 xl:grid-cols-2 gap-8">
                        {/* Column 1: Booking Info */}
                        <div className="space-y-6">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex items-start gap-3">
                              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                                <Calendar size={18} />
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase font-semibold">Date</p>
                                <p className="font-medium text-foreground">
                                  {timeSlot?.tour_date?.date ? new Date(timeSlot.tour_date.date).toLocaleDateString('en-GB', {
                                    weekday: 'long',
                                    day: '2-digit',
                                    month: 'long',
                                    year: 'numeric'
                                  }) : 'N/A'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-start gap-3">
                              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                                <Clock size={18} />
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground uppercase font-semibold">Time</p>
                                <p className="font-medium text-foreground">
                                  {timeSlot?.start_time ? `${timeSlot.start_time}${timeSlot.end_time ? ` - ${timeSlot.end_time}` : ''}` : 'N/A'}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg text-primary">
                              <Users size={18} />
                            </div>
                            <div className="w-full">
                              <p className="text-xs text-muted-foreground uppercase font-semibold mb-2">Guests Breakdown</p>
                              <div className="grid grid-cols-2 gap-2 text-sm">
                                {item.num_adults > 0 && (
                                  <div className="flex justify-between p-2 bg-secondary/20 rounded">
                                    <span>Adults</span>
                                    <span className="font-bold">{item.num_adults}</span>
                                  </div>
                                )}
                                {item.num_children > 0 && (
                                  <div className="flex justify-between p-2 bg-secondary/20 rounded">
                                    <span>Children</span>
                                    <span className="font-bold">{item.num_children}</span>
                                  </div>
                                )}
                                {item.num_infants > 0 && (
                                  <div className="flex justify-between p-2 bg-secondary/20 rounded">
                                    <span>Infants</span>
                                    <span className="font-bold">{item.num_infants}</span>
                                  </div>
                                )}
                                {item.num_youth > 0 && (
                                  <div className="flex justify-between p-2 bg-secondary/20 rounded">
                                    <span>Youth</span>
                                    <span className="font-bold">{item.num_youth}</span>
                                  </div>
                                )}
                                {item.num_student_eu > 0 && (
                                  <div className="flex justify-between p-2 bg-secondary/20 rounded">
                                    <span>Student EU</span>
                                    <span className="font-bold">{item.num_student_eu}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-gold/15 rounded-lg text-gold">
                              <Euro size={18} />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground uppercase font-semibold">Item Price</p>
                              <p className="font-display text-xl font-semibold tabular-nums text-foreground">€{parseFloat(item.item_price).toFixed(2)}</p>
                            </div>
                          </div>
                        </div>

                        {/* Column 2: Tour Images / Features */}
                        <div className="space-y-6">
                          {tourPlan && tourPlan.images && tourPlan.images.length > 0 && (
                            <div>
                              <p className="text-xs text-muted-foreground uppercase font-semibold mb-3">Tour Gallery</p>
                              <div className="grid grid-cols-3 gap-2">
                                {tourPlan.images.slice(0, 6).map((img, i) => (
                                  <div
                                    key={img.id}
                                    className="relative aspect-video rounded-md overflow-hidden bg-secondary cursor-pointer"
                                    onClick={() => openLightbox(tourPlan.images, i)}
                                  >
                                    <img
                                      src={img.file}
                                      alt={`Tour image ${i + 1}`}
                                      className="object-cover w-full h-full hover:scale-105 transition-transform duration-300"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {tourPlan && (
                            <div className="grid grid-cols-2 gap-4">
                              {tourPlan.skip_the_line && (
                                <StatusBadge status="skip the line" tone="info" className="justify-center py-1" />
                              )}
                              {tourPlan.free_cancellation && (
                                <StatusBadge status="free cancellation" label="free cancellation within 24 hours" tone="success" className="justify-center py-1" />
                              )}
                              {tourPlan.pickup_included && (
                                <StatusBadge status="pickup included" tone="info" className="justify-center py-1" />
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Travelers on this reservation item */}
                      <div className="mt-6 pt-6 border-t border-dashed border-border">
                        <p className="text-xs text-muted-foreground uppercase font-semibold mb-3">
                          Travelers ({travelersByItem[index]?.length ?? 0})
                        </p>
                        {travelersByItem[index]?.length ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                            {travelersByItem[index].map(({ traveler, index: ti }) => (
                              <div key={ti} className="p-3 bg-secondary/30 rounded-lg border border-border flex items-start gap-3">
                                <div className="p-2 bg-background rounded-full text-muted-foreground">
                                  <User size={14} />
                                </div>
                                <div className="overflow-hidden">
                                  <p className="font-semibold text-foreground text-sm truncate">{traveler.name}</p>
                                  {traveler.email && (
                                    <div className="flex items-center gap-1.5 mt-1 text-muted-foreground">
                                      <Mail size={12} />
                                      <p className="text-xs truncate">{traveler.email}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">No traveler details provided.</p>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </Card>

          {/* Customer Contact */}
          <Card className="p-6 border-border shadow-sm">
            <h2 className="font-display text-lg font-semibold tracking-tight text-foreground mb-6">Customer Contact</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { icon: User, label: 'Name', value: booking.full_name, href: undefined },
                { icon: Mail, label: 'Email', value: booking.email, href: booking.email ? `mailto:${booking.email}` : undefined },
                {
                  icon: Phone,
                  label: 'WhatsApp',
                  value: booking.phone,
                  href: booking.phone ? `https://wa.me/${booking.phone.replace(/\D/g, '')}` : undefined,
                },
                { icon: Globe, label: 'Country', value: booking.country, href: undefined },
              ].map(({ icon: Icon, label, value, href }) => (
                <div key={label} className="p-4 bg-secondary/30 rounded-lg border border-border flex items-start gap-3">
                  <div className="p-2 bg-background rounded-full text-muted-foreground">
                    <Icon size={16} />
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    {value ? (
                      href ? (
                        <a
                          href={href}
                          target={href.startsWith('http') ? '_blank' : undefined}
                          rel="noopener noreferrer"
                          className="font-semibold text-sm text-primary hover:underline truncate block"
                        >
                          {value}
                        </a>
                      ) : (
                        <p className="font-semibold text-foreground text-sm truncate">{value}</p>
                      )
                    ) : (
                      <p className="text-sm text-muted-foreground italic">Not provided</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Status history: who changed the status, and when */}
          <Card className="p-6 border-border shadow-sm">
            <StatusHistory logs={booking.status_logs} />
          </Card>

        </div>

        {/* Sidebar Summary */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="p-6 border-border/80 shadow-warm sticky top-24">
            <h3 className="font-display text-lg font-semibold tracking-tight text-foreground mb-1">Summary</h3>
            <div className="gold-hairline mb-4" aria-hidden="true" />
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-border">
                <span className="text-muted-foreground text-sm">User Type</span>
                <span className="font-medium text-foreground capitalize text-sm">{booking.user_type}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-border">
                <span className="text-muted-foreground text-sm">Created At</span>
                <span className="font-medium text-foreground text-sm">
                  {new Date(booking.created_at).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                </span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-border">
                <span className="text-muted-foreground text-sm">Last Updated</span>
                <span className="font-medium text-foreground text-sm">
                  {new Date(booking.updated_at).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                </span>
              </div>
              <div className="pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-base font-semibold text-foreground">Total Price</span>
                  <span className="font-display text-2xl font-semibold tabular-nums text-primary">€{parseFloat(booking.total_price).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <Button asChild variant="outline" className="flex-1">
                <Link href="/dashboard/bookings">
                  Back to All Bookings
                </Link>
              </Button>
              {can('bookings', 'write') && (
                <Button className="flex-1 cursor-pointer" onClick={() => setEditModalOpen(true)}>
                  Edit
                </Button>
              )}
            </div>
            {can('bookings', 'delete') && (
              <Button
                variant="outline"
                className="mt-3 w-full border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive cursor-pointer"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 size={15} /> Delete Booking
              </Button>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete booking #${booking.id}?`}
        description="This permanently removes the booking and its history. Any tickets it holds go back on sale. This cannot be undone."
        confirmLabel="Delete Booking"
        onConfirm={async () => {
          await deleteBooking(token!, booking.id)
          router.push('/dashboard/bookings')
        }}
        errorFallback="Failed to delete this booking."
      />

      {/* Edit Booking Modal */}
      <BookingUpdateModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        booking={booking}
        onSaved={fetchBooking}
      />

      {/* Lightbox Modal */}
      {lightboxState.isOpen && lightboxState.images.length > 0 && (
        <div className="fixed inset-0 z-[100] bg-scrim/90 flex items-center justify-center animate-in fade-in duration-300">
          <button
            onClick={closeLightbox}
            aria-label="Close gallery"
            className="absolute top-6 right-6 p-2 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors z-[110] cursor-pointer"
          >
            <X size={24} />
          </button>

          <button
            onClick={prevImage}
            aria-label="Previous image"
            className="absolute left-4 sm:left-6 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors z-[110] cursor-pointer"
          >
            <ChevronLeft size={32} />
          </button>

          <div className="max-w-[90vw] max-h-[85vh] relative flex flex-col items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxState.images[lightboxState.currentIndex].file}
              alt="Full view"
              className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-500"
            />
            <div className="mt-4 px-4 py-2 bg-white/10 rounded-full text-sm font-medium text-white tabular-nums">
              {lightboxState.currentIndex + 1} / {lightboxState.images.length}
            </div>
          </div>

          <button
            onClick={nextImage}
            aria-label="Next image"
            className="absolute right-4 sm:right-6 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors z-[110] cursor-pointer"
          >
            <ChevronRight size={32} />
          </button>
        </div>
      )}
    </div>
  )
}
