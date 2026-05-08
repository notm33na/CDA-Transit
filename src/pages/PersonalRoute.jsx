import React, { useEffect } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({ iconUrl: markerIcon, shadowUrl: markerShadow })

const locations = {
  home: {
    label: 'Home (E-10)',
    popup: 'Home (E-10)',
    position: [33.6780, 73.0520],
    color: '#FF4F8B',
  },
  ibnESina: {
    label: 'Ibn-e-Sina Metro Station',
    popup: 'Ibn-e-Sina Metro Station - board Orange Line toward Airport',
    position: [33.6846, 73.0465],
    color: '#F97316',
  },
  policeLine: {
    label: 'Police Line Station',
    popup: 'Police Line Station - closest drop-off for FAST H-11/4',
    position: [33.6608, 73.0147],
    color: '#3B82F6',
  },
  fast: {
    label: 'FAST University',
    popup: 'FAST University, H-11/4',
    position: [33.6559, 73.0131],
    color: '#44CF6C',
  },
}

const accessPath = [locations.home.position, locations.ibnESina.position]

const orangeLinePath = [
  locations.ibnESina.position,
  [33.6824, 73.0411],
  [33.6784, 73.0341],
  [33.6727, 73.0269],
  [33.6662, 73.0200],
  locations.policeLine.position,
]

const finalApproachPath = [locations.policeLine.position, locations.fast.position]

const timelineStops = [
  { label: 'Home (E-10)', type: 'walk' },
  { label: '5-8 min bike/cab', type: 'connector' },
  { label: 'Ibn-e-Sina Metro Station', type: 'orange' },
  { label: 'Orange Line toward Airport', type: 'orange' },
  { label: 'Srinagar Highway', type: 'bus' },
  { label: 'Police Line Station', type: 'bus' },
  { label: 'short approach', type: 'connector' },
  { label: 'FAST University', type: 'bus' },
]

function FitBounds() {
  const map = useMap()

  useEffect(() => {
    const bounds = L.latLngBounds([
      locations.home.position,
      locations.ibnESina.position,
      locations.policeLine.position,
      locations.fast.position,
      ...orangeLinePath,
    ])
    map.fitBounds(bounds, { padding: [44, 44], maxZoom: 13 })
  }, [map])

  return null
}

function RouteMarker({ location }) {
  const icon = L.divIcon({
    className: 'personal-route-marker',
    html: `<span style="background:${location.color}"></span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  })

  return (
    <Marker position={location.position} icon={icon}>
      <Popup>{location.popup}</Popup>
    </Marker>
  )
}

export default function PersonalRoute() {
  return (
    <div className="personal-route-page">
      <div className="page-bg" />

      <header className="personal-route-header">
        <a className="personal-route-back" href="/" aria-label="Back to CDA Transit">
          CDA Transit
        </a>
        <h1 className="gradient-text">Personal Route Map - Zarmeena Fatima</h1>
      </header>

      <main className="personal-route-shell">
        <section className="personal-route-map-wrap" aria-label="Personal route map">
          <MapContainer
            center={[33.67, 73.032]}
            zoom={13}
            scrollWheelZoom
            className="personal-route-map"
          >
            <TileLayer
              attribution="© OpenStreetMap contributors © CARTO"
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
            <FitBounds />
            <Polyline
              positions={accessPath}
              pathOptions={{ color: '#C0C0C0', weight: 4, dashArray: '8, 8', opacity: 0.9 }}
            />
            <Polyline
              positions={orangeLinePath}
              pathOptions={{ color: '#F97316', weight: 5, opacity: 0.95 }}
            />
            <Polyline
              positions={finalApproachPath}
              pathOptions={{ color: '#C0C0C0', weight: 4, dashArray: '8, 8', opacity: 0.9 }}
            />
            <RouteMarker location={locations.fast} />
            <RouteMarker location={locations.policeLine} />
            <RouteMarker location={locations.ibnESina} />
            <RouteMarker location={locations.home} />
          </MapContainer>
        </section>

        <section className="personal-route-details">
          <article className="personal-route-card">
            <div className="personal-route-card-accent" />
            <div className="personal-route-grid">
              <InfoRow icon="👤" label="Zarmeena Fatima" />
              <InfoRow icon="📍" label="Home Area: E-10, Islamabad" />
              <InfoRow icon="🚏" label="Starting Point: Ibn-e-Sina Metro Station" />
              <InfoRow icon="🚌" label="Route: Orange Line Metro toward Airport" />
              <InfoRow icon="⏱" label="Access Time: 5-8 min bike/cab to station" />
              <InfoRow icon="📍" label="Drop-off: Police Line Station for FAST H-11/4" />
            </div>
          </article>

          <div className="personal-route-timeline" aria-label="Route stop timeline">
            {timelineStops.map((stop, index) => (
              <React.Fragment key={`${stop.label}-${index}`}>
                <span className={`route-chip route-chip-${stop.type}`}>{stop.label}</span>
                {index < timelineStops.length - 1 && <span className="route-arrow">→</span>}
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
