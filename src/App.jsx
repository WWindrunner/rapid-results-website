import { MapContainer, Rectangle, TileLayer, Tooltip } from 'react-leaflet'
import { useMemo } from 'react'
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

function CoverageMap({ scenes }) {
  return (
    <MapContainer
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
        if (!Array.isArray(scene.bbox) || scene.bbox.length !== 4) return null
        const bounds = [[scene.bbox[1], scene.bbox[0]], [scene.bbox[3], scene.bbox[2]]]
        return (
          <Rectangle
            key={scene.scene_id}
            bounds={bounds}
            pathOptions={{ color: '#2563eb', weight: 2, fillColor: '#3b82f6', fillOpacity: 0.22 }}
          >
            <Tooltip sticky>
              <div className="map-tooltip">
                <strong>{scene.scene_id}</strong>
                {scene.location && <span>{scene.location}</span>}
                <span>Click the image number below to download</span>
              </div>
            </Tooltip>
          </Rectangle>
        )
      })}
    </MapContainer>
  )
}

function SceneRow({ scene }) {
  const acquired = validDate(scene.acquisition_time)
  return (
    <li className="scene-row">
      <a href={scene.result_url} download title={`Download ${scene.scene_id} Morph_final.tif`}>
        {scene.scene_id}
      </a>
      <span>{acquired ? timeFormatter.format(acquired) : '—'}</span>
      <span>{scene.location || '—'}</span>
      <span>{scene.file_size_mb ? `${scene.file_size_mb} MB` : 'TIFF'}</span>
    </li>
  )
}

function DownloadList({ groups, sceneCount }) {
  return (
    <section className="downloads" aria-labelledby="downloads-title">
      <div className="section-heading">
        <div>
          <h1 id="downloads-title">Imagery downloads</h1>
          <p>Results are grouped by acquisition date. Select an image number to download its Morph TIFF.</p>
        </div>
        <span className="count">{sceneCount} {sceneCount === 1 ? 'image' : 'images'}</span>
      </div>

      {groups.length === 0 ? (
        <div className="empty">No imagery is currently available.</div>
      ) : groups.map((month) => (
        <section className="month" key={month.key}>
          <h2>{month.label}</h2>
          {month.days.map((day) => (
            <div className="day" key={day.key}>
              <h3>{day.label}</h3>
              <ul>{day.scenes.map((scene) => <SceneRow key={scene.scene_id} scene={scene} />)}</ul>
            </div>
          ))}
        </section>
      ))}
    </section>
  )
}

export default function App() {
  const { catalog, loading, error } = useCatalog()
  const scenes = catalog?.scenes || []
  const groups = useMemo(() => groupScenes(scenes), [scenes])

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
        {!error && <CoverageMap scenes={scenes} />}
      </section>
      {!loading && !error && <DownloadList groups={groups} sceneCount={scenes.length} />}
    </main>
  )
}
