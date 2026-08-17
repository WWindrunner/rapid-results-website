import { MapContainer, Rectangle, TileLayer, Tooltip } from 'react-leaflet'
import { useMemo, useRef } from 'react'
import { useCatalog } from './useCatalog'

const monthFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

const dayFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
  timeZoneName: 'short',
})

function validDate(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function groupScenes(scenes) {
  const months = []
  const monthLookup = new Map()

  scenes.forEach((scene) => {
    const acquired = validDate(scene.acquisition_time)
    const dayKey = acquired ? acquired.toISOString().slice(0, 10) : 'unknown'
    const monthKey = acquired ? dayKey.slice(0, 7) : 'unknown'

    if (!monthLookup.has(monthKey)) {
      const month = {
        key: monthKey,
        label: acquired ? monthFormatter.format(acquired) : 'Date unavailable',
        days: [],
        dayLookup: new Map(),
      }
      monthLookup.set(monthKey, month)
      months.push(month)
    }

    const month = monthLookup.get(monthKey)
    if (!month.dayLookup.has(dayKey)) {
      const day = {
        key: dayKey,
        label: acquired ? dayFormatter.format(acquired) : 'Date unavailable',
        scenes: [],
      }
      month.dayLookup.set(dayKey, day)
      month.days.push(day)
    }
    month.dayLookup.get(dayKey).scenes.push(scene)
  })

  return months
}

function Status({ loading, error }) {
  if (loading) return <div className="status">Loading imagery…</div>
  if (error) return <div className="status error">Could not load the imagery catalog: {error.message}</div>
  return null
}

function sceneBounds(scene) {
  if (!Array.isArray(scene.bbox) || scene.bbox.length !== 4) return null
  return [[scene.bbox[1], scene.bbox[0]], [scene.bbox[3], scene.bbox[2]]]
}

function CoverageMap({ scenes, mapRef }) {
  const downloadScene = (scene) => {
    const link = document.createElement('a')
    link.href = scene.result_url
    link.download = `${scene.scene_id}_Morph_final.tif`
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  return (
    <MapContainer
      ref={mapRef}
      center={[18, 0]}
      zoom={2}
      minZoom={2}
      worldCopyJump
      scrollWheelZoom
      className="map"
    >
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {scenes.map((scene) => {
        const bounds = sceneBounds(scene)
        if (!bounds) return null
        return (
          <Rectangle
            key={scene.scene_id}
            bounds={bounds}
            pathOptions={{ className: 'downloadable-scene', color: '#2563eb', weight: 2, fillColor: '#3b82f6', fillOpacity: 0.22 }}
            eventHandlers={{ click: () => downloadScene(scene) }}
          >
            <Tooltip sticky>
              <div className="map-tooltip">
                <strong>{scene.scene_id}</strong>
                {scene.location && <span>{scene.location}</span>}
                <span>Click this image extent to download the TIFF</span>
              </div>
            </Tooltip>
          </Rectangle>
        )
      })}
    </MapContainer>
  )
}

function SceneRow({ scene, onLocate }) {
  const acquired = validDate(scene.acquisition_time)
  const canLocate = Boolean(sceneBounds(scene))
  return (
    <li className="scene-row">
      <button
        type="button"
        className="scene-locate"
        onClick={() => onLocate(scene)}
        disabled={!canLocate}
        title={canLocate ? `Zoom to ${scene.scene_id} on the map` : 'Map extent unavailable'}
      >
        {scene.scene_id}
      </button>
      <span>{acquired ? timeFormatter.format(acquired) : '—'}</span>
      <span>{scene.location || '—'}</span>
      <a className="download-link" href={scene.result_url} download title={`Download ${scene.scene_id} Morph_final.tif`}>
        {scene.file_size_mb ? `Download (${scene.file_size_mb} MB)` : 'Download TIFF'}
      </a>
    </li>
  )
}

function DownloadList({ groups, sceneCount, onLocate }) {
  return (
    <section className="downloads" aria-labelledby="downloads-title">
      <div className="section-heading">
        <div>
          <h1 id="downloads-title">Imagery downloads</h1>
          <p>Select an image ID to locate it on the map, or use its Download link to get the TIFF.</p>
        </div>
        <span className="count">{sceneCount} {sceneCount === 1 ? 'image' : 'images'}</span>
      </div>

      {groups.length === 0 ? (
        <div className="empty">No imagery is currently available.</div>
      ) : groups.map((month) => (
        <details className="month" key={month.key} open>
          <summary><h2>{month.label}</h2><span>{month.days.reduce((total, day) => total + day.scenes.length, 0)} images</span></summary>
          {month.days.map((day) => (
            <details className="day" key={day.key} open>
              <summary><h3>{day.label}</h3><span>{day.scenes.length}</span></summary>
              <ul>{day.scenes.map((scene) => <SceneRow key={scene.scene_id} scene={scene} onLocate={onLocate} />)}</ul>
            </details>
          ))}
        </details>
      ))}
    </section>
  )
}

export default function App() {
  const { catalog, loading, error } = useCatalog()
  const mapRef = useRef(null)
  const scenes = catalog?.scenes || []
  const groups = useMemo(() => groupScenes(scenes), [scenes])
  const locateScene = (scene) => {
    const bounds = sceneBounds(scene)
    if (!bounds || !mapRef.current) return
    mapRef.current.fitBounds(bounds, { padding: [48, 48], maxZoom: 11 })
    mapRef.current.getContainer().scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
    <main>
      <section className="map-section" aria-labelledby="map-title">
        <div className="map-heading">
          <div>
            <h1 id="map-title">RAPID imagery</h1>
            <p>Global coverage and approximate image extents</p>
          </div>
          <span>{scenes.length} locations</span>
        </div>
        <Status loading={loading} error={error} />
        {!error && <CoverageMap scenes={scenes} mapRef={mapRef} />}
      </section>
      {!loading && !error && <DownloadList groups={groups} sceneCount={scenes.length} onLocate={locateScene} />}
    </main>
  )
}
