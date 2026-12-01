import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

// Mirrors the hand-styled markup of the original static blog posts.
const components: Components = {
  h1: ({ node, ...props }) => (
    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-12 mb-6" {...props} />
  ),
  h2: ({ node, ...props }) => (
    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink mt-12 mb-6" {...props} />
  ),
  h3: ({ node, ...props }) => (
    <h3 className="font-serif text-lg font-semibold text-foreground mt-8 mb-4" {...props} />
  ),
  p: ({ node, ...props }) => (
    <p className="text-muted-foreground leading-relaxed mb-6" {...props} />
  ),
  ul: ({ node, ...props }) => (
    <ul
      className="bg-cream/60 border border-gold/25 rounded-2xl p-6 md:p-8 my-8 space-y-4 text-muted-foreground"
      {...props}
    />
  ),
  ol: ({ node, ...props }) => (
    <ol className="list-decimal pl-6 space-y-2 text-muted-foreground leading-relaxed mb-6" {...props} />
  ),
  strong: ({ node, ...props }) => <strong className="font-semibold text-foreground" {...props} />,
  a: ({ node, href, ...props }) => {
    const external = /^https?:\/\//.test(href ?? "");
    return (
      <a
        href={href}
        className="text-brand underline underline-offset-4 hover:text-brand/80"
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...props}
      />
    );
  },
  // A trailing attribution paragraph ("— Author") is styled like the original pull quotes.
  blockquote: ({ node, ...props }) => (
    <blockquote
      className="border-l-2 border-gold bg-cream/40 rounded-r-2xl p-6 md:p-8 my-8 [&>p]:mb-0 [&>p]:text-foreground [&>p]:font-medium [&>p]:italic [&>p+p]:mt-4 [&>p:last-child:not(:first-child)]:not-italic [&>p:last-child:not(:first-child)]:text-accent [&>p:last-child:not(:first-child)]:font-semibold"
      {...props}
    />
  ),
  // eslint-disable-next-line @next/next/no-img-element
  img: ({ node, alt, ...props }) => <img alt={alt ?? ""} className="w-full rounded-2xl my-8" {...props} />,
  hr: () => <div aria-hidden="true" className="gold-rule w-28 my-10" />,
  table: ({ node, ...props }) => (
    <div className="overflow-x-auto my-8">
      <table className="w-full text-sm border border-gold/25" {...props} />
    </div>
  ),
  th: ({ node, ...props }) => (
    <th className="border border-gold/25 bg-cream/60 px-4 py-2 text-left font-semibold text-foreground" {...props} />
  ),
  td: ({ node, ...props }) => (
    <td className="border border-gold/25 px-4 py-2 text-muted-foreground" {...props} />
  ),
};

export default function BlogMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  );
}
