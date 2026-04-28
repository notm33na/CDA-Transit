import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'

function formatDur(s) {
  if (s == null) return '—'
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}m ${sec.toString().padStart(2, '0')}s`
}

export default function Tooltip({ tooltip }) {
  if (!tooltip) return null
  const { x, y, data } = tooltip
  return (
    <AnimatePresence>
      <motion.div
        key="tooltip"
        className="transit-tooltip"
        style={{ left: x + 14, top: y - 10 }}
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.12 }}
      >
        {data.type === 'edge' && (
          <>
            <div className="font-semibold text-white mb-1 text-xs">{data.source} → {data.target}</div>
            <div className="text-text-muted text-xs mb-0.5">Route: <span className="text-silver">{data.route}</span></div>
            <div className="text-text-muted text-xs mb-0.5">Avg: <span className="text-white font-semibold">{formatDur(data.avg_duration)}</span></div>
            <div className="text-text-muted text-xs mb-0.5">Min: <span className="text-success font-medium">{formatDur(data.min_duration)}</span></div>
            <div className="text-text-muted text-xs mb-0.5">Max: <span className="text-bottleneck font-medium">{formatDur(data.max_duration)}</span></div>
            <div className="text-text-muted text-xs">Trips: <span className="text-white font-semibold">{data.case_count}</span></div>
          </>
        )}
        {data.type === 'node' && (
          <>
            <div className="font-semibold text-white text-xs mb-1">{data.label}</div>
            {data.isShared && <div className="text-xs" style={{ color: '#E8E8E8' }}>Shared stop (multi-route)</div>}
          </>
        )}
      </motion.div>
    </AnimatePresence>
  )
}
