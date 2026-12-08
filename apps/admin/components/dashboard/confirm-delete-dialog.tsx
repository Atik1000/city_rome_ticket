'use client'

import { useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { AlertModalHeader } from '@/components/dashboard/modal-header'
import { apiErrorMessage } from '@/app/lib/api'

interface ConfirmDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  /** Runs the delete. Throwing keeps the dialog open and shows the error. */
  onConfirm: () => Promise<void>
  errorFallback?: string
}

/** Destructive confirmation that stays open, with the error shown, if the delete fails. */
export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
  errorFallback = 'Failed to delete.',
}: ConfirmDeleteDialogProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onOpenChange(false)
    } catch (err) {
      setError(apiErrorMessage(err, errorFallback))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return
        if (!next) setError(null)
        onOpenChange(next)
      }}
    >
      <AlertDialogContent>
        <AlertModalHeader icon={Trash2} tone="destructive" title={title} description={description} />
        {error && (
          <p role="alert" className="rounded-lg border border-destructive/15 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy} className="cursor-pointer">Cancel</AlertDialogCancel>
          <Button
            onClick={confirm}
            disabled={busy}
            className="bg-destructive text-white hover:bg-destructive/90 cursor-pointer"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
