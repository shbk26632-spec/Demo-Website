import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api.js'

export default function useDemoWorkflow(enabled = true, onUnauthorized) {
  const [workflow, setWorkflow] = useState(null)
  const [error, setError] = useState('')

  const refreshWorkflow = useCallback(async () => {
    if (!enabled) return null
    try {
      const current = await api('/api/demo/admin/workflow')
      setWorkflow(current)
      setError('')
      return current
    } catch (issue) {
      setError(issue.message)
      if (issue.status === 401) onUnauthorized?.()
      throw issue
    }
  }, [enabled, onUnauthorized])

  useEffect(() => {
    if (!enabled) {
      setWorkflow(null)
      return undefined
    }

    refreshWorkflow().catch(() => {})
    const refreshTimer = window.setInterval(() => refreshWorkflow().catch(() => {}), 2500)
    return () => window.clearInterval(refreshTimer)
  }, [enabled, refreshWorkflow])

  return [workflow, refreshWorkflow, error]
}
