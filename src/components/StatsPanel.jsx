import React, { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

function formatDur(s) {
  if (s == null || isNaN(s)) return '—'
  const m = Math.floor(Math.abs(s) / 60)
  const sec = Math.abs(s) % 60
  return `${m}m ${sec.toString().padStart(2, '0')}s`
}

function StatRow({ label, value }) {
  return (
    <div className="flex justify-between items-center py-1.5">
      <span className="text-xs text-text-muted">{label}</span>
      <span className="text-sm font-semibold tabular-nums" style={{ color: '#E8E8E8' }}>{value}</span>
    </div>
  )
}

export default function StatsPanel({ edges, tripDurations, selectedRoute, onHighlightEdge, highlightedEdge }) {
  const filteredEdges = useMemo(() =>
    selectedRoute ? edges.filter(e => e.route === selectedRoute) : edges,
    [edges, selectedRoute]
  )

  const filteredTrips = useMemo(() =>
    selectedRoute ? tripDurations.filter(t => t.route === selectedRoute) : tripDurations,
    [tripDurations, selectedRoute]
  )

  const tripStats = useMemo(() => {
    if (!filteredTrips.length) return null
    const durations = filteredTrips.map(t => t.duration)
    const avg = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
    return {
      avg,
      min: Math.min(...durations),
      max: Math.max(...durations),
    }
  }, [filteredTrips])

  const topBottlenecks = useMemo(() =>
    [...filteredEdges].sort((a, b) => b.avg_duration - a.avg_duration).slice(0, 3),
    [filteredEdges]
  )

  const topBusiest = useMemo(() =>
    [...filteredEdges].sort((a, b) => b.case_count - a.case_count).slice(0, 3),
    [filteredEdges]
  )

  const maxDur = topBottlenecks[0]?.avg_duration || 1
  const maxCount = topBusiest[0]?.case_count || 1

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={selectedRoute ?? 'all'}
        className="flex flex-col gap-3 h-full overflow-y-auto p-3"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.25 }}
      >
        {/* Card 1: Trip Duration */}
        <div className="glass-card p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-base">⏱</span>
            <span className="text-sm font-semibold text-text-primary">Trip Duration</span>
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 8 }}>
            {tripStats ? (
              <>
                <StatRow label="Average" value={formatDur(tripStats.avg)} />
                <StatRow label="Minimum" value={formatDur(tripStats.min)} />
                <StatRow label="Maximum" value={formatDur(tripStats.max)} />
              </>
            ) : (
              <p className="text-xs text-text-muted text-center py-2">No trip data</p>
            )}
          </div>
        </div>

        {/* Card 2: Slowest Segments */}
        <div className="glass-card p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-base">🔴</span>
            <span className="text-sm font-semibold text-text-primary">Slowest Segments</span>
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 8 }}>
            {topBottlenecks.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-2">No data</p>
            ) : topBottlenecks.map(e => (
              <div
                key={e.id}
                className="mb-3 cursor-pointer rounded-lg p-1.5 transition-all"
                style={{ background: highlightedEdge === e.id ? 'rgba(255,107,53,0.1)' : 'transparent' }}
                onClick={() => onHighlightEdge(e.id === highlightedEdge ? null : e.id)}
              >
                <div className="text-xs text-text-muted mb-0.5 truncate">
                  <span className="text-silver-light">{e.source}</span>
                  <span className="text-text-muted mx-1">→</span>
                  <span className="text-silver-light">{e.target}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tabular-nums" style={{ color: '#FF6B35' }}>
                    {formatDur(e.avg_duration)}
                  </span>
                </div>
                <div className="mt-1">
                  <div className="mini-bar" style={{ width: `${(e.avg_duration / maxDur) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 3: Busiest Segments */}
        <div className="glass-card p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-base">📊</span>
            <span className="text-sm font-semibold text-text-primary">Busiest Segments</span>
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 8 }}>
            {topBusiest.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-2">No data</p>
            ) : topBusiest.map(e => (
              <div
                key={e.id}
                className="mb-3 cursor-pointer rounded-lg p-1.5 transition-all"
                style={{ background: highlightedEdge === e.id ? 'rgba(131,58,180,0.1)' : 'transparent' }}
                onClick={() => onHighlightEdge(e.id === highlightedEdge ? null : e.id)}
              >
                <div className="text-xs text-text-muted mb-0.5 truncate">
                  <span className="text-silver-light">{e.source}</span>
                  <span className="text-text-muted mx-1">→</span>
                  <span className="text-silver-light">{e.target}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tabular-nums text-silver">
                    {e.case_count} trips
                  </span>
                </div>
                <div className="mt-1">
                  <div className="mini-bar-gradient" style={{ width: `${(e.case_count / maxCount) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
