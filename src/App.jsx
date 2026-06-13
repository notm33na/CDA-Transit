import React, { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import TopNav from './components/TopNav'
import RouteCard from './components/RouteCard'
import ProcessMap from './components/ProcessMap'
import StatsPanel from './components/StatsPanel'
import Tooltip from './components/Tooltip'
import ChatPanel from './components/ChatPanel'
import { useRouteData } from './hooks/useRouteData'
import PersonalRoute from './pages/PersonalRoute'
import DawoodRoute from './pages/DawoodRoute'

export default function App() {
  if (window.location.pathname === '/personal-route') {
    return <PersonalRoute />
  }
  if (window.location.pathname === '/my-route') {
    return <DawoodRoute />
  }

  return <TransitDashboard />
}

function TransitDashboard() {
  const { loading, error, routes, nodes, edges, tripDurations, defaultBottleneckThreshold, formatDuration } = useRouteData()

  const [selectedRoute, setSelectedRoute] = useState(null)
  const [bottleneckThreshold, setBottleneckThreshold] = useState(null)
  const [highlightedEdge, setHighlightedEdge] = useState(null)
  const [hoveredNode, setHoveredNode] = useState(null)
  const [tooltip, setTooltip] = useState(null)
  const mapContainerRef = useRef(null)

  const threshold = bottleneckThreshold ?? defaultBottleneckThreshold ?? 180

  const handleSelectRoute = useCallback(route => {
    setSelectedRoute(route)
    setHighlightedEdge(null)
  }, [])

  const handleResetZoom = useCallback(() => {
    if (mapContainerRef.current?.__resetZoom) mapContainerRef.current.__resetZoom()
  }, [])

  const handleEdgeHover = useCallback((val) => {
    setTooltip(val)
  }, [])

  const [activeTab, setActiveTab] = useState('stats')

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen w-screen" style={{ background: 'var(--bg)' }}>
        <div className="flex flex-col items-center gap-4">
          <div className="spinner" />
          <p className="text-sm font-semibold" style={{ color: 'var(--brand)' }}>Loading transit data…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen w-screen" style={{ background: 'var(--bg)' }}>
        <div className="glass-card p-8 max-w-md text-center">
          <div className="text-3xl mb-3">⚠️</div>
          <h2 className="font-display font-bold mb-2" style={{ color: 'var(--text-1)' }}>Could not load data</h2>
          <p className="text-sm mb-4" style={{ color: 'var(--text-3)' }}>{error}</p>
          <p className="text-xs" style={{ color: 'var(--text-3)' }}>Place your <code style={{ color: 'var(--brand)' }}>routes.csv</code> in <code style={{ color: 'var(--brand)' }}>public/data/routes.csv</code> and refresh.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden" style={{ background: 'var(--bg)' }}>
      <div className="page-bg" />

      <TopNav />

      <div className="flex flex-1 overflow-hidden">
        {/* Left panel */}
        <div
          className="flex flex-col overflow-y-auto flex-shrink-0 p-2"
          style={{ width: 220, borderRight: '1px solid var(--border)' }}
        >
          <AnimatePresence>
            {routes.map((route, i) => (
              <motion.div
                key={route.short_name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <RouteCard
                  route={route}
                  isActive={selectedRoute === route.short_name}
                  onClick={() => handleSelectRoute(route.short_name === selectedRoute ? null : route.short_name)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Center panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Controls bar */}
          <div
            className="flex items-center gap-4 px-4 py-2 flex-shrink-0"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <button
              onClick={handleResetZoom}
              className="glass-card px-3 py-1.5 text-xs font-medium transition-colors"
              style={{ color: 'var(--text-2)' }}
            >
              Reset Zoom
            </button>

            <div className="flex items-center gap-2 flex-1 max-w-xs">
              <span className="text-xs whitespace-nowrap" style={{ color: 'var(--text-3)' }}>Bottleneck ≥</span>
              <input
                type="range"
                min={60}
                max={600}
                step={10}
                value={threshold}
                onChange={e => setBottleneckThreshold(Number(e.target.value))}
                className="flex-1"
                style={{ accentColor: 'var(--amber)' }}
              />
              <span className="text-xs font-mono tabular-nums whitespace-nowrap" style={{ color: 'var(--text-2)' }}>{threshold}s</span>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-3 ml-auto">
              <LegendItem color="var(--text-3)" label="Normal" />
              <LegendItem color="var(--amber)" label="Bottleneck" />
              <LegendItem color="var(--cyan)" label="Fast" />
            </div>
          </div>

          {/* Map */}
          <div ref={mapContainerRef} className="flex-1 overflow-hidden">
            <ProcessMap
              nodes={nodes}
              edges={edges}
              routes={routes}
              selectedRoute={selectedRoute}
              bottleneckThreshold={threshold}
              highlightedEdge={highlightedEdge}
              hoveredNode={hoveredNode}
              onEdgeHover={handleEdgeHover}
              onNodeHover={setHoveredNode}
              onHighlightEdge={setHighlightedEdge}
            />
          </div>
        </div>

        {/* Right panel */}
        <div
          className="flex flex-col flex-shrink-0 overflow-hidden"
          style={{ width: 380, borderLeft: '1px solid var(--border)', background: 'var(--surface-raised)' }}
        >
          {/* Tab Switcher */}
          <div className="flex p-1 m-3 rounded-lg" style={{ background: 'var(--border)' }}>
            <button
              onClick={() => setActiveTab('stats')}
              className="flex-1 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-md transition-all"
              style={
                activeTab === 'stats'
                  ? { background: 'var(--surface)', color: 'var(--brand)', border: '1px solid var(--border-hover)', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }
                  : { color: 'var(--text-3)', border: '1px solid transparent' }
              }
            >
              Network Stats
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className="flex-1 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-md transition-all"
              style={
                activeTab === 'chat'
                  ? { background: 'var(--surface)', color: 'var(--brand)', border: '1px solid var(--border-hover)', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }
                  : { color: 'var(--text-3)', border: '1px solid transparent' }
              }
            >
              SafarAI Planner
            </button>
          </div>

          <div className="flex-1 overflow-hidden">
            {activeTab === 'stats' ? (
              <StatsPanel
                edges={edges}
                tripDurations={tripDurations || []}
                selectedRoute={selectedRoute}
                highlightedEdge={highlightedEdge}
                onHighlightEdge={setHighlightedEdge}
              />
            ) : (
              <ChatPanel onRouteHighlight={(routeId) => handleSelectRoute(routeId)} isSidebar={true} />
            )}
          </div>
        </div>
      </div>

      <Tooltip tooltip={tooltip} />
    </div>

  )
}

function LegendItem({ color, label }) {
  return (
    <div className="flex items-center gap-1.5">
      <svg width="24" height="8">
        <line x1="0" y1="4" x2="24" y2="4" stroke={color} strokeWidth="2" strokeDasharray="4 2" />
        <polygon points="18,0 24,4 18,8" fill={color} />
      </svg>
      <span className="text-xs" style={{ color: 'var(--text-3)' }}>{label}</span>
    </div>
  )
}
