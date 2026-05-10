import React from 'react'

export default function TopNav() {
  return (
    <header className="flex items-center gap-3 px-4 h-10 flex-shrink-0 relative z-10" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
      <div className="nav-gradient-bar absolute bottom-0 left-0 right-0 h-[2px]" />
      <a href="/" className="gradient-text text-lg font-bold tracking-tight">CDA Transit</a>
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
