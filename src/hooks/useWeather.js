import { useCallback, useEffect, useRef, useState } from 'react'
import { buildFallback, fetchWeather } from '../lib/weather'

const REFRESH_MS = 10 * 60 * 1000

export function useWeather() {
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading') // loading | live | demo | stale
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [nextRefresh, setNextRefresh] = useState(REFRESH_MS / 1000)
  const abortRef = useRef(null)
  const hasDataRef = useRef(false)
  const nextRef = useRef(Date.now() + REFRESH_MS)

  const load = useCallback(async (silent = false) => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    if (!silent) setRefreshing(true)
    try {
      const result = await fetchWeather(ctrl.signal)
      setData(result)
      hasDataRef.current = true
      setStatus('live')
      setError(null)
      setLastUpdated(Date.now())
      nextRef.current = Date.now() + REFRESH_MS
      setNextRefresh(REFRESH_MS / 1000)
    } catch (err) {
      if (err.name === 'AbortError') return
      const fallback = buildFallback()
      if (!hasDataRef.current) {
        setData(fallback)
        hasDataRef.current = true
        setStatus('demo')
      } else {
        setStatus('stale')
      }
      setError(err.message || 'Telemetry link interrupted')
      nextRef.current = Date.now() + 90 * 1000
      setNextRefresh(90)
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load(false)
    const interval = setInterval(() => load(true), REFRESH_MS)
    const ticker = setInterval(() => {
      setNextRefresh(Math.max(0, Math.round((nextRef.current - Date.now()) / 1000)))
    }, 1000)
    return () => {
      clearInterval(interval)
      clearInterval(ticker)
      abortRef.current?.abort()
    }
  }, [load])

  return {
    data, status, error, refreshing, lastUpdated, nextRefresh,
    refresh: () => load(false),
  }
}
