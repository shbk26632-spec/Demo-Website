import { useCallback, useEffect, useMemo, useState } from 'react'
import { demoOrderSteps, getDemoOtp, getOrderStepIndex } from '../data/demoWorkflow.js'
import { api } from '../lib/api.js'
import useDemoWorkflow from '../hooks/useDemoWorkflow.js'

const navigation = [
  { id: 'overview', label: 'Overview', icon: '⌂' },
  { id: 'orders', label: 'Orders', icon: '▤', count: true },
  { id: 'pharmacies', label: 'Pharmacies', icon: '✳', count: true },
  { id: 'riders', label: 'Riders', icon: '↗' },
  { id: 'support', label: 'Support', icon: '◌', count: true },
  { id: 'audit', label: 'Audit trail', icon: '◷' },
]

const money = (amount) => `Rs ${amount.toLocaleString('en-PK')}`

function Status({ children }) {
  const tone = children.toLowerCase().replace(/\s+/g, '-')
  return <span className={`status-pill status-${tone}`}><i />{children}</span>
}

function MetricCard({ label, value, note, trend, icon, variant = '' }) {
  return <article className={`metric-card ${variant}`}><div className="metric-card-top"><span>{label}</span><b>{icon}</b></div><strong>{value}</strong><div className="metric-card-bottom"><span className="metric-trend">↗ {trend}</span><span>{note}</span></div><div className="metric-sparkline" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div></article>
}

function PageHeader({ eyebrow, title, description, action }) {
  return <div className="ops-page-heading"><div><p className="ops-eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function OperationsLogin({ onLogin, initialError = '' }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(initialError)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      onLogin()
    } catch (issue) {
      setError(issue.message)
    } finally {
      setBusy(false)
    }
  }

  return <main className="ops-login-page"><section className="ops-login-card">
    <img src="/dawacare-logo%20(1).png" alt="DawaCare" />
    <p className="ops-eyebrow">SECURE OPERATIONS CONSOLE</p>
    <h1>Sign in to manage orders.</h1>
    <p>Use the admin credentials configured for this local API. Customer order requests remain available without signing in.</p>
    <form onSubmit={submit}>
      <label>Email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {error && <p className="ops-login-error" role="alert">{error}</p>}
      <button className="ops-primary-button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <span>→</span></button>
    </form>
    <small>Demo backend · local JSON persistence · not a live service</small>
  </section></main>
}

function OrdersTable({ orders, onManage, search }) {
  const filtered = orders.filter((order) => `${order.id} ${order.customer} ${order.pharmacy} ${order.area} ${order.status}`.toLowerCase().includes(search.toLowerCase()))
  return <div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>PHARMACY</th><th>AMOUNT</th><th>STATUS</th><th>TIME</th><th /></tr></thead><tbody>{filtered.map((order) => <tr key={order.id}><td><strong className="table-id">{order.id}</strong><small>{order.items} · {order.area}</small></td><td>{order.customer}<small>{order.payment}</small></td><td>{order.pharmacy}<small>{order.rider}</small></td><td className="amount-cell">{money(order.quotedTotal ?? order.total)}</td><td><Status>{order.status}</Status></td><td className="time-cell">{order.time}</td><td><button className="row-action" onClick={() => onManage(order.id)}>{order.status === 'Delivered' || order.status === 'Cancelled' ? 'Details' : 'Manage'}</button></td></tr>)}</tbody></table>{filtered.length === 0 && <div className="table-empty">No sample orders match your search.</div>}</div>
}

function OrderProgress({ status }) {
  const stepIndex = getOrderStepIndex(status)
  return <div className="ops-order-progress" aria-label={`Order progress: ${status}`}>
    {demoOrderSteps.map((step, index) => (
      <div className={`ops-order-step${index < stepIndex ? ' is-complete' : ''}${index === stepIndex ? ' is-current' : ''}`} key={step.label}>
        <span>{index < stepIndex ? '✓' : `0${index + 1}`}</span><div><strong>{step.label}</strong><small>{step.description}</small></div>
      </div>
    ))}
  </div>
}

