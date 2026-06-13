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
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.1 }}
      >
        {data.type === 'edge' && (
          <>
            <div className="font-semibold mb-1 text-xs" style={{ color: 'var(--text-1)' }}>{data.source} → {data.target}</div>
            <div className="text-xs mb-0.5" style={{ color: 'var(--text-3)' }}>Route: <span style={{ color: 'var(--text-2)' }}>{data.route}</span></div>
            <div className="text-xs mb-0.5" style={{ color: 'var(--text-3)' }}>Avg: <span className="font-semibold" style={{ color: 'var(--text-1)' }}>{formatDur(data.avg_duration)}</span></div>
            <div className="text-xs mb-0.5" style={{ color: 'var(--text-3)' }}>Min: <span className="font-medium" style={{ color: 'var(--cyan)' }}>{formatDur(data.min_duration)}</span></div>
            <div className="text-xs mb-0.5" style={{ color: 'var(--text-3)' }}>Max: <span className="font-medium" style={{ color: 'var(--amber)' }}>{formatDur(data.max_duration)}</span></div>
            <div className="text-xs" style={{ color: 'var(--text-3)' }}>Trips: <span className="font-semibold" style={{ color: 'var(--text-1)' }}>{data.case_count}</span></div>
          </>
        )}
        {data.type === 'node' && (
          <>
            <div className="font-semibold text-xs mb-1" style={{ color: 'var(--text-1)' }}>{data.label}</div>
            {data.isShared && <div className="text-xs" style={{ color: 'var(--brand)' }}>⬡ Transfer point</div>}
          </>
        )}
      </motion.div>
    </AnimatePresence>
  )
}
