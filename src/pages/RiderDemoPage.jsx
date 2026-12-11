import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { RIDER_DELIVERY_FEE } from '../data/medicine.js'

const money = (amount) => `Rs ${Number(amount || 0).toLocaleString('en-PK')}`

function RiderDemoPage() {
  const [roster, setRoster] = useState([])
  const [riderId, setRiderId] = useState('')
  const [workspace, setWorkspace] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyOrderId, setBusyOrderId] = useState('')
  const [codes, setCodes] = useState({})

  const refreshRoster = useCallback(async () => {
    const result = await api('/api/demo/rider-console')
    setRoster(result.riders)
    setRiderId((current) => current || result.riders.find((rider) => rider.status === 'Available')?.id || result.riders[0]?.id || '')
  }, [])

  const refreshWorkspace = useCallback(async () => {
    if (!riderId) return
    const result = await api(`/api/demo/rider-console/${encodeURIComponent(riderId)}`)
    setWorkspace(result)
    setError('')
  }, [riderId])

  useEffect(() => {
    refreshRoster().catch((issue) => setError(issue.message))
  }, [refreshRoster])

  useEffect(() => {
    if (!riderId) return undefined
    let active = true
    const refresh = () => refreshWorkspace().catch((issue) => { if (active) setError(issue.message) })
    setLoading(true)
    refresh().finally(() => { if (active) setLoading(false) })
    const timer = window.setInterval(refresh, 3000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [refreshWorkspace, riderId])

  async function sendAction(orderId, action, otp) {
    setBusyOrderId(orderId)
    setError('')
    setNotice('')
    try {
      const result = await api(`/api/demo/rider-console/${encodeURIComponent(riderId)}/orders/${encodeURIComponent(orderId)}/actions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, otp }),
      })
      setNotice(result.message)
      await refreshWorkspace()
      await refreshRoster()
    } catch (issue) {
      setError(issue.message)
    } finally {
      setBusyOrderId('')
    }
  }

  const rider = workspace?.rider
  const offers = workspace?.offers || []
  const activeOrders = workspace?.activeOrders || []

  return (
    <main className="rider-console">
      <header className="rider-console-header">
        <a className="rider-console-brand" href="/" aria-label="DawaCare home">
          <img src="/dawacare-logo%20(1).png" alt="DawaCare" />
          <span>RIDER DISPATCH</span>
        </a>
        <nav aria-label="Demo pages">
          <a href="/">Customer site</a>
          <a href="/admin.html">Operations</a>
        </nav>
      </header>

      <div className="rider-console-content">
        <div className="rider-console-banner"><span>DEMO ENVIRONMENT</span><p>Sample riders and orders only. No live dispatch, tracking, customer data, or payment.</p></div>
        <section className="rider-console-hero">
          <div>
            <p className="shop-eyebrow">DELIVERY PARTNER WORKSPACE</p>
            <h1>Pickup requests,<br /><em>one clear handoff.</em></h1>
            <p>Nearby pickup requests arrive after a pharmacy prepares the sealed bag. Accept a request to receive its private bag reference.</p>
          </div>
          <div className="rider-payout-card"><span>PER COMPLETED DELIVERY</span><strong>{money(RIDER_DELIVERY_FEE)}</strong><small>Fixed demo payout</small></div>
        </section>

        {error && <p className="rider-console-error" role="alert">{error}<button onClick={() => { refreshRoster().then(refreshWorkspace).catch((issue) => setError(issue.message)) }}>Retry</button></p>}
        {notice && <p className="rider-console-notice" role="status">{notice}</p>}

        <section className="rider-profile-panel">
          <div>
            <p className="shop-eyebrow">DEMO RIDER IDENTITY</p>
            <h2>Select a rider profile</h2>
            <p>This switcher simulates different riders signing in. It is not production authentication.</p>
          </div>
          <label><span>Rider profile</span><select value={riderId} onChange={(event) => { setRiderId(event.target.value); setWorkspace(null); setError('') }}><option value="" disabled>Choose rider</option>{roster.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.area} · {item.status}</option>)}</select></label>
        </section>

        {loading && !workspace ? <section className="rider-console-empty"><span className="rider-search-pulse" /><strong>Loading rider workspace…</strong></section> : rider && (
          <>
            <section className="rider-profile-summary">
              <div className="rider-profile-avatar">{rider.name.split(' ').map((part) => part[0]).join('')}</div>
              <div className="rider-profile-name"><strong>{rider.name}</strong><span>{rider.id} · {rider.area}</span></div>
              <div><small>STATUS</small><strong>{rider.status}</strong></div>
              <div><small>DELIVERIES</small><strong>{rider.deliveries}</strong></div>
              <div><small>DEMO EARNINGS</small><strong>{money(rider.earnings)}</strong></div>
            </section>

            <section className="rider-work-section">
              <div className="rider-work-heading"><div><p className="shop-eyebrow">DISPATCH · {offers.length} OPEN</p><h2>Nearby pickup requests</h2></div><span>Refreshes automatically</span></div>
              {offers.length ? <div className="rider-work-list">{offers.map((offer) => <article className="rider-job-card" key={offer.id}>
                <div className="rider-job-top"><span className="rider-job-id">{offer.id}</span><span className="rider-job-area">{offer.area}</span></div>
                <h3>{offer.pharmacy}</h3>
                <p>{offer.items} · Sealed order ready for pickup</p>
                {offer.itemDetails?.length > 0 && <div className="rider-job-items">{offer.itemDetails.map((item) => <span key={item.name}>{item.quantity} × {item.name}</span>)}</div>}
                <div className="rider-job-payout"><span>Your payout after successful handoff</span><strong>{money(offer.deliveryFee)}</strong></div>
                <div className="rider-job-actions"><button className="rider-decline-button" disabled={busyOrderId === offer.id} onClick={() => sendAction(offer.id, 'decline-offer')}>Pass</button><button className="rider-accept-button" disabled={busyOrderId === offer.id || rider.status !== 'Available'} onClick={() => sendAction(offer.id, 'accept-offer')}>{busyOrderId === offer.id ? 'Sending…' : 'Accept pickup'}</button></div>
              </article>)}</div> : <div className="rider-console-empty"><span>✓</span><strong>No open pickup requests</strong><p>When a pharmacy marks an order ready in your service area, its request will appear here.</p></div>}
            </section>

            <section className="rider-work-section">
              <div className="rider-work-heading"><div><p className="shop-eyebrow">ACCEPTED · {activeOrders.length} ACTIVE</p><h2>Your active deliveries</h2></div></div>
              {activeOrders.length ? <div className="rider-work-list">{activeOrders.map((order) => <article className="rider-job-card rider-active-job" key={order.id}>
                <div className="rider-job-top"><span className="rider-job-id">{order.id}</span><span className="rider-job-area">{order.status}</span></div>
                <h3>{order.pharmacy}</h3>
                <p>{order.area} · {order.items}</p>
                <div className="rider-bag-reference"><span>PRIVATE BAG REFERENCE · RIDER ONLY</span><strong>{order.bagNumber}</strong><small>Do not share this reference with the customer.</small></div>
                <div className="rider-job-payout"><span>Delivery payout</span><strong>{money(order.deliveryFee)}</strong></div>
                {order.status === 'Rider assigned' && <button className="rider-accept-button rider-job-full-button" disabled={busyOrderId === order.id} onClick={() => sendAction(order.id, 'confirm-pickup')}>Confirm pharmacy pickup</button>}
                {order.status === 'Picked up' && <button className="rider-accept-button rider-job-full-button" disabled={busyOrderId === order.id} onClick={() => sendAction(order.id, 'start-delivery')}>Start delivery</button>}
                {order.status === 'On the way' && <div className="rider-handoff-form"><label><span>Customer handoff code</span><input value={codes[order.id] || ''} inputMode="numeric" maxLength={4} placeholder="Enter customer’s 4-digit code" onChange={(event) => setCodes((current) => ({ ...current, [order.id]: event.target.value.replace(/\D/g, '').slice(0, 4) }))} /></label><button className="rider-accept-button" disabled={busyOrderId === order.id || (codes[order.id] || '').length !== 4} onClick={() => sendAction(order.id, 'complete-delivery', codes[order.id])}>Verify handoff and finish</button></div>}
              </article>)}</div> : <div className="rider-console-empty"><span>↗</span><strong>No accepted deliveries in progress</strong><p>Accept a nearby pickup request to receive its rider-only bag reference.</p></div>}
            </section>
          </>
        )}
      </div>
      <footer className="rider-console-footer"><span>DAWACARE · RIDER DISPATCH DEMO</span><span>PKR 150 PAYOUT PER COMPLETED ORDER · ILLUSTRATIVE ONLY</span></footer>
    </main>
  )
}

export default RiderDemoPage
