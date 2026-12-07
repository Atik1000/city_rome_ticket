import Link from "next/link"
import Image from "next/image"

/**
 * Iconic Rome Tours logo.
 * tone="dark"  → navy/gold artwork for light backgrounds (navbar, auth pages).
 * tone="light" → white/gold artwork for dark backgrounds (footer).
 */
export default function Logo({
  tone = "dark",
  className = "",
}: {
  tone?: "dark" | "light"
  className?: string
}) {
  return (
    <Link href="/" aria-label="Iconic Rome Tours home" className={`group inline-flex items-center ${className}`}>
      <Image
        src={tone === "light" ? "/images/logo-light.png" : "/images/logo.png"}
        alt="Iconic Rome Tours"
        width={900}
        height={340}
        priority
        className={`h-auto object-contain transition-transform duration-300 group-hover:scale-[1.02] ${
          tone === "light" ? "w-[200px] sm:w-[230px]" : "w-[150px] sm:w-[170px]"
        }`}
      />
    </Link>
  )
}