function OrderWorkflowDrawer({ order, pharmacies, riders, onClose, onConfirmPharmacy, onReadyForRider, onAssignRider, onConfirmPickup, onStartDelivery, onCompleteDelivery }) {
  const verifiedPharmacies = pharmacies.filter((pharmacy) => pharmacy.status === 'Verified')
  const availableRiders = riders.filter((rider) => rider.status === 'Available')
  const [pharmacyId, setPharmacyId] = useState(order.pharmacyId || verifiedPharmacies[0]?.id || '')
  const [quote, setQuote] = useState(String(order.quotedTotal ?? order.total))
  const preferredRiderIsAvailable = availableRiders.some((rider) => rider.id === order.preferredRiderId)
  const [riderId, setRiderId] = useState(preferredRiderIsAvailable ? order.preferredRiderId : availableRiders[0]?.id || '')
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')
  const itemDetails = order.itemDetails || []

  function verifyDeliveryCode() {
    if (otp.trim() !== getDemoOtp(order)) {
      setOtpError('That code does not match the customer demo code.')
      return
    }
    setOtpError('')
    onCompleteDelivery(order.id, otp.trim())
  }

  return <div className="ops-order-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <aside className="ops-order-drawer" role="dialog" aria-modal="true" aria-labelledby="order-drawer-title">
      <div className="ops-order-drawer-head"><div><p className="ops-eyebrow">ORDER WORKFLOW</p><h2 id="order-drawer-title">{order.id}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close order details">×</button></div>
      <div className="ops-order-status-line"><Status>{order.status}</Status><span>{order.time} · {order.area}</span></div>
      <OrderProgress status={order.status} />
      <section className="ops-order-section"><p className="ops-eyebrow">CUSTOMER &amp; REQUEST</p><div className="ops-order-customer"><strong>{order.customer}</strong><span>{order.items} · {order.payment}</span></div>
        {itemDetails.length ? <div className="ops-order-items">{itemDetails.map((item) => <div key={item.name}><span>{item.quantity} × {item.name}</span><strong>{money(item.quantity * item.unitPrice)}</strong></div>)}</div> : <p className="ops-order-muted">Sample order contents are summarised as {order.items}.</p>}
        <div className="ops-order-total"><span>{order.quotedTotal ? 'Confirmed quote' : 'Indicative total'}</span><strong>{money(order.quotedTotal ?? order.total)}</strong></div>
      </section>
      <section className="ops-order-action">
        {order.status === 'Awaiting pharmacy' && <><p className="ops-eyebrow">1 · CONFIRM AVAILABILITY</p><p>Select a verified pharmacy and confirm the final demo price. The customer must accept the quote before fulfilment.</p><label className="ops-workflow-field"><span>Verified pharmacy</span><select value={pharmacyId} onChange={(event) => setPharmacyId(event.target.value)}>{verifiedPharmacies.map((pharmacy) => <option value={pharmacy.id} key={pharmacy.id}>{pharmacy.name} · {pharmacy.area}</option>)}</select></label><label className="ops-workflow-field"><span>Confirmed price (Rs)</span><input type="number" min="1" step="1" value={quote} onChange={(event) => setQuote(event.target.value)} /></label><button className="ops-primary-button ops-workflow-button" disabled={!pharmacyId || Number(quote) <= 0} onClick={() => onConfirmPharmacy(order.id, pharmacyId, Number(quote))}>Send quote to customer <span>→</span></button></>}
        {order.status === 'Awaiting customer' && <div className="ops-workflow-wait"><p className="ops-eyebrow">2 · CUSTOMER DECISION</p><strong>Quote sent to {order.customer}</strong><span>They can accept or decline it from the customer storefront. The order cannot be dispatched until accepted.</span></div>}
        {order.status === 'At pharmacy' && <><p className="ops-eyebrow">3 · PHARMACY PREPARATION</p><p>{order.pharmacy} has the accepted request. Mark it ready once the sealed bag is prepared.</p><button className="ops-primary-button ops-workflow-button" onClick={() => onReadyForRider(order.id)}>Mark ready for rider <span>→</span></button></>}
        {order.status === 'Awaiting rider' && <><p className="ops-eyebrow">4 · ASSIGN A RIDER</p><p>Choose an available rider to collect the sealed order from {order.pharmacy}.{order.preferredRider ? ` Customer preference: ${order.preferredRider}${preferredRiderIsAvailable ? ' (available)' : ' (no longer available)'}.` : ''}</p><label className="ops-workflow-field"><span>Available rider</span><select value={riderId} onChange={(event) => setRiderId(event.target.value)}><option value="">Select a rider</option>{availableRiders.map((rider) => <option value={rider.id} key={rider.id}>{rider.name} · {rider.area}{rider.id === order.preferredRiderId ? ' · customer preference' : ''}</option>)}</select></label>{availableRiders.length ? <button className="ops-primary-button ops-workflow-button" disabled={!riderId} onClick={() => onAssignRider(order.id, riderId)}>Assign rider <span>→</span></button> : <p className="ops-workflow-warning">No riders are available. Update a rider’s availability in the Riders section.</p>}</>}
        {order.status === 'Rider assigned' && <><p className="ops-eyebrow">5 · RIDER PICKUP</p><p><strong>{order.rider}</strong> is assigned. Confirm when the pharmacy hands over the sealed bag.</p><button className="ops-primary-button ops-workflow-button" onClick={() => onConfirmPickup(order.id)}>Confirm pharmacy pickup <span>→</span></button></>}
        {order.status === 'Picked up' && <><p className="ops-eyebrow">6 · DELIVERY JOURNEY</p><p>{order.rider} has collected the sealed bag. Start the delivery journey when they leave the pharmacy.</p><button className="ops-primary-button ops-workflow-button" onClick={() => onStartDelivery(order.id)}>Start delivery <span>→</span></button></>}
        {order.status === 'On the way' && <><p className="ops-eyebrow">7 · DELIVERY HANDOFF</p><p>Ask the customer for the demo code shown in their order tracker. The order is complete only after the code matches.</p><label className="ops-workflow-field"><span>Customer delivery code</span><input value={otp} onChange={(event) => { setOtp(event.target.value); setOtpError('') }} inputMode="numeric" autoComplete="one-time-code" maxLength={4} placeholder="Enter 4-digit code" /></label>{otpError && <p className="ops-workflow-error" role="alert">{otpError}</p>}<button className="ops-primary-button ops-workflow-button" disabled={otp.length !== 4} onClick={verifyDeliveryCode}>Verify &amp; complete order <span>✓</span></button></>}
        {order.status === 'Delivered' && <div className="ops-workflow-complete"><span>✓</span><strong>Order delivered</strong><small>Customer handoff code verified. The demo rider is available again.</small></div>}
        {order.status === 'Cancelled' && <div className="ops-workflow-wait"><p className="ops-eyebrow">QUOTE DECLINED</p><strong>Request closed</strong><span>The customer declined the pharmacy quote. No delivery was created.</span></div>}
      </section>
      <p className="ops-order-demo-note">Demo workflow only · no live pharmacy, rider location, payment, or customer notification.</p>
    </aside>
  </div>
}

