'use client'

import { useCallback, useState } from 'react'

interface ApiState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

export function useApi<T>(initial: T | null = null) {
  const [state, setState] = useState<ApiState<T>>({ data: initial, loading: false, error: null })

  const run = useCallback(async (
    url: string,
    options?: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; signal?: AbortSignal }
  ) => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const res = await fetch(url, {
        method: options?.method || 'GET',
        headers: options?.body ? { 'Content-Type': 'application/json' } : undefined,
        body: options?.body ? JSON.stringify(options.body) : undefined,
        signal: options?.signal,
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        const errMsg = (json as { error?: string }).error || `Request failed (${res.status})`
        setState({ data: null, loading: false, error: errMsg })
        throw new Error(errMsg)
      }
      setState({ data: json as T, loading: false, error: null })
      return json as T
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Request failed'
      setState((s) => ({ ...s, loading: false, error: s.error || msg }))
      throw e
    }
  }, [])

  return { ...state, run }
}
