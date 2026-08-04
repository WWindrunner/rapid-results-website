import { useEffect, useState } from 'react'

export function useCatalog() {
  const [state, setState] = useState({ catalog: null, loading: true, error: null })
  useEffect(() => {
    const controller = new AbortController()
    const catalogUrl = import.meta.env.VITE_CATALOG_URL || `${import.meta.env.BASE_URL}catalog.json`
    fetch(catalogUrl, { signal: controller.signal, cache: 'no-cache' })
      .then((response) => {
        if (!response.ok) throw new Error(`Catalog request failed (${response.status})`)
        return response.json()
      })
      .then((catalog) => setState({ catalog, loading: false, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ catalog: null, loading: false, error })
      })
    return () => controller.abort()
  }, [])
  return state
}
