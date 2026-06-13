import React from 'react'

export default function TopNav() {
  return (
    <header
      className="flex items-center gap-3 px-5 h-12 flex-shrink-0 relative z-10"
      style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}
    >
      {/* Brand accent line */}
      <div className="nav-accent-line absolute bottom-0 left-0 right-0" />

      {/* Logo */}
      <a href="/" className="flex items-center gap-2.5 no-underline">
        {/* Route-path icon */}
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="5" cy="5" r="2.5" fill="var(--brand)" />
          <circle cx="19" cy="19" r="2.5" fill="var(--brand)" opacity="0.5" />
          <path d="M5 7.5V12C5 14.2 6.8 16 9 16H15C17.2 16 19 14.2 19 12V16.5" stroke="var(--brand)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span
          className="font-display text-base font-bold tracking-tight"
          style={{ color: 'var(--text-1)', letterSpacing: '-0.02em' }}
        >
          Safar<span style={{ color: 'var(--brand)' }}>AI</span>
        </span>
        <span className="text-text-muted text-[10px] font-medium hidden sm:inline ml-1" style={{ opacity: 0.8 }}>
          Islamabad Transit Intelligence
        </span>
      </a>

      {/* Right nav items */}
      <div className="flex items-center gap-2 ml-auto">
        <a href="/personal-route" className="personal-route-nav-button">
          Zarmeena's Route
        </a>
        <a href="/my-route" className="personal-route-nav-button">
          Dawood's Route
        </a>
      </div>
    </header>
  )
}
