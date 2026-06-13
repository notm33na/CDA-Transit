import React from 'react'
import { motion } from 'framer-motion'

export default function RouteCard({ route, isActive, onClick }) {
  return (
    <motion.div
      onClick={onClick}
      className="glass-card cursor-pointer p-3 mb-1.5 relative overflow-hidden"
      style={isActive ? {
        borderLeft: '2px solid var(--brand)',
        background: 'var(--brand-glow)',
        borderColor: undefined,
      } : {}}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.12 }}
    >
      {/* Active indicator dot */}
      {isActive && (
        <div
          className="absolute top-3 right-3 w-1.5 h-1.5 rounded-full"
          style={{ background: 'var(--brand)', boxShadow: '0 0 6px var(--brand-glow)' }}
        />
      )}

      <div
        className="font-display text-sm font-bold mb-0.5"
        style={{ color: isActive ? 'var(--brand-dim)' : 'var(--text-1)', letterSpacing: '-0.01em' }}
      >
        {route.short_name}
      </div>
      <div className="text-[11px] text-text-muted leading-tight line-clamp-2 mb-2">
        {route.long_name}
      </div>

      <div className="flex gap-4">
        <div>
          <div className="text-[10px] text-text-muted uppercase tracking-wider">Trips</div>
          <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text-2)' }}>
            {route.total_trips || '—'}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-text-muted uppercase tracking-wider">Headway</div>
          <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text-2)' }}>
            {route.average_headway_min ? `${route.average_headway_min}m` : '—'}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
