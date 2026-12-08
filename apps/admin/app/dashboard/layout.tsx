'use client'

import React from "react"

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import type { ScopeTopic } from '@iconic/db/permissions'
import { useAuth } from '@/app/contexts/auth-context'
import { Sidebar } from '@/components/dashboard/sidebar'
import { Topbar } from '@/components/dashboard/topbar'

const AREAS: { prefix: string; topic: ScopeTopic; label: string }[] = [
  { prefix: '/dashboard/tours', topic: 'tours', label: 'Tours' },
  { prefix: '/dashboard/bookings', topic: 'bookings', label: 'Bookings' },
  { prefix: '/dashboard/contact-requests', topic: 'contacts', label: 'Contact Requests' },
  { prefix: '/dashboard/notices', topic: 'notices', label: 'Notices' },
  { prefix: '/dashboard/blogs', topic: 'blogs', label: 'Blogs' },
]

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const { isAuthenticated, can } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  // Typing a URL must not get around the sidebar: each area needs its Read scope.
  const area = AREAS.find((a) => pathname.startsWith(a.prefix))
  const blocked = !!area && !can(area.topic, 'read')

  useEffect(() => {
    // Check if mobile on mount and on resize
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Close sidebar when clicking outside on mobile
  const handleBackdropClick = () => {
    if (isMobile) {
      setIsSidebarOpen(false)
    }
  }

  if (!isAuthenticated) {
    router.push('/login')
    return null
  }

  return (
    <div className="bg-background min-h-screen flex flex-col">
      {/* Topbar - Fixed at top, beside the sidebar on desktop */}
      <div
        className={`fixed top-0 right-0 h-16 z-30 transition-all duration-300 ${
          !isMobile ? (isSidebarCollapsed ? 'left-20' : 'left-64') : 'left-0'
        }`}
      >
        <Topbar 
          isSidebarOpen={isSidebarOpen} 
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebarCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isMobile={isMobile}
        />
      </div>

      {/* Backdrop for mobile */}
      {isSidebarOpen && isMobile && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={handleBackdropClick}
        />
      )}

      {/* Sidebar - Fixed on desktop, overlay on mobile */}
      <div
        className={`fixed top-0 left-0 bottom-0 z-50 transition-all duration-300 ease-in-out ${
          isMobile
            ? isSidebarOpen
              ? 'translate-x-0'
              : '-translate-x-full'
            : 'translate-x-0'
        }`}
      >
        <Sidebar 
          isMobile={isMobile} 
          onClose={() => setIsSidebarOpen(false)}
          isCollapsed={isSidebarCollapsed}
        />
      </div>

      {/* Main Content - Responsive margin based on sidebar visibility */}
      <main
        className={`flex-1 pt-16 transition-all duration-300 ${
          !isMobile ? (isSidebarCollapsed ? 'ml-20' : 'ml-64') : ''
        }`}
      >
        <div className="p-4 sm:p-6 md:p-8 min-h-full w-full">
          {blocked ? (
            <div role="alert" className="mx-auto mt-16 max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-warm">
              <h1 className="font-display text-xl font-semibold text-foreground">No access to {area!.label}</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Your admin account does not have the Read scope for this area. Ask an owner to update your scopes in Settings.
              </p>
            </div>
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  )
}
