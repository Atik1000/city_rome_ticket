'use client'

import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'

// The panel has no typography plugin, so each element is styled here.
const components: Components = {
  h1: (props) => <h1 className="font-display text-2xl font-semibold text-foreground mt-6 mb-3" {...props} />,
  h2: (props) => <h2 className="font-display text-xl font-semibold text-foreground mt-6 mb-3" {...props} />,
  h3: (props) => <h3 className="font-display text-lg font-semibold text-foreground mt-5 mb-2" {...props} />,
  p: (props) => <p className="text-sm leading-relaxed text-muted-foreground mb-4" {...props} />,
  ul: (props) => <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground mb-4 marker:text-gold" {...props} />,
  ol: (props) => <ol className="list-decimal pl-5 space-y-1.5 text-sm text-muted-foreground mb-4" {...props} />,
  strong: (props) => <strong className="font-semibold text-foreground" {...props} />,
  a: (props) => <a className="text-primary underline underline-offset-2" target="_blank" rel="noreferrer" {...props} />,
  blockquote: (props) => (
    <blockquote className="border-l-2 border-gold bg-secondary/40 rounded-r-lg px-4 py-3 my-4 italic [&>p]:mb-0 [&>p]:text-foreground" {...props} />
  ),
  // eslint-disable-next-line @next/next/no-img-element
  img: ({ alt, ...props }) => <img alt={alt ?? ''} className="rounded-lg my-4 max-w-full" {...props} />,
  hr: () => <div className="gold-hairline my-6" aria-hidden="true" />,
  code: (props) => <code className="rounded bg-secondary px-1 py-0.5 text-xs" {...props} />,
  table: (props) => (
    <div className="overflow-x-auto my-4">
      <table className="w-full text-sm border border-border" {...props} />
    </div>
  ),
  th: (props) => <th className="border border-border bg-secondary/50 px-3 py-2 text-left font-semibold" {...props} />,
  td: (props) => <td className="border border-border px-3 py-2 text-muted-foreground" {...props} />,
}

export function MarkdownPreview({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  )
}