function PharmaciesTable({ pharmacies, onVerify, search }) {
  const filtered = pharmacies.filter((pharmacy) => `${pharmacy.id} ${pharmacy.name} ${pharmacy.area} ${pharmacy.status}`.toLowerCase().includes(search.toLowerCase()))
  return <div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>PHARMACY</th><th>AREA</th><th>LICENCE RECORD</th><th>LICENCE EXPIRY</th><th>ORDERS</th><th>STATUS</th><th /></tr></thead><tbody>{filtered.map((pharmacy) => <tr key={pharmacy.id}><td><strong className="table-id">{pharmacy.name}</strong><small>{pharmacy.id} · rating {pharmacy.rating}</small></td><td>{pharmacy.area}</td><td>{pharmacy.license}</td><td>{pharmacy.expiry}</td><td>{pharmacy.orders}</td><td><Status>{pharmacy.status}</Status></td><td>{pharmacy.status !== 'Verified' && <button className="row-action" onClick={() => onVerify(pharmacy.id)}>Review</button>}</td></tr>)}</tbody></table>{filtered.length === 0 && <div className="table-empty">No pharmacies match your search.</div>}</div>
}

function AdminPage() {
  const [active, setActive] = useState('overview')
  const [authStatus, setAuthStatus] = useState('checking')
  const handleUnauthorized = useCallback(() => setAuthStatus('unauthenticated'), [])
  const [workflow, refreshWorkflow, workflowError] = useDemoWorkflow(authStatus === 'authenticated', handleUnauthorized)
  const { orders, pharmacies, riders, cases, auditEvents } = workflow || { orders: [], pharmacies: [], riders: [], cases: [], auditEvents: [] }
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const selectedOrder = orders.find((order) => order.id === selectedOrderId)

  useEffect(() => {
    let active = true
    api('/api/session').then((session) => {
      if (active) setAuthStatus(session.authenticated ? 'authenticated' : 'unauthenticated')
    }).catch(() => {
      if (active) setAuthStatus('offline')
    })
    return () => { active = false }
  }, [])

  const attentionCount = pharmacies.filter((item) => item.status !== 'Verified').length
  const openCases = cases.filter((item) => item.status !== 'Resolved').length
  const todayTotal = useMemo(() => orders.filter((order) => order.status === 'Delivered').reduce((total, order) => total + order.total, 0), [orders])
  const deliveredCount = orders.filter((order) => order.status === 'Delivered').length
  const deliveryRate = orders.length ? Math.round((deliveredCount / orders.length) * 100) : 0
  const orderFlow = [
    ['Pharmacy confirmation', orders.filter((order) => ['Awaiting pharmacy', 'Awaiting customer'].includes(order.status)).length, 'fulfill-peach'],
    ['Ready for rider', orders.filter((order) => ['At pharmacy', 'Awaiting rider'].includes(order.status)).length, 'fulfill-yellow'],
    ['Rider pickup', orders.filter((order) => ['Rider assigned', 'Picked up'].includes(order.status)).length, 'fulfill-blue'],
    ['On the way', orders.filter((order) => order.status === 'On the way').length, 'fulfill-blue'],
    ['Delivered', deliveredCount, 'fulfill-green'],
  ]
  const navCounts = { orders: orders.length, pharmacies: attentionCount, support: openCases }

  function notify(message) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  async function postAdminAction(path, body, fallbackMessage) {
    try {
      const result = await api(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      await refreshWorkflow()
      notify(result.message || fallbackMessage)
    } catch (issue) {
      notify(issue.message)
    }
  }

  function confirmPharmacy(id, pharmacyId, quote) {
    postAdminAction(`/api/demo/admin/orders/${encodeURIComponent(id)}/actions`, { action: 'confirm-pharmacy', pharmacyId, quote }, `${id}: quote sent.`)
  }

  function markReadyForRider(id) {
    postAdminAction(`/api/demo/admin/orders/${encodeURIComponent(id)}/actions`, { action: 'ready-for-rider' }, `${id}: ready for dispatch.`)
  }

  function assignRider(id, riderId) {
    postAdminAction(`/api/demo/admin/orders/${encodeURIComponent(id)}/actions`, { action: 'assign-rider', riderId }, `${id}: rider assigned.`)
  }

  function confirmPickup(id) {
    postAdminAction(`/api/demo/admin/orders/${encodeURIComponent(id)}/actions`, { action: 'confirm-pickup' }, `${id}: pickup confirmed.`)
  }

  function startDelivery(id) {
    postAdminAction(`/api/demo/admin/orders/${encodeURIComponent(id)}/actions`, { action: 'start-delivery' }, `${id}: delivery started.`)
  }

  function completeDelivery(id, otp) {
    postAdminAction(`/api/demo/admin/orders/${encodeURIComponent(id)}/actions`, { action: 'complete-delivery', otp }, `${id}: delivery completed.`)
  }

  function verifyPharmacy(id) {
    postAdminAction(`/api/demo/admin/pharmacies/${encodeURIComponent(id)}/verify`, {}, `${id} marked as reviewed.`)
  }

  function updateCase(id) {
    postAdminAction(`/api/demo/admin/cases/${encodeURIComponent(id)}/update`, {}, `${id} updated.`)
  }

  function toggleRider(id) {
    const selected = riders.find((item) => item.id === id)
    if (!selected) return
    const status = selected.status === 'Offline' ? 'Available' : selected.status === 'Available' ? 'Offline' : selected.status
    if (status === selected.status) return
    postAdminAction(`/api/demo/admin/riders/${encodeURIComponent(id)}/availability`, { status }, `${selected.name}'s availability updated.`)
  }

  async function logout() {
    try {
      await api('/api/logout', { method: 'POST' })
      setSelectedOrderId('')
      setAuthStatus('unauthenticated')
    } catch (issue) {
      notify(issue.message)
    }
  }

  function setView(view) {
    setActive(view)
    setSearch('')
    setMenuOpen(false)
  }

  if (authStatus === 'checking') {
    return <main className="ops-login-page"><section className="ops-login-card"><p className="ops-eyebrow">SECURE OPERATIONS CONSOLE</p><h1>Checking your session…</h1></section></main>
  }
  if (authStatus !== 'authenticated') {
    return <OperationsLogin onLogin={() => setAuthStatus('authenticated')} initialError={authStatus === 'offline' ? 'The local API is unavailable. Start the server and try again.' : ''} />
  }
  if (!workflow) {
    return <main className="ops-login-page"><section className="ops-login-card"><p className="ops-eyebrow">SECURE OPERATIONS CONSOLE</p><h1>Loading order workspace…</h1>{workflowError && <p className="ops-login-error" role="alert">{workflowError}</p>}<button className="ops-primary-button" onClick={() => refreshWorkflow().catch(() => {})}>Retry connection <span>→</span></button></section></main>
  }

  return (
    <main className="ops-app">
      <aside className={menuOpen ? 'ops-sidebar ops-sidebar-open' : 'ops-sidebar'}>
        <a className="ops-brand" href="/" aria-label="DawaCare operations dashboard"><span className="ops-brand-logo-frame"><img className="ops-brand-logo" src="/dawacare-logo%20(1).png" alt="" /></span><span className="ops-brand-caption">OPERATIONS CONSOLE</span></a>
        <p className="ops-nav-label">WORKSPACE</p>
        <nav id="ops-navigation" className="ops-nav" aria-label="Admin sections">{navigation.map((item) => <button key={item.id} aria-label={item.label} className={active === item.id ? 'ops-nav-item ops-nav-active' : 'ops-nav-item'} onClick={() => setView(item.id)}><span className="ops-nav-icon">{item.icon}</span><span>{item.label}</span>{item.count && <b>{navCounts[item.id] ?? 0}</b>}</button>)}</nav>
        <div className="ops-sidebar-bottom"><div className="ops-service-card"><span className="service-live-dot" /><span><strong>Service area</strong><small>Gulberg · Lahore</small></span><span className="service-chevron">⌄</span></div><a href="/" className="ops-back-link">← <span>Back to customer site</span></a></div>
      </aside>

      <div className="ops-main">
        <header className="ops-topbar"><button className="ops-menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle navigation" aria-expanded={menuOpen} aria-controls="ops-navigation">☰</button><div className="ops-breadcrumb"><span>Workspace</span><i>/</i><strong>{navigation.find((item) => item.id === active)?.label}</strong></div><div className="ops-topbar-right"><span className="demo-badge"><i /> DEMO WORKSPACE</span><button className="ops-sign-out" onClick={logout}>Sign out</button></div></header>
        <div className="ops-content">
          <div className="demo-notice"><span>i</span><p><strong>Preview with sample data.</strong> Changes persist in the local backend and appear on the customer storefront; no live service is contacted.</p><span className="demo-notice-label">NOT LIVE</span></div>
          {workflowError && <div className="ops-data-error" role="alert">{workflowError} <button onClick={() => refreshWorkflow().catch(() => {})}>Retry</button></div>}
          {notice && <div className="ops-toast" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification">×</button></div>}

          {active === 'overview' && <>
            <PageHeader eyebrow="LAHORE · SERVICE PREVIEW" title="Good morning, team." description="A clear view of today’s sample activity across Gulberg, Lahore." action={<button className="ops-primary-button" onClick={() => setView('orders')}>View orders <span>↗</span></button>} />
            <div className="metric-grid"><MetricCard label="SAMPLE ORDERS" value={orders.length.toString().padStart(2, '0')} note="Records in demo" trend="Preview only" icon="▤" /><MetricCard label="DELIVERED TODAY" value={deliveredCount.toString().padStart(2, '0')} note={`of ${orders.length} sample orders`} trend={`${deliveryRate}% complete`} icon="✓" variant="metric-green" /><MetricCard label="PARTNER RECORDS" value={pharmacies.length.toString().padStart(2, '0')} note="Across sample directory" trend={`${attentionCount} to review`} icon="✳" variant="metric-sand" /><MetricCard label="DELIVERED VALUE" value={money(todayTotal)} note="Cash on delivery · sample" trend="Demo total" icon="₨" variant="metric-lilac" /></div>
            <div className="overview-grid">
              <section className="ops-panel orders-panel"><div className="panel-heading"><div><p className="ops-eyebrow">ORDER QUEUE <span className="panel-live-dot" /></p><h2>Recent orders</h2></div><button className="panel-link" onClick={() => setView('orders')}>All orders ↗</button></div><OrdersTable orders={orders.slice(0, 4)} onManage={setSelectedOrderId} search="" /></section>
              <section className="ops-panel needs-panel"><div className="panel-heading"><div><p className="ops-eyebrow">NEEDS A LOOK</p><h2>On your radar</h2></div><span className="attention-count">{attentionCount + openCases}</span></div><div className="needs-list"><button onClick={() => setView('pharmacies')}><span className="need-icon need-amber">✳</span><span><strong>Pharmacy licence review</strong><small>{attentionCount} records need attention</small></span><b>→</b></button><button onClick={() => setView('support')}><span className="need-icon need-pink">◌</span><span><strong>Open support cases</strong><small>{openCases} awaiting a response</small></span><b>→</b></button><button onClick={() => setView('orders')}><span className="need-icon need-blue">↗</span><span><strong>Orders needing a rider</strong><small>{orders.filter((order) => order.status === 'Awaiting rider').length} waiting for dispatch</small></span><b>→</b></button></div><div className="needs-footer"><span>Coverage window</span><strong>09:00 — 22:00 PKT</strong></div></section>
            </div>
            <div className="overview-lower"><section className="ops-panel"><div className="panel-heading"><div><p className="ops-eyebrow">TODAY, AT A GLANCE</p><h2>Order activity</h2></div><span className="chart-period">LAST 7 DAYS⌄</span></div><div className="activity-chart"><div className="chart-y-labels"><span>30</span><span>20</span><span>10</span><span>0</span></div><div className="chart-plot"><div className="chart-grid-line line-1" /><div className="chart-grid-line line-2" /><div className="chart-grid-line line-3" /><div className="chart-columns">{[42, 63, 54, 76, 67, 88, 72].map((height, index) => <div className="chart-column-group" key={index}><span className="chart-bar chart-bar-muted" style={{ height: `${height * .66}%` }} /><span className="chart-bar" style={{ height: `${height}%` }} /><small>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][index]}</small></div>)}</div></div></div><div className="chart-legend"><span><i /> Sample orders</span><span><i /> Completed</span></div></section><section className="ops-panel fulfillment-panel"><div className="panel-heading"><div><p className="ops-eyebrow">ORDER FLOW</p><h2>Fulfilment pulse</h2></div><span className="pulse-total">{orders.length} <small>SAMPLE ORDERS</small></span></div><div className="fulfillment-rows">{orderFlow.map(([label, count, tone]) => <div className="fulfillment-row" key={label}><span>{label}</span><div><i className={tone} style={{ width: `${orders.length ? (count / orders.length) * 100 : 0}%` }} /></div><strong>{count}</strong></div>)}</div><p className="fulfillment-note"><span>●</span> Illustrative operational snapshot</p></section></div>
          </>}

          {active === 'orders' && <><PageHeader eyebrow="FULFILMENT" title="Order desk." description="Confirm pharmacy availability, wait for the customer’s quote decision, then assign and track a rider." action={<span className="ops-demo-tag">SAMPLE ORDERS</span>} /><div className="ops-panel full-panel"><div className="panel-heading panel-heading-spaced"><div><p className="ops-eyebrow">TODAY <span className="table-count">{orders.length} RECORDS</span></p><h2>All orders</h2></div><label className="ops-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order or customer" /></label></div><OrdersTable orders={orders} onManage={setSelectedOrderId} search={search} /></div><div className="compliance-note"><span>↗</span><p><strong>Delivery handoff:</strong> use the customer demo code to confirm delivery. Riders should only handle the sealed pharmacy bag, not medicine or prescription details.</p></div></>}

          {active === 'pharmacies' && <><PageHeader eyebrow="PARTNER NETWORK" title="Pharmacy partners." description="Review sample partner records and keep licence dates on your radar." action={<span className="ops-demo-tag">LICENCE TRACKING</span>} /><div className="partner-stats"><div><span>All partners</span><strong>{pharmacies.length.toString().padStart(2, '0')}</strong></div><div><span>Needs review</span><strong className="stat-warning">{attentionCount.toString().padStart(2, '0')}</strong></div><div><span>Verified in sample</span><strong>{pharmacies.filter((item) => item.status === 'Verified').length.toString().padStart(2, '0')}</strong></div><p>Verify documentation and expiry dates before any real pharmacy is made available to customers.</p></div><div className="ops-panel full-panel"><div className="panel-heading panel-heading-spaced"><div><p className="ops-eyebrow">GULBERG · LAHORE</p><h2>Partner directory</h2></div><label className="ops-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search pharmacy" /></label></div><PharmaciesTable pharmacies={pharmacies} onVerify={verifyPharmacy} search={search} /></div></>}

          {active === 'riders' && <><PageHeader eyebrow="DELIVERY NETWORK" title="Rider roster." description="A quick view of sample availability and delivery activity." action={<span className="ops-demo-tag">REGISTERED RIDERS</span>} /><div className="rider-overview"><div className="rider-map"><span className="rider-map-label">SERVICE AREA / GULBERG</span><div className="rider-map-grid" /><div className="rider-hub hub-one">+</div><div className="rider-hub hub-two">+</div><div className="rider-hub hub-three">+</div><div className="rider-route" /><div className="rider-location">●</div><div className="rider-map-caption">LOCAL DELIVERY NETWORK · SAMPLE VIEW</div></div><div className="rider-availability"><p className="ops-eyebrow">SHIFT SNAPSHOT</p><h2>On the move.</h2><div><span>On delivery</span><strong>{riders.filter((rider) => rider.status === 'On delivery').length}</strong></div><div><span>Assigned to pickup</span><strong>{riders.filter((rider) => rider.status === 'Assigned').length}</strong></div><div><span>Available nearby</span><strong>{riders.filter((rider) => rider.status === 'Available').length}</strong></div><div><span>Offline</span><strong>{riders.filter((rider) => rider.status === 'Offline').length}</strong></div><small>Sample information only. No live location is shown.</small></div></div><div className="ops-panel full-panel"><div className="panel-heading"><div><p className="ops-eyebrow">TEAM DIRECTORY</p><h2>Registered riders</h2></div></div><div className="rider-list">{riders.map((rider, index) => <article key={rider.id} className="rider-row"><span className={`rider-avatar rider-tone-${index % 4}`}>{rider.name.split(' ').map((part) => part[0]).join('')}</span><div className="rider-name"><strong>{rider.name}</strong><small>{rider.id} · {rider.area}</small></div><span className="rider-deliveries">{rider.deliveries} <small>DELIVERIES</small></span><span className="rider-rating">★ {rider.rating}</span><Status>{rider.status}</Status><button className="row-action" onClick={() => toggleRider(rider.id)} disabled={['Assigned', 'On delivery'].includes(rider.status)}>{rider.status === 'Offline' ? 'Set available' : rider.status === 'Available' ? 'Set offline' : rider.status}</button></article>)}</div></div></>}

          {active === 'support' && <><PageHeader eyebrow="CUSTOMER CARE" title="Support desk." description="Track delivery questions and service issues with an accountable response." action={<span className="ops-demo-tag">{openCases} OPEN CASES</span>} /><div className="support-summary"><div><span className="support-summary-icon">◌</span><div><strong>{openCases} open</strong><small>Needs team follow-up</small></div></div><div><span className="support-summary-icon support-resolved">✓</span><div><strong>{cases.filter((item) => item.status === 'Resolved').length} resolved</strong><small>Sample cases handled</small></div></div><p>Refunds or strikes require a documented review. No customer data or live payment action is present in this preview.</p></div><div className="case-grid">{cases.map((item) => <article className="case-card" key={item.id}><div className="case-top"><span className={`case-icon case-${item.priority.toLowerCase()}`}>{item.type === 'Late delivery' ? '↗' : item.type === 'Price mismatch' ? '₨' : '◌'}</span><Status>{item.status}</Status></div><p className="case-id">{item.id} <i /> {item.age}</p><h2>{item.type}</h2><p className="case-meta">{item.customer} <span>·</span> Order {item.order}</p><div className="case-bottom"><span className={`priority-label priority-${item.priority.toLowerCase()}`}>{item.priority} priority</span>{item.status !== 'Resolved' ? <button className="row-action" onClick={() => updateCase(item.id)}>{item.status === 'Open' ? 'Start review' : 'Resolve case'}</button> : <span className="case-complete">✓ Closed</span>}</div></article>)}</div></>}

          {active === 'audit' && <><PageHeader eyebrow="ACCOUNTABILITY" title="Audit trail." description="A sample activity log for order, delivery, and partner compliance events." action={<span className="ops-demo-tag">RETENTION POLICY REQUIRED</span>} /><div className="audit-intro"><span className="audit-intro-icon">◷</span><p><strong>Keep an accountable record.</strong> A production service should retain tamper-resistant logs for order changes, pharmacy confirmations, delivery OTP events, and licence reviews.</p></div><div className="ops-panel full-panel audit-panel"><div className="panel-heading"><div><p className="ops-eyebrow">RECENT ACTIVITY</p><h2>Workspace events</h2></div><span className="audit-record-count">{auditEvents.length} SAMPLE RECORDS</span></div><div className="audit-list">{auditEvents.map((event, index) => <article className="audit-row" key={`${event.time}-${index}`}><span className="audit-time">{event.time}</span><span className={`audit-type audit-type-${event.type.toLowerCase()}`}>{event.type}</span><span className="audit-actor">{event.actor}</span><strong>{event.action}</strong><span className="audit-arrow">↗</span></article>)}</div></div><p className="audit-footnote">This browser-only demo log is editable and is not tamper-resistant or production audit storage.</p></>}

          <footer className="ops-footer"><span>DAWACARE OPERATIONS <i /> CONCEPT PREVIEW</span><span>ILLUSTRATIVE DATA · NOT A LIVE SERVICE</span></footer>
        </div>
      </div>
      {selectedOrder && <OrderWorkflowDrawer key={selectedOrder.id} order={selectedOrder} pharmacies={pharmacies} riders={riders} onClose={() => setSelectedOrderId('')} onConfirmPharmacy={confirmPharmacy} onReadyForRider={markReadyForRider} onAssignRider={assignRider} onConfirmPickup={confirmPickup} onStartDelivery={startDelivery} onCompleteDelivery={completeDelivery} />}
    </main>
  )
}

export default AdminPage
