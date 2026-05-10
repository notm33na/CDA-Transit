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
      <div className="flex items-center justify-center h-screen w-screen" style={{ background: '#0A0A0F' }}>
        <div className="flex flex-col items-center gap-4">
          <div className="spinner" />
          <p className="gradient-text text-sm font-semibold">Loading route data…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen w-screen" style={{ background: '#0A0A0F' }}>
        <div className="glass-card p-8 max-w-md text-center">
          <div className="text-3xl mb-3">⚠️</div>
          <h2 className="text-white font-bold mb-2">Could not load data</h2>
          <p className="text-text-muted text-sm mb-4">{error}</p>
          <p className="text-text-muted text-xs">Place your <code className="text-silver">routes.csv</code> in <code className="text-silver">public/data/routes.csv</code> and refresh.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden" style={{ background: '#0A0A0F' }}>
      <div className="page-bg" />

      <TopNav />

      <div className="flex flex-1 overflow-hidden">
        {/* Left panel */}
        <div
          className="flex flex-col overflow-y-auto flex-shrink-0 p-2"
          style={{ width: 210, borderRight: '1px solid rgba(255,255,255,0.07)' }}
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
            style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
          >
            <button
              onClick={handleResetZoom}
              className="glass-card px-3 py-1.5 text-xs font-medium text-silver hover:text-white transition-colors"
            >
              Reset Zoom
            </button>

            <div className="flex items-center gap-2 flex-1 max-w-xs">
              <span className="text-xs text-text-muted whitespace-nowrap">Bottleneck ≥</span>
              <input
                type="range"
                min={60}
                max={600}
                step={10}
                value={threshold}
                onChange={e => setBottleneckThreshold(Number(e.target.value))}
                className="flex-1 accent-bottleneck"
                style={{ accentColor: '#FF6B35' }}
              />
              <span className="text-xs font-mono tabular-nums text-silver whitespace-nowrap">{threshold}s</span>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-3 ml-auto">
              <LegendItem color="#C0C0C0" label="Normal" />
              <LegendItem color="#FF6B35" label="Bottleneck" />
              <LegendItem color="#44CF6C" label="Fast" />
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
          style={{ width: 380, borderLeft: '1px solid rgba(255,255,255,0.07)', background: 'rgba(5, 5, 10, 0.4)' }}
        >
          {/* Tab Switcher */}
          <div className="flex p-1 m-3 rounded-lg bg-black/40 border border-white/5">
            <button
              onClick={() => setActiveTab('stats')}
              className={`flex-1 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-md transition-all ${
                activeTab === 'stats' 
                  ? 'bg-gradient-to-r from-purple-600/20 to-red-600/20 text-white border border-white/10' 
                  : 'text-text-muted hover:text-silver'
              }`}
            >
              Network Stats
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-md transition-all ${
                activeTab === 'chat' 
                  ? 'bg-gradient-to-r from-purple-600/20 to-red-600/20 text-white border border-white/10' 
                  : 'text-text-muted hover:text-silver'
              }`}
            >
              Trip Planner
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
      <span className="text-xs text-text-muted">{label}</span>
    </div>
  )
}
