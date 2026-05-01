import { useState, useEffect, useMemo } from 'react'
import Papa from 'papaparse'

function parseTimeToSeconds(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null
  const parts = timeStr.trim().split(':')
  if (parts.length !== 3) return null
  const h = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10)
  const s = parseInt(parts[2], 10)
  if (isNaN(h) || isNaN(m) || isNaN(s)) return null
  return h * 3600 + m * 60 + s
}

function formatDuration(seconds) {
  if (seconds == null || isNaN(seconds)) return '—'
  const m = Math.floor(Math.abs(seconds) / 60)
  const s = Math.abs(seconds) % 60
  return `${m}m ${s.toString().padStart(2, '0')}s`
}

export function useRouteData() {
  const [rawRows, setRawRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    fetch('./data/routes.csv')
      .then(res => {
        if (!res.ok) throw new Error(`Failed to load routes.csv (${res.status})`)
        return res.text()
      })
      .then(text => {
        const result = Papa.parse(text, {
          header: true,
          skipEmptyLines: true,
          transformHeader: h => h.trim(),
          transform: v => v.trim(),
        })
        setRawRows(result.data)
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  // All unique routes
  const routes = useMemo(() => {
    if (!rawRows.length) return []
    const seen = new Map()
    rawRows.forEach(row => {
      const key = row.short_name
      if (!seen.has(key)) {
        seen.set(key, {
          short_name: row.short_name,
          long_name: row.long_name,
          direction: row.direction,
          route_id: row.route_id,
          total_trips: parseInt(row.total_trips) || 0,
          average_headway_min: parseFloat(row.average_headway_min) || 0,
        })
      }
    })
    return Array.from(seen.values()).sort((a, b) => a.short_name.localeCompare(b.short_name))
  }, [rawRows])

  // Build edges and nodes for a given route filter
  const processedData = useMemo(() => {
    if (!rawRows.length) return { nodes: [], edges: [], tripStats: {} }

    // Group rows by trip_id
    const byTrip = new Map()
    rawRows.forEach(row => {
      const tid = row.trip_id
      if (!byTrip.has(tid)) byTrip.set(tid, [])
      byTrip.get(tid).push(row)
    })

    // Sort each trip by stop_sequence and build raw edges
    const rawEdges = [] // {source, target, route, duration_seconds, trip_id}
    const tripDurations = new Map() // trip_id -> total_seconds

    byTrip.forEach((rows, tripId) => {
      const sorted = [...rows].sort((a, b) => parseInt(a.stop_sequence) - parseInt(b.stop_sequence))

      // Compute trip total duration (T_total = t_last departure - t_first arrival)
      const firstArr = parseTimeToSeconds(sorted[0]?.arrival_time)
      const lastDep = parseTimeToSeconds(sorted[sorted.length - 1]?.departure_time)
      if (firstArr != null && lastDep != null && lastDep > firstArr) {
        tripDurations.set(tripId, {
          duration: lastDep - firstArr,
          route: sorted[0]?.short_name
        })
      }

      for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i]
        const b = sorted[i + 1]
        if (!a.stop_name || !b.stop_name) continue
        const depA = parseTimeToSeconds(a.departure_time)
        const arrB = parseTimeToSeconds(b.arrival_time)
        if (depA == null || arrB == null) continue
        const dur = arrB - depA
        if (dur < 0) continue
        rawEdges.push({
          source: a.stop_name,
          target: b.stop_name,
          route: a.short_name,
          duration_seconds: dur,
          trip_id: tripId,
        })
      }
    })

    // Aggregate edges by (source, target, route)
    const edgeMap = new Map()
    rawEdges.forEach(e => {
      const key = `${e.source}|||${e.target}|||${e.route}`
      if (!edgeMap.has(key)) {
        edgeMap.set(key, {
          source: e.source,
          target: e.target,
          route: e.route,
          durations: [],
          trip_ids: new Set(),
        })
      }
      const agg = edgeMap.get(key)
      agg.durations.push(e.duration_seconds)
      agg.trip_ids.add(e.trip_id)
    })

    const aggregatedEdges = []
    edgeMap.forEach((agg, key) => {
      const durations = agg.durations
      const avg = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      const min = Math.min(...durations)
      const max = Math.max(...durations)
      aggregatedEdges.push({
        id: key,
        source: agg.source,
        target: agg.target,
        route: agg.route,
        avg_duration: avg,
        min_duration: min,
        max_duration: max,
        case_count: agg.trip_ids.size,
      })
    })

    // Compute bottleneck threshold globally (mean + 1 stdev)
    const allAvg = aggregatedEdges.map(e => e.avg_duration)
    const mean = allAvg.reduce((a, b) => a + b, 0) / (allAvg.length || 1)
    const stdev = Math.sqrt(allAvg.map(x => (x - mean) ** 2).reduce((a, b) => a + b, 0) / (allAvg.length || 1))
    const defaultBottleneckThreshold = Math.round(mean + stdev)

    // All unique stop names as nodes
    const stopSet = new Set()
    aggregatedEdges.forEach(e => {
      stopSet.add(e.source)
      stopSet.add(e.target)
    })

    // Count how many routes each stop appears in
    const stopRoutes = new Map()
    aggregatedEdges.forEach(e => {
      if (!stopRoutes.has(e.source)) stopRoutes.set(e.source, new Set())
      if (!stopRoutes.has(e.target)) stopRoutes.set(e.target, new Set())
      stopRoutes.get(e.source).add(e.route)
      stopRoutes.get(e.target).add(e.route)
    })

    const nodes = Array.from(stopSet).map(name => ({
      id: name,
      label: name,
      isShared: (stopRoutes.get(name)?.size || 0) > 1,
    }))

    return {
      nodes,
      edges: aggregatedEdges,
      tripDurations: Array.from(tripDurations.entries()).map(([id, d]) => ({ trip_id: id, ...d })),
      defaultBottleneckThreshold,
      formatDuration,
    }
  }, [rawRows])

  return { loading, error, routes, ...processedData }
}
