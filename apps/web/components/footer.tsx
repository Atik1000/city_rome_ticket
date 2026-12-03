"use client"
import Link from "next/link"
import { Facebook, Instagram, Mail, Phone, MapPin } from "lucide-react"
import { motion } from "framer-motion"
import { useLanguage } from "@/components/LanguageProvider"
import { useCompanyInfo } from "@/components/CompanyInfoProvider"
import { telHref } from "@/lib/company-info"
import Logo from "./logo"

/** lucide has no TikTok mark, so the glyph is drawn here. */
function TikTokIcon({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.3 0 .59.05.86.12V9.01a6.33 6.33 0 0 0-.86-.06A6.34 6.34 0 0 0 3.15 15.3a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.69a8.18 8.18 0 0 0 4.78 1.53V6.79a4.85 4.85 0 0 1-1.02-.1z" />
    </svg>
  )
}

const columnFade = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.5, ease: "easeOut" as const, delay },
})

export default function Footer() {
  const { t } = useLanguage()
  const company = useCompanyInfo()
  // An icon appears only for a link that was filled in under Settings → Company Info.
  const socials = [
    { label: "Facebook", href: company.facebook, Icon: Facebook },
    { label: "Instagram", href: company.instagram, Icon: Instagram },
    { label: "TikTok", href: company.tiktok, Icon: TikTokIcon },
  ].filter((social) => social.href)

  return (
    <footer className="w-full bg-espresso text-white">
      {/* Gold hairline */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-gold/60 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Brand / short description */}
          <motion.div {...columnFade(0)} className="lg:col-span-6">
            <div className="space-y-5">
              <Logo tone="light" />

              <p className="text-xs text-white/50 tracking-[0.25em] uppercase">
                {t.footer.toursTickets}
              </p>

              <p className="text-sm text-white/80 leading-relaxed max-w-md">
                {t.footer.tagline}
              </p>

              {/* Quick contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <a
                  href={`mailto:${company.email}`}
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 hover:bg-white/10 transition"
                >
                  <span className="h-9 w-9 rounded-lg bg-gold/15 flex items-center justify-center text-white">
                    <Mail size={18} />
                  </span>
                  <span className="text-sm text-white break-all">
                    {company.email}
                  </span>
                </a>

                <a
                  href={telHref(company.phone)}
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 hover:bg-white/10 transition"
                >
                  <span className="h-9 w-9 rounded-lg bg-gold/15 flex items-center justify-center text-white">
                    <Phone size={18} />
                  </span>
                  <span className="text-sm text-white">{company.phone}</span>
                </a>
              </div>

              <p className="flex items-center gap-2 text-sm text-white/60">
                <MapPin size={16} className="text-white" /> Rome, Italy
              </p>
            </div>
          </motion.div>

          {/* Links */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-8 sm:gap-12">
            {/* Support */}
            <motion.div {...columnFade(0.1)}>
              <h3 className="font-semibold text-sm tracking-widest uppercase text-white">
                {t.footer.support}
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <Link href="/contact" className="text-white/70 hover:text-white transition-colors">
                    {t.footer.contact}
                  </Link>
                </li>
                <li>
                  <Link href="/legal-notice" className="text-white/70 hover:text-white transition-colors">
                    {t.footer.legalNotice}
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="text-white/70 hover:text-white transition-colors">
                    {t.footer.privacyPolicy}
                  </Link>
                </li>
                <li>
                  <Link href="/terms-and-conditions" className="text-white/70 hover:text-white transition-colors">
                    {t.footer.terms}
                  </Link>
                </li>
              </ul>
            </motion.div>

            {/* Company */}
            <motion.div {...columnFade(0.18)}>
              <h3 className="font-semibold text-sm tracking-widest uppercase text-white">
                {t.footer.company}
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <Link href="/about-us" className="text-white/70 hover:text-white transition-colors">
                    {t.footer.aboutUs}
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="text-white/70 hover:text-white transition-colors">
                    Blog
                  </Link>
                </li>
                <li>
                  <Link href="/tour" className="text-white/70 hover:text-white transition-colors">
                    {t.nav.tours}
                  </Link>
                </li>
              </ul>
            </motion.div>

          </div>
        </div>

        {/* Divider */}
        <div className="mt-12 h-px w-full bg-white/10" />

        {/* Bottom row */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-white/55 text-center sm:text-left">
            © 2019 – 2026 Iconic Rome Tickets · iconicrometours.com
          </p>

          {socials.length > 0 && (
            <div className="flex items-center gap-3">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition"
                  aria-label={label}
                >
                  <Icon size={20} className="text-white/80" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  )
}
