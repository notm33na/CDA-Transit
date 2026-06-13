import React, { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

function formatDur(s) {
  if (s == null || isNaN(s)) return '—'
  const m = Math.floor(Math.abs(s) / 60)
  const sec = Math.abs(s) % 60
  return `${m}m ${sec.toString().padStart(2, '0')}s`
}

function StatRow({ label, value, accent }) {
  return (
    <div className="flex justify-between items-center py-1.5">
      <span className="text-[11px]" style={{ color: 'var(--text-3)' }}>{label}</span>
      <span className="text-sm font-semibold tabular-nums" style={{ color: accent || 'var(--text-2)', fontFamily: "'Inter', monospace" }}>{value}</span>
    </div>
  )
}

function SectionIcon({ color, children }) {
  return (
    <div
      className="flex items-center justify-center w-6 h-6 rounded-md flex-shrink-0"
      style={{ background: `${color}15`, border: `1px solid ${color}25` }}
    >
      {children}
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
        className="flex flex-col gap-2.5 h-full overflow-y-auto p-3"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2 }}
      >
        {/* Card 1: Trip Duration */}
        <div className="glass-card p-3">
          <div className="flex items-center gap-2 mb-2">
            <SectionIcon color="#0891B2">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0891B2" strokeWidth="2.5" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            </SectionIcon>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-1)' }}>Trip Duration</span>
          </div>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
            {tripStats ? (
              <>
                <StatRow label="Average" value={formatDur(tripStats.avg)} />
                <StatRow label="Minimum" value={formatDur(tripStats.min)} accent="#0891B2" />
                <StatRow label="Maximum" value={formatDur(tripStats.max)} accent="#D97706" />
              </>
            ) : (
              <p className="text-[11px] text-center py-2" style={{ color: 'var(--text-3)' }}>No trip data</p>
            )}
          </div>
        </div>

        {/* Card 2: Slowest Segments */}
        <div className="glass-card p-3">
          <div className="flex items-center gap-2 mb-2">
            <SectionIcon color="#D97706">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round">
                <path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
            </SectionIcon>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-1)' }}>Slowest Segments</span>
          </div>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
            {topBottlenecks.length === 0 ? (
              <p className="text-[11px] text-center py-2" style={{ color: 'var(--text-3)' }}>No data</p>
            ) : topBottlenecks.map(e => (
              <div
                key={e.id}
                className="mb-2.5 cursor-pointer rounded-lg p-2 transition-all"
                style={{
                  background: highlightedEdge === e.id ? 'rgba(217, 119, 6, 0.06)' : 'transparent',
                  border: highlightedEdge === e.id ? '1px solid rgba(217, 119, 6, 0.15)' : '1px solid transparent',
                }}
                onClick={() => onHighlightEdge(e.id === highlightedEdge ? null : e.id)}
              >
                <div className="text-[11px] mb-0.5 truncate" style={{ color: 'var(--text-3)' }}>
                  <span style={{ color: 'var(--text-2)' }}>{e.source}</span>
                  <span className="mx-1" style={{ color: 'var(--text-3)' }}>→</span>
                  <span style={{ color: 'var(--text-2)' }}>{e.target}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tabular-nums" style={{ color: '#D97706' }}>
                    {formatDur(e.avg_duration)}
                  </span>
                </div>
                <div className="mt-1.5">
                  <div className="mini-bar" style={{ width: `${(e.avg_duration / maxDur) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 3: Busiest Segments */}
        <div className="glass-card p-3">
          <div className="flex items-center gap-2 mb-2">
            <SectionIcon color="#059669">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round">
                <path d="M18 20V10M12 20V4M6 20v-6" />
              </svg>
            </SectionIcon>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-1)' }}>Busiest Segments</span>
          </div>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
            {topBusiest.length === 0 ? (
              <p className="text-[11px] text-center py-2" style={{ color: 'var(--text-3)' }}>No data</p>
            ) : topBusiest.map(e => (
              <div
                key={e.id}
                className="mb-2.5 cursor-pointer rounded-lg p-2 transition-all"
                style={{
                  background: highlightedEdge === e.id ? 'rgba(5, 150, 105, 0.06)' : 'transparent',
                  border: highlightedEdge === e.id ? '1px solid rgba(5, 150, 105, 0.15)' : '1px solid transparent',
                }}
                onClick={() => onHighlightEdge(e.id === highlightedEdge ? null : e.id)}
              >
                <div className="text-[11px] mb-0.5 truncate" style={{ color: 'var(--text-3)' }}>
                  <span style={{ color: 'var(--text-2)' }}>{e.source}</span>
                  <span className="mx-1" style={{ color: 'var(--text-3)' }}>→</span>
                  <span style={{ color: 'var(--text-2)' }}>{e.target}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tabular-nums" style={{ color: 'var(--text-1)' }}>
                    {e.case_count} trips
                  </span>
                </div>
                <div className="mt-1.5">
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
