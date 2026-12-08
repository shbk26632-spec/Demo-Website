import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api.js'

const TRACKING_KEY = 'dawacare-demo-order-tracking-v1'

function readTrackingTokens() {
  const saved = window.localStorage.getItem(TRACKING_KEY)
  if (!saved) return []
  const tokens = JSON.parse(saved)
  if (!Array.isArray(tokens) || tokens.some((entry) => typeof entry.id !== 'string' || typeof entry.token !== 'string')) {
    throw new Error('Saved demo order tracking data is invalid.')
  }
  return tokens
}

export default function useCustomerOrders() {
  const [trackingTokens, setTrackingTokens] = useState(readTrackingTokens)
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')

  const refreshOrders = useCallback(async () => {
    if (!trackingTokens.length) {
      setOrders([])
      setError('')
      return
    }

    const results = await Promise.all(trackingTokens.map(async (entry) => {
      try {
        const result = await api(`/api/demo/orders/${encodeURIComponent(entry.id)}`, {
          headers: { 'X-Order-Tracking': entry.token },
        })
        return { order: result.order }
      } catch (issue) {
        return { error: issue }
      }
    }))
    const failures = results.filter((result) => result.error)
    const updatedOrders = results.filter((result) => result.order).map((result) => result.order)
    setOrders(updatedOrders)
    setError(failures[0]?.error.message || '')
  }, [trackingTokens])

  useEffect(() => {
    let active = true
    const syncTokens = () => setTrackingTokens(readTrackingTokens())
    window.addEventListener('storage', syncTokens)
    refreshOrders().catch((issue) => { if (active) setError(issue.message) })
    const refreshTimer = window.setInterval(() => {
      refreshOrders().catch((issue) => { if (active) setError(issue.message) })
    }, 2500)
    return () => {
      active = false
      window.removeEventListener('storage', syncTokens)
      window.clearInterval(refreshTimer)
    }
  }, [refreshOrders])

  const createOrder = useCallback(async ({ customer, area, items, preferredRiderId }) => {
    setError('')
    try {
      const result = await api('/api/demo/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer, area, items, preferredRiderId }),
      })
      const nextTokens = [{ id: result.order.id, token: result.trackingToken }, ...trackingTokens]
      window.localStorage.setItem(TRACKING_KEY, JSON.stringify(nextTokens))
      setTrackingTokens(nextTokens)
      setOrders((current) => [result.order, ...current])
      return result.order
    } catch (issue) {
      setError(issue.message)
      throw issue
    }
  }, [trackingTokens])

  const respondToQuote = useCallback(async (id, accepted) => {
    const entry = trackingTokens.find((item) => item.id === id)
    if (!entry) throw new Error('Order tracking access is unavailable in this browser.')
    setError('')
    try {
      const result = await api(`/api/demo/orders/${encodeURIComponent(id)}/quote-response`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingToken: entry.token, accepted }),
      })
      setOrders((current) => current.map((order) => order.id === id ? result.order : order))
      return result.order
    } catch (issue) {
      setError(issue.message)
      throw issue
    }
  }, [trackingTokens])

  return { orders, createOrder, respondToQuote, error }
}
