import React from 'react'
import { motion } from 'framer-motion'

export default function RouteCard({ route, isActive, onClick }) {
  return (
    <motion.div
      onClick={onClick}
      className="glass-card cursor-pointer p-3 mb-2 relative overflow-hidden"
      style={isActive ? {
        borderLeft: '3px solid transparent',
        borderImage: 'linear-gradient(135deg, #833AB4, #FD1D1D, #C0C0C0) 1',
        background: 'rgba(20, 20, 32, 0.9)',
      } : {}}
      whileHover={{ scale: 1.01, background: 'rgba(20, 20, 32, 0.7)' }}
      whileTap={{ scale: 0.98 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
    >
      {isActive && (
        <div
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{ background: 'linear-gradient(135deg, #833AB4, #FD1D1D, #C0C0C0)' }}
        />
      )}
      <div className="gradient-text text-base font-bold mb-0.5">{route.short_name}</div>
      <div className="text-xs text-text-muted leading-tight line-clamp-2 mb-1.5">{route.long_name}</div>
      {route.direction && (
        <div className="text-xs text-text-muted mb-1.5 italic">↔ {route.direction}</div>
      )}
      <div className="flex justify-between items-center">
        <div className="text-center">
          <div className="text-xs text-text-muted">Trips</div>
          <div className="text-sm font-semibold text-silver tabular-nums">{route.total_trips || '—'}</div>
        </div>
        <div className="text-center">
          <div className="text-xs text-text-muted">Headway</div>
          <div className="text-sm font-semibold text-silver tabular-nums">
            {route.average_headway_min ? `${route.average_headway_min}m` : '—'}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
