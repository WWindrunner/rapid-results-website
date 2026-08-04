import { NavLink, Route, Routes } from 'react-router-dom'
import { MapContainer, Rectangle, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { useEffect, useMemo, useState } from 'react'
import { useCatalog } from './useCatalog'

const date = (value) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—'

function Status({ loading, error }) {
  if (loading) return <div className="status">Loading result catalog…</div>
  if (error) return <div className="status error">Could not load catalog: {error.message}</div>
  return null
}

function Layout({ children }) {
  const links = [['/', 'Home'], ['/results', 'Results'], ['/map', 'Map'], ['/about', 'About']]
  return <>
    <header><NavLink className="brand" to="/"><span>R</span> RAPID</NavLink><nav>{links.map(([to, label]) => <NavLink key={to} end={to === '/'} to={to}>{label}</NavLink>)}</nav></header>
    <main>{children}</main>
    <footer>RAPID Flood Mapping · Open, static result publishing</footer>
  </>
}

function Home({ catalog, loading, error }) {
  const latest = catalog?.scenes?.[0]
  return <>
    <section className="hero"><div><p className="eyebrow">EARTH OBSERVATION · FLOOD INTELLIGENCE</p><h1>Flood extent,<br/><em>made visible.</em></h1><p className="lede">Browse satellite-derived RAPID flood mapping products, inspect their coverage, and download analysis-ready results.</p><div className="actions"><NavLink className="button" to="/results">Explore results →</NavLink><NavLink className="text-link" to="/map">Open coverage map</NavLink></div></div><div className="hero-art"><div className="orbit one"/><div className="orbit two"/><div className="globe">RAPID<small>FLOOD MAPPING</small></div></div></section>
    <Status loading={loading} error={error}/>
    {catalog && <section className="stats"><div><strong>{catalog.scene_count}</strong><span>Published scenes</span></div><div><strong>{latest?.satellite || '—'}</strong><span>Latest satellite</span></div><div><strong>{latest ? date(latest.acquisition_time) : '—'}</strong><span>Latest acquisition</span></div></section>}
  </>
}

function SceneCard({ scene }) {
  return <article className="card"><img src={scene.quicklook_url} alt={`Flood preview for ${scene.scene_id}`} loading="lazy"/><div className="card-body"><div className="tag">{scene.satellite}</div><h2>{scene.scene_id}</h2><dl><div><dt>Acquired</dt><dd>{date(scene.acquisition_time)}</dd></div><div><dt>Location</dt><dd>{scene.location}</dd></div><div><dt>Size</dt><dd>{scene.file_size_mb} MB</dd></div></dl><div className="card-actions"><a href={scene.quicklook_map_url} target="_blank" rel="noreferrer">Preview</a><a className="download" href={scene.result_url}>Download TIFF ↓</a></div></div></article>
}

function Results({ catalog, loading, error }) {
  const [query, setQuery] = useState('')
  const scenes = useMemo(() => (catalog?.scenes || []).filter(s => `${s.scene_id} ${s.satellite} ${s.location}`.toLowerCase().includes(query.toLowerCase())), [catalog, query])
  return <section className="page"><div className="page-head"><div><p className="eyebrow">CATALOG</p><h1>Processing results</h1><p>Verified flood products, newest acquisition first.</p></div><input aria-label="Search scenes" placeholder="Search scene, satellite, location…" value={query} onChange={e => setQuery(e.target.value)}/></div><Status loading={loading} error={error}/><div className="grid">{scenes.map(scene => <SceneCard key={scene.scene_id} scene={scene}/>)}</div>{catalog && !scenes.length && <div className="status">No matching scenes.</div>}</section>
}

function FitBounds({ scenes }) {
  const map = useMap()
  useEffect(() => {
    if (!scenes.length) return
    const bounds = scenes.map(s => [[s.bbox[1], s.bbox[0]], [s.bbox[3], s.bbox[2]]])
    map.fitBounds(bounds.flat(), { padding: [30, 30] })
  }, [map, scenes])
  return null
}

function MapPage({ catalog, loading, error }) {
  const scenes = catalog?.scenes || []
  return <section className="page map-page"><div className="page-head"><div><p className="eyebrow">COVERAGE</p><h1>Scene map</h1><p>Select a footprint to preview or download its result.</p></div></div><Status loading={loading} error={error}/>{catalog && <MapContainer center={[20, 0]} zoom={2} scrollWheelZoom className="map"><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><FitBounds scenes={scenes}/>{scenes.map(scene => <Rectangle key={scene.scene_id} bounds={[[scene.bbox[1], scene.bbox[0]], [scene.bbox[3], scene.bbox[2]]]} pathOptions={{ color: '#ff5e38', weight: 2, fillOpacity: .16 }}><Tooltip sticky><div className="map-popup"><img src={scene.quicklook_url} alt=""/><strong>{scene.scene_id}</strong><span>{scene.location}</span><a href={scene.result_url}>Download TIFF ↓</a></div></Tooltip></Rectangle>)}</MapContainer>}</section>
}

function About() {
  return <section className="page about"><p className="eyebrow">ABOUT THE PROJECT</p><h1>Fast access to actionable flood mapping.</h1><div className="about-grid"><p>RAPID turns satellite observations into geospatial flood products. This catalog makes those outputs discoverable without accounts, a database, or a backend service.</p><p>The website reads one public JSON catalog. Source products remain in object storage and are downloaded directly, keeping the publishing pipeline simple and transparent.</p></div><div className="principles"><span>01<br/><b>Static by design</b></span><span>02<br/><b>Analysis ready</b></span><span>03<br/><b>Open access</b></span></div></section>
}

export default function App() {
  const state = useCatalog()
  return <Layout><Routes><Route path="/" element={<Home {...state}/>}/><Route path="/results" element={<Results {...state}/>}/><Route path="/map" element={<MapPage {...state}/>}/><Route path="/about" element={<About/>}/><Route path="*" element={<Home {...state}/>}/></Routes></Layout>
}
