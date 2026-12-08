'use client'

import { History } from 'lucide-react'
import { StatusBadge } from '@/components/dashboard/status-badge'
import type { StatusLog } from '@/app/lib/api'

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

/** Who changed the status, from what to what, and when. Newest first. */
export function StatusHistory({ logs, loading = false }: { logs?: StatusLog[]; loading?: boolean }) {
  return (
    <section aria-label="Status history">
      <div className="mb-3 flex items-center gap-2">
        <History size={16} className="text-gold" aria-hidden="true" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Status History</h3>
      </div>
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading history…</p>
      ) : !logs || logs.length === 0 ? (
        <p className="text-sm text-muted-foreground">No status changes recorded yet.</p>
      ) : (
        <ol className="space-y-3">
          {logs.map((log) => (
            <li key={log.id} className="rounded-lg border border-border/70 bg-secondary/25 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                {log.from_status && log.from_status !== log.to_status && (
                  <>
                    <StatusBadge status={log.from_status} />
                    <span className="text-muted-foreground" aria-label="changed to">→</span>
                  </>
                )}
                <StatusBadge status={log.to_status} />
                {!log.from_status && <span className="text-xs text-muted-foreground">Created</span>}
              </div>
              <p className="mt-2 text-sm text-foreground">
                <span className="text-muted-foreground">By </span>
                <span className="font-semibold">{log.actor_name || 'Unknown'}</span>
                <span className="text-muted-foreground">
                  {' '}({log.actor_type === 'customer' ? 'Customer' : 'Admin'}) · {when(log.created_at)}
                </span>
              </p>
              {log.reason && (
                <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/80">
                  <span className="text-muted-foreground">Reason: </span>
                  {log.reason}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
