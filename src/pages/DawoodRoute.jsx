import React, { useEffect } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({ iconUrl: markerIcon, shadowUrl: markerShadow })

const stops = {
  home: {
    popup: 'Home — Zahra Heights, H-13, Islamabad',
    position: [33.644573, 72.977400],
    color: '#FF4F8B',
  },
  nustMetro: {
    popup: 'Nust Metro Bus Station — board FR-01',
    position: [33.649436, 72.982241],
    color: '#833AB4',
  },
  policeFdn: {
    popup: 'Police Foundation Metro Stop — alight here',
    position: [33.6634, 73.0082],
    color: '#F97316',
  },
  fast: {
    popup: 'FAST NUCES — H-11/4, back entrance',
    position: [33.657279, 73.015816],
    color: '#44CF6C',
  },
}

// Walk: Zahra Heights → NUST Metro Bus Station (user-provided road coordinates)
const walkToMetro = [
  [33.644573, 72.977400],
  [33.645608, 72.979598],
  [33.645995, 72.979701],
  [33.647585, 72.978520],
  [33.648514, 72.979121],
  [33.648835, 72.979926],
  [33.649443, 72.982222],
  [33.649436, 72.982241],   // NUST Metro Bus Station
]

// FR-01 Bus: NUST Metro → Police Foundation (solid, no dash)
const busPath = [
  [33.649436, 72.982241],   // NUST Metro Bus Station
  [33.6634,   73.0082],     // Police Foundation Metro Stop
]

// Walk: Police Foundation → FAST back entrance (user-provided road coordinates)
const walkToFast = [
  [33.6634,   73.0082],
  [33.662295, 73.007109],
  [33.661135, 73.007235],
  [33.660882, 73.006718],
  [33.655038, 73.011159],
  [33.657279, 73.015816],   // FAST NUCES back entrance
]

const timeline = [
  { label: 'Zahra Heights, H-13', type: 'walk' },
  { label: '~20 min walk', type: 'connector' },
  { label: 'Nust Metro Bus Station', type: 'bus' },
  { label: 'FR-01 — 1 stop (~2 min)', type: 'bus' },
  { label: 'Police Foundation Stop', type: 'orange' },
  { label: '~15 min walk', type: 'connector' },
  { label: 'FAST NUCES — back entrance', type: 'fast' },
]

function FitBounds() {
  const map = useMap()
  useEffect(() => {
    const pts = [...walkToMetro, ...busPath, ...walkToFast]
    map.fitBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 14 })
  }, [map])
  return null
}

function Stop({ stop }) {
  const icon = L.divIcon({
    className: 'personal-route-marker',
    html: `<span style="background:${stop.color}"></span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  })
  return (
    <Marker position={stop.position} icon={icon}>
      <Popup>{stop.popup}</Popup>
    </Marker>
  )
}

export default function DawoodRoute() {
  return (
    <div className="personal-route-page">
      <div className="page-bg" />
      <header className="personal-route-header">
        <a className="personal-route-back" href="/">CDA Transit</a>
        <h1 className="gradient-text">Personal Route Map — Dawood Qamar</h1>
      </header>

      <main className="personal-route-shell">
        <section className="personal-route-map-wrap" aria-label="Personal route map">
          <MapContainer center={[33.651, 72.998]} zoom={13} scrollWheelZoom className="personal-route-map">
            <TileLayer
              attribution="© OpenStreetMap contributors © CARTO"
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
            <FitBounds />
            <Polyline positions={walkToMetro} pathOptions={{ color: '#C0C0C0', weight: 4, dashArray: '8 8', opacity: 0.9 }} />
            <Polyline positions={busPath}     pathOptions={{ color: '#833AB4', weight: 5, opacity: 0.95 }} />
            <Polyline positions={walkToFast}  pathOptions={{ color: '#C0C0C0', weight: 4, dashArray: '8 8', opacity: 0.9 }} />
            <Stop stop={stops.home} />
            <Stop stop={stops.nustMetro} />
            <Stop stop={stops.policeFdn} />
            <Stop stop={stops.fast} />
          </MapContainer>
        </section>

        <div className="personal-route-legend">
          <LegendLine color="#C0C0C0" dash label="Walking" />
          <LegendLine color="#833AB4" label="FR-01 Bus (metro)" />
          <LegendDot color="#FF4F8B" label="Home — Zahra Heights H-13" />
          <LegendDot color="#833AB4" label="Board FR-01" />
          <LegendDot color="#F97316" label="Alight — Police Foundation" />
          <LegendDot color="#44CF6C" label="FAST NUCES — back entrance" />
        </div>

        <section className="personal-route-details">
          <article className="personal-route-card">
            <div className="personal-route-card-accent" />
            <div className="personal-route-grid">
              <InfoRow icon="👤" label="Dawood Qamar" />
              <InfoRow icon="🏠" label="Home: Zahra Heights, H-13, Islamabad" />
              <InfoRow icon="🚏" label="Nearest Stop: Nust Metro Bus Station (FR-01)" />
              <InfoRow icon="🚶" label="Walk: Zahra Heights → Nust Metro Bus Station (~20 min)" />
              <InfoRow icon="🚌" label="FR-01: Nust Metro → Police Foundation (1 stop, ~2 min)" />
              <InfoRow icon="🛑" label="Alight: Police Foundation Metro Stop" />
              <InfoRow icon="🚶" label="Walk: Police Foundation → FAST back entrance (~15 min)" />
              <InfoRow icon="⏱" label="Total: ~20 + 2 + 15 ≈ 37 min" />
            </div>
          </article>

          <div className="personal-route-timeline" aria-label="Route stop timeline">
            {timeline.map((s, i) => (
              <React.Fragment key={i}>
                <span className={`route-chip route-chip-${s.type}`}>{s.label}</span>
                {i < timeline.length - 1 && <span className="route-arrow">→</span>}
              </React.Fragment>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

function InfoRow({ icon, label }) {
  return (
    <div className="personal-route-info-row">
      <span aria-hidden="true">{icon}</span>
      <span>{label}</span>
    </div>
  )
}

function LegendLine({ color, dash, label }) {
  return (
    <div className="personal-route-legend-item">
      <svg width="32" height="10">
        <line x1="0" y1="5" x2="32" y2="5" stroke={color} strokeWidth="3"
          strokeDasharray={dash ? '7 5' : undefined} />
      </svg>
      <span>{label}</span>
    </div>
  )
}

function LegendDot({ color, label }) {
  return (
    <div className="personal-route-legend-item">
      <span style={{
        display: 'inline-block', width: 12, height: 12, borderRadius: '50%',
        background: color, border: '2px solid rgba(255,255,255,0.4)', flexShrink: 0,
      }} />
      <span>{label}</span>
    </div>
  )
}
