'use client'

import { useState, useEffect } from 'react'

export default function CollapsibleSection({
  title,
  subtitle,
  storageKey,
  headerRight,
  defaultOpen = true,
  children,
}: {
  title: string
  subtitle?: string
  storageKey: string
  headerRight?: React.ReactNode
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)

  useEffect(() => {
    const stored = localStorage.getItem(`collapsible_${storageKey}`)
    if (stored !== null) setOpen(stored === 'true')
  }, [storageKey])

  function toggle() {
    const next = !open
    setOpen(next)
    localStorage.setItem(`collapsible_${storageKey}`, String(next))
  }

  return (
    <section className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden">
      <button
        type="button"
        onClick={toggle}
        className="w-full px-6 py-4 bg-[#F8F9FA] border-b border-gray-200 flex items-center justify-between hover:bg-gray-100 transition-colors"
      >
        <div className="text-left">
          <p className="text-[15px] font-semibold text-gray-900">{title}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">
          {headerRight && (
            <span onClick={(e) => e.stopPropagation()}>{headerRight}</span>
          )}
          <svg
            className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${open ? '' : '-rotate-90'}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      <div
        className={`grid transition-[grid-template-rows] duration-200 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          {children}
        </div>
      </div>
    </section>
  )
}
