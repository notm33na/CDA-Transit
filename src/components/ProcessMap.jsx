import React, { useRef, useEffect, useCallback, useState, useMemo } from 'react'
import * as d3 from 'd3'

const ROUTE_COLORS = ['#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#06B6D4', '#F97316', '#6366F1', '#14B8A6']

function getRouteColor(route, routes) {
  const idx = routes.findIndex(r => r.short_name === route)
  return ROUTE_COLORS[idx % ROUTE_COLORS.length] ?? '#C0C0C0'
}

function formatDur(s) {
  if (s == null) return '—'
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}m ${sec.toString().padStart(2, '0')}s`
}

export default function ProcessMap({
  nodes,
  edges,
  routes,
  selectedRoute,
  bottleneckThreshold,
  highlightedEdge,
  // onEdgeHover / onNodeHover / hoveredNode accepted but unused —
  // hover is handled entirely inside D3 to avoid re-render loops
  onHighlightEdge,
}) {
  const svgRef = useRef(null)
  const containerRef = useRef(null)
  const tooltipRef = useRef(null)
  const zoomRef = useRef(null)
  // Stable ref so the secondary style effect can call styleEdges without
  // being added to the main simulation's dependency array
  const styleEdgesRef = useRef(null)
  // Always-current value of highlightedEdge for use inside D3 closures
  const highlightedEdgeRef = useRef(highlightedEdge)
  const [dims, setDims] = useState({ width: 800, height: 600 })
  const [isSimulating, setIsSimulating] = useState(true)

  // Keep highlightedEdgeRef in sync without triggering any effect
  useEffect(() => { highlightedEdgeRef.current = highlightedEdge }, [highlightedEdge])

  // Memoize filtered data so array identity is stable across renders
  // that aren't caused by data/route changes (e.g. isSimulating flip)
  const filteredEdges = useMemo(
    () => selectedRoute ? edges.filter(e => e.route === selectedRoute) : edges,
    [edges, selectedRoute]
  )
  const filteredNodes = useMemo(() => {
    const used = new Set()
    filteredEdges.forEach(e => { used.add(e.source); used.add(e.target) })
    return nodes.filter(n => used.has(n.id))
  }, [nodes, filteredEdges])

  // Responsive resize
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const obs = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      setDims({ width, height })
    })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const resetZoom = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return
    d3.select(svgRef.current)
      .transition().duration(500)
      .call(zoomRef.current.transform, d3.zoomIdentity)
  }, [])

  useEffect(() => {
    if (containerRef.current) containerRef.current.__resetZoom = resetZoom
  }, [resetZoom])

  // ─── Main simulation effect ───────────────────────────────────────────────
  // Deps: only data shape / layout inputs. No hover state, no highlightedEdge.
  // highlightedEdge styling is handled by the secondary effect below.
  useEffect(() => {
    if (!svgRef.current || !filteredNodes.length) return
    setIsSimulating(true)

    const { width, height } = dims
    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    // ── Defs ────────────────────────────────────────────────────────────────
    const defs = svg.append('defs')

    ;['normal', 'bottleneck', 'fast'].forEach(kind => {
      const color = kind === 'bottleneck' ? '#D97706' : kind === 'fast' ? '#0891B2' : '#94A3B8'
      defs.append('marker')
        .attr('id', `arrow-${kind}`)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 28).attr('refY', 0)
        .attr('markerWidth', 6).attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path').attr('d', 'M0,-5L10,0L0,5').attr('fill', color)
    })

    const glowFilter = defs.append('filter')
      .attr('id', 'node-glow').attr('x', '-50%').attr('y', '-50%')
      .attr('width', '200%').attr('height', '200%')
    glowFilter.append('feGaussianBlur').attr('in', 'SourceGraphic').attr('stdDeviation', '4').attr('result', 'blur')
    glowFilter.append('feMerge').selectAll('feMergeNode')
      .data(['blur', 'SourceGraphic']).join('feMergeNode').attr('in', d => d)

    defs.append('style').text(`
      .pulse-ring { animation: pulseRing 2s ease-in-out infinite; }
      @keyframes pulseRing { 0%,100% { opacity: 0.7; } 50% { opacity: 0.2; } }
    `)

    // ── Canvas group + zoom ─────────────────────────────────────────────────
    const g = svg.append('g').attr('class', 'canvas-group')
    const zoom = d3.zoom()
      .scaleExtent([0.2, 4])
      .on('zoom', e => g.attr('transform', e.transform))
    zoomRef.current = zoom
    svg.call(zoom).on('dblclick.zoom', null)

    // ── Build sim data ──────────────────────────────────────────────────────
    const ccExtent = d3.extent(filteredEdges, e => e.case_count)
    const strokeScale = d3.scaleLinear().domain(ccExtent).range([1.5, 5]).clamp(true)

    const simNodes = filteredNodes.map(n => ({
      ...n,
      x: width / 2 + (Math.random() - 0.5) * 200,
      y: height / 2 + (Math.random() - 0.5) * 200,
    }))
    const simLinks = filteredEdges.map(e => ({ ...e, source: e.source, target: e.target }))

    // ── Simulation ──────────────────────────────────────────────────────────
    const simulation = d3.forceSimulation(simNodes)
      .alphaDecay(0.05)
      .force('link', d3.forceLink(simLinks).id(d => d.id).distance(120).strength(0.5))
      .force('charge', d3.forceManyBody().strength(-350))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide(55))

    // ── Edges ───────────────────────────────────────────────────────────────
    const edgeElements = g.append('g').attr('class', 'edges')
      .selectAll('.edge-group')
      .data(simLinks)
      .join('g').attr('class', 'edge-group').style('cursor', 'pointer')

    const paths = edgeElements.append('path')
      .attr('class', 'edge-path')
      .attr('fill', 'none')
      .attr('stroke-linecap', 'round')

    const chipGroups = edgeElements.append('g').attr('class', 'chip-group')
    chipGroups.append('rect').attr('rx', 5).attr('height', 16)
      .attr('fill', '#FFFFFF')
      .attr('stroke', '#E2E8F0').attr('stroke-width', 1)
    const chipTexts = chipGroups.append('text')
      .attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
      .attr('font-size', 10).attr('font-family', 'Inter, sans-serif')
      .attr('font-weight', 500).attr('fill', '#334155')
    chipGroups.append('circle').attr('r', 4).attr('fill', '#D97706')

    // ── Nodes ───────────────────────────────────────────────────────────────
    const nodeElements = g.append('g').attr('class', 'nodes')
      .selectAll('.node-group')
      .data(simNodes)
      .join('g').attr('class', 'node-group').style('cursor', 'pointer')
      .call(d3.drag()
        .on('start', (e, d) => {
          if (!e.active) simulation.alphaTarget(0.3).restart()
          d.fx = d.x; d.fy = d.y
        })
        .on('drag', (e, d) => { d.fx = e.x; d.fy = e.y })
        .on('end', (e, d) => {
          if (!e.active) simulation.alphaTarget(0)
          // Keep pinned at the dropped position
          d.fx = d.x; d.fy = d.y
        })
      )

    nodeElements.filter(d => d.isShared)
      .append('rect').attr('class', 'pulse-ring').attr('rx', 10)
      .attr('fill', 'none').attr('stroke', 'rgba(5, 150, 105, 0.3)').attr('stroke-width', 1.5)

    const nodeRects = nodeElements.append('rect').attr('rx', 6)
      .attr('fill', '#FFFFFF').attr('stroke-width', 1.5)

    const nodeTexts = nodeElements.append('text')
      .attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
      .attr('font-size', 11).attr('font-family', 'Inter, sans-serif')
      .attr('font-weight', 500).attr('fill', '#0F172A')
      .text(d => d.label)

    // Measure text → size rects
    const textWidths = new Map()
    nodeTexts.each(function(d) { textWidths.set(d.id, this.getBBox().width) })
    const nodeWidth = d => (textWidths.get(d.id) || 60) + 20
    const nodeHeight = 28

    nodeRects
      .attr('width', d => nodeWidth(d)).attr('height', nodeHeight)
      .attr('x', d => -nodeWidth(d) / 2).attr('y', -nodeHeight / 2)
      .attr('stroke', d => {
        const re = filteredEdges.filter(e => e.source === d.id || e.target === d.id)
        return re.length ? getRouteColor(re[0].route, routes) : '#CBD5E1'
      })

    nodeElements.select('.pulse-ring')
      .attr('width', d => nodeWidth(d) + 10).attr('height', nodeHeight + 10)
      .attr('x', d => -(nodeWidth(d) + 10) / 2).attr('y', -(nodeHeight + 10) / 2)

    // ── Tick ────────────────────────────────────────────────────────────────
    function edgePath(d) {
      const sx = d.source.x, sy = d.source.y, tx = d.target.x, ty = d.target.y
      const dx = tx - sx, dy = ty - sy
      const len = Math.sqrt(dx * dx + dy * dy) || 1
      const mx = (sx + tx) / 2, my = (sy + ty) / 2
      const bend = Math.min(30, len * 0.2)
      const cpx = mx + (-dy / len) * bend, cpy = my + (dx / len) * bend
      return `M${sx},${sy} Q${cpx},${cpy} ${tx},${ty}`
    }
    function chipPos(d) {
      const sx = d.source.x, sy = d.source.y, tx = d.target.x, ty = d.target.y
      const dx = tx - sx, dy = ty - sy
      const len = Math.sqrt(dx * dx + dy * dy) || 1
      const mx = (sx + tx) / 2, my = (sy + ty) / 2
      const bend = Math.min(30, len * 0.2)
      const cpx = mx + (-dy / len) * bend, cpy = my + (dx / len) * bend
      return { x: 0.25 * sx + 0.5 * cpx + 0.25 * tx, y: 0.25 * sy + 0.5 * cpy + 0.25 * ty }
    }

    simulation.on('tick', () => {
      paths.attr('d', edgePath)
      chipGroups.each(function(d) {
        const p = chipPos(d)
        d3.select(this).attr('transform', `translate(${p.x},${p.y})`)
      })
      nodeElements.attr('transform', d => `translate(${d.x},${d.y})`)
    })

    // ── Edge style function (no hover arg — hover is pure D3) ────────────────
    function styleEdges(highlighted) {
      paths.each(function(d) {
        const el = d3.select(this)
        const isBottleneck = d.avg_duration > bottleneckThreshold
        const isFast = d.avg_duration < 60
        const isHL = highlighted && d.id === highlighted
        const sw = strokeScale(d.case_count)
        const animDur = Math.max(0.4, Math.min(3, d.avg_duration / 60))
        el.attr('stroke', isHL ? '#059669' : isBottleneck ? '#D97706' : isFast ? '#0891B2' : getRouteColor(d.route, routes))
          .attr('stroke-width', isHL ? sw + 1.5 : sw)
          .attr('stroke-dasharray', '8 4')
          .attr('stroke-dashoffset', 0)
          .attr('opacity', highlighted && !isHL ? 0.25 : 1)
          .attr('marker-end', `url(#arrow-${isBottleneck ? 'bottleneck' : isFast ? 'fast' : 'normal'})`)
          .style('animation', `dashFlow ${animDur}s linear infinite`)
      })

      chipTexts.each(function(d) {
        d3.select(this).text(formatDur(d.avg_duration))
          .attr('fill', d.avg_duration > bottleneckThreshold ? '#D97706' : '#64748B')
      })
      chipTexts.each(function(d) {
        const w = this.getBBox().width + 10
        const pg = this.parentNode
        d3.select(pg).select('rect').attr('width', w).attr('x', -w / 2)
        d3.select(pg).select('circle')
          .attr('cx', d.avg_duration > bottleneckThreshold ? w / 2 + 4 : -9999)
          .attr('cy', 0).attr('fill', '#D97706')
      })
    }

    // Store in ref so secondary effect can call it without rebuilding simulation
    styleEdgesRef.current = styleEdges

    // Initial style pass using current highlightedEdge from ref
    styleEdges(highlightedEdgeRef.current)

    // ── Simulation end: pin nodes, hide loading overlay ─────────────────────
    simulation.on('end', () => {
      simNodes.forEach(n => { n.fx = n.x; n.fy = n.y })
      setIsSimulating(false)
    })

    // ── Hover — pure D3, zero React setState ────────────────────────────────
    const tooltipEl = tooltipRef.current

    function showTooltip(e, html) {
      if (!tooltipEl) return
      tooltipEl.innerHTML = html
      tooltipEl.style.display = 'block'
      tooltipEl.style.left = `${e.clientX + 14}px`
      tooltipEl.style.top = `${e.clientY - 10}px`
    }
    function moveTooltip(e) {
      if (!tooltipEl) return
      tooltipEl.style.left = `${e.clientX + 14}px`
      tooltipEl.style.top = `${e.clientY - 10}px`
    }
    function hideTooltip() {
      if (tooltipEl) tooltipEl.style.display = 'none'
    }

    edgeElements
      .on('mouseenter', function(e, d) {
        const src = d.source.id ?? d.source
        const tgt = d.target.id ?? d.target
        showTooltip(e, `
          <div style="font-weight:600;color:#0F172A;margin-bottom:4px;font-size:12px">${src} → ${tgt}</div>
          <div style="color:#64748B;font-size:11px;margin-bottom:2px">Route: <span style="color:#334155">${d.route}</span></div>
          <div style="color:#64748B;font-size:11px;margin-bottom:2px">Avg: <span style="color:#0F172A;font-weight:600">${formatDur(d.avg_duration)}</span></div>
          <div style="color:#64748B;font-size:11px;margin-bottom:2px">Min: <span style="color:#0891B2;font-weight:500">${formatDur(d.min_duration)}</span></div>
          <div style="color:#64748B;font-size:11px;margin-bottom:2px">Max: <span style="color:#D97706;font-weight:500">${formatDur(d.max_duration)}</span></div>
          <div style="color:#64748B;font-size:11px">Trips: <span style="color:#0F172A;font-weight:600">${d.case_count}</span></div>
        `)
        // Dim all other edges
        paths.attr('opacity', p => p === d ? 1 : 0.15)
      })
      .on('mousemove', moveTooltip)
      .on('mouseleave', function() {
        hideTooltip()
        // Restore opacity according to current highlight state
        styleEdges(highlightedEdgeRef.current)
      })
      .on('click', (e, d) => onHighlightEdge(d.id === highlightedEdgeRef.current ? null : d.id))

    nodeElements
      .on('mouseenter', function(e, d) {
        showTooltip(e, `
          <div style="font-weight:600;color:#0F172A;font-size:12px;margin-bottom:${d.isShared ? 4 : 0}px">${d.label}</div>
          ${d.isShared ? '<div style="color:#059669;font-size:11px">⬡ Transfer point</div>' : ''}
        `)
        d3.select(this).select('rect:not(.pulse-ring)')
          .attr('filter', 'url(#node-glow)').attr('stroke-width', 2.5)
        // Dim edges not connected to this node
        paths.attr('opacity', p =>
          (p.source.id === d.id || p.target.id === d.id) ? 1 : 0.1
        )
      })
      .on('mousemove', moveTooltip)
      .on('mouseleave', function() {
        hideTooltip()
        d3.select(this).select('rect:not(.pulse-ring)')
          .attr('filter', null).attr('stroke-width', 1.5)
        styleEdges(highlightedEdgeRef.current)
      })

    // ── dashFlow keyframe ────────────────────────────────────────────────────
    const styleEl = document.createElement('style')
    styleEl.textContent = `@keyframes dashFlow { to { stroke-dashoffset: -20; } }`
    document.head.appendChild(styleEl)

    return () => {
      simulation.stop()
      styleEl.remove()
    }
  // highlightedEdge intentionally omitted — secondary effect handles it
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredNodes, filteredEdges, routes, dims, bottleneckThreshold])

  // ─── Secondary effect: restyle edges on highlight change only ────────────
  // Does NOT rebuild the simulation — just calls the stored style function.
  useEffect(() => {
    if (styleEdgesRef.current) styleEdgesRef.current(highlightedEdge)
  }, [highlightedEdge])

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <svg
        ref={svgRef}
        width={dims.width}
        height={dims.height}
        style={{ display: 'block', background: 'transparent' }}
      />

      {/* D3-managed tooltip — shown/hidden/positioned entirely by D3 event handlers */}
      <div
        ref={tooltipRef}
        className="transit-tooltip"
        style={{ display: 'none', position: 'fixed', pointerEvents: 'none', zIndex: 1000 }}
      />

      {/* Simulation loading overlay — only one setState allowed: isSimulating */}
      {isSimulating && filteredNodes.length > 0 && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.65)', backdropFilter: 'blur(4px)', zIndex: 10 }}
        >
          <div className="spinner" />
        </div>
      )}

      {filteredNodes.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-text-muted text-sm">
          No data for this route
        </div>
      )}
    </div>
  )
}

export function useResetZoom(containerRef) {
  return () => {
    if (containerRef.current?.__resetZoom) containerRef.current.__resetZoom()
  }
}
