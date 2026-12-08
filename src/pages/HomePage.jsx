import { useEffect, useMemo, useState } from 'react'
import { categories, medicineDirectory, nearbyPharmacies, products, sampleAvailabilityLabel } from '../data/medicine.js'
import { demoOrderSteps, getDemoOtp, getOrderStepIndex } from '../data/demoWorkflow.js'
import useCustomerOrders from '../hooks/useCustomerOrders.js'
import { api } from '../lib/api.js'

function Icon({ name, size = 20 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    bag: <><path d="M5 8h14l1 12H4L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    close: <><path d="m6 6 12 12" /><path d="M18 6 6 18" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    heart: <path d="M20.8 8.6c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10A4.6 4.6 0 0 1 12 6.1a4.6 4.6 0 0 1 8.8 2.5Z" />,
    menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

const formatPrice = (price) => `Rs ${price.toLocaleString('en-PK')}`

function ProductArtwork({ product }) {
  return (
    <div className={`product-art product-art-${product.color}`}>
      <span className="product-art-spark">✳</span>
      <div className={`medicine-pack pack-${product.shape}`}>
        <span className="pack-mark">+</span>
        <strong>{product.initials}</strong>
        <i />
      </div>
      <span className="product-art-shadow" />
    </div>
  )
}

function RequestDrawer({ basket, onChange, onClose, onSubmit, sent, sentOrder, error, submitting }) {
  const [customerName, setCustomerName] = useState('')
  const [deliveryArea, setDeliveryArea] = useState('Gulberg III')
  const [riderLookup, setRiderLookup] = useState({ loading: true, riders: [], error: '' })
  const [preferredRiderId, setPreferredRiderId] = useState('')
  const [riderChoiceConfirmed, setRiderChoiceConfirmed] = useState(false)
  const [riderRefresh, setRiderRefresh] = useState(0)
  const items = Object.entries(basket).map(([id, quantity]) => ({ product: products.find((item) => item.id === id), quantity })).filter((item) => item.product)
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0)

  useEffect(() => {
    let active = true
    setRiderLookup((current) => ({ ...current, loading: true, error: '' }))
    api(`/api/demo/riders?area=${encodeURIComponent(deliveryArea)}`)
      .then(({ riders }) => {
        if (active) setRiderLookup({ loading: false, riders, error: '' })
      })
      .catch((issue) => {
        if (active) setRiderLookup({ loading: false, riders: [], error: issue.message })
      })
    return () => { active = false }
  }, [deliveryArea, riderRefresh])

  async function submitRequest(request) {
    const result = await onSubmit(request)
    if (result === 'rider-unavailable') {
      setPreferredRiderId('')
      setRiderChoiceConfirmed(false)
      setRiderRefresh((current) => current + 1)
    }
  }

  return (
    <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <aside className="request-drawer" role="dialog" aria-modal="true" aria-labelledby="request-title">
        <div className="drawer-top"><div><p className="shop-eyebrow">YOUR REQUEST</p><h2 id="request-title">{sent ? 'Order confirmation' : 'Review your items'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close request"><Icon name="close" /></button></div>
        {sent ? (
          <div className="request-success">
            <span className="success-check"><Icon name="check" size={26} /></span>
            <h3>Demo request placed</h3>
            {sentOrder && <><p className="request-order-id">{sentOrder.id} <span>·</span> {sentOrder.status}</p><p>Follow this demo order’s live progress in the tracking panel on this page.</p></>}
            {sentOrder?.preferredRider && <p className="request-rider-confirmation">Preferred rider saved: <strong>{sentOrder.preferredRider}</strong>. Final assignment happens when the pharmacy has prepared the order.</p>}
            <p className="request-disclaimer">Demo only: rider availability is illustrative; no pharmacy or rider is contacted and no payment is taken.</p>
            <button className="button button-dark button-wide" onClick={onClose}>Got it</button>
          </div>
        ) : (
          <>
            <p className="drawer-description">Review your items, then we’ll check available demo riders serving your delivery area. You can save a rider preference before placing the request.</p>
            <div className="request-items">
              {items.map(({ product, quantity }) => (
                <article className="request-item" key={product.id}>
                  <div className={`request-thumb thumb-${product.color}`}><span>✳</span><strong>{product.initials}</strong></div>
                  <div className="request-item-name"><strong>{product.name}</strong><span>{formatPrice(product.price)} <small>indicative</small></span></div>
                  <div className="quantity-control"><button aria-label={`Remove one ${product.name}`} onClick={() => onChange(product.id, -1)}><Icon name="minus" size={15} /></button><span>{quantity}</span><button aria-label={`Add one ${product.name}`} onClick={() => onChange(product.id, 1)}><Icon name="plus" size={15} /></button></div>
                </article>
              ))}
            </div>
            <div className="request-total"><span>Indicative items total</span><strong>{formatPrice(total)}</strong></div>
            <section className="rider-match-panel" aria-live="polite" aria-label="Nearby demo rider availability">
              <div className="rider-match-heading"><span className="rider-match-icon"><Icon name="pin" size={18} /></span><div><p className="shop-eyebrow">DELIVERY MATCH · DEMO</p><h3>Riders serving {deliveryArea}</h3></div><button className="rider-refresh-button" type="button" onClick={() => setRiderRefresh((current) => current + 1)} disabled={riderLookup.loading} aria-label="Refresh rider availability">↻</button></div>
              <p className="rider-match-note">Checking current sample availability. Rider matches use service areas, not live GPS.</p>
              {riderLookup.loading ? <p className="rider-match-state"><span className="rider-search-pulse" /> Checking nearby demo riders…</p> : riderLookup.error ? <div className="rider-match-state rider-match-error"><span>{riderLookup.error}</span><button type="button" onClick={() => setRiderRefresh((current) => current + 1)}>Retry check</button><button type="button" onClick={() => { setPreferredRiderId(''); setRiderChoiceConfirmed(true) }}>Continue without a preference</button></div> : riderLookup.riders.length ? (
                <>
                  <div className="rider-match-list">{riderLookup.riders.map((rider) => <button className={`rider-match-option${preferredRiderId === rider.id ? ' rider-match-selected' : ''}`} type="button" key={rider.id} aria-pressed={preferredRiderId === rider.id} onClick={() => { setPreferredRiderId(rider.id); setRiderChoiceConfirmed(true) }}><span className="rider-avatar">{rider.name.split(' ').map((part) => part[0]).join('')}</span><span className="rider-option-info"><strong>{rider.name}</strong><small>{rider.area} · {rider.availability}</small></span><span className="rider-option-rating">★ {rider.rating}</span><span className="rider-option-check"><Icon name="check" size={15} /></span></button>)}</div>
                  <button className={`rider-skip-button${riderChoiceConfirmed && !preferredRiderId ? ' rider-skip-selected' : ''}`} type="button" onClick={() => { setPreferredRiderId(''); setRiderChoiceConfirmed(true) }}>I’ll choose a rider later</button>
                </>
              ) : <div className="rider-match-state"><span>No demo riders are available right now.</span><button type="button" onClick={() => { setPreferredRiderId(''); setRiderChoiceConfirmed(true) }}>Continue without a preference</button></div>}
              {preferredRiderId && riderChoiceConfirmed && <p className="rider-preference-note">Preference saved for dispatch after pharmacy confirmation. It is not a confirmed rider booking.</p>}
            </section>
            <form className="request-checkout" onSubmit={(event) => { event.preventDefault(); submitRequest({ customerName, deliveryArea, preferredRiderId }) }}>
              <label className="request-field"><span>Your name</span><input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Name for this demo order" required maxLength={60} /></label>
              <label className="request-field"><span>Delivery area</span><select value={deliveryArea} onChange={(event) => { setDeliveryArea(event.target.value); setPreferredRiderId(''); setRiderChoiceConfirmed(false) }}><option>Gulberg III</option><option>Gulberg II</option><option>Main Market</option><option>Liberty Market</option></select></label>
              {error && <p className="ops-workflow-error" role="alert">{error}</p>}
              <p className="request-disclaimer">Cash on delivery · illustrative workflow only · the pharmacy confirms stock and price before fulfilment.</p>
              <button className="button button-dark button-wide" disabled={!items.length || submitting || riderLookup.loading || !riderChoiceConfirmed} type="submit">{submitting ? 'Placing request…' : 'Place demo order'} <Icon name="arrow" size={18} /></button>
            </form>
          </>
        )}
      </aside>
    </div>
  )
}

function OrderProgress({ status }) {
  const stepIndex = getOrderStepIndex(status)
  return <div className="customer-order-progress" aria-label={`Order progress: ${status}`}>
    {demoOrderSteps.map((step, index) => (
      <div className={`customer-progress-step${index < stepIndex ? ' is-complete' : ''}${index === stepIndex ? ' is-current' : ''}`} key={step.label}>
        <span>{index < stepIndex ? <Icon name="check" size={13} /> : `0${index + 1}`}</span>
        <small>{step.label}</small>
      </div>
    ))}
  </div>
}

function CustomerOrders({ orders, onAcceptQuote, onDeclineQuote, error }) {
  if (!orders.length && !error) return null
  return <section className="customer-orders-section" aria-label="Your demo orders">
    <div className="customer-orders-heading"><div><p className="shop-eyebrow">ORDER TRACKING · DEMO</p><h2>Your requests, <em>in progress.</em></h2></div><span>{orders.length} {orders.length === 1 ? 'REQUEST' : 'REQUESTS'}</span></div>
    {error && <p className="customer-orders-error" role="alert">{error}</p>}
    <div className="customer-orders-list">{orders.map((order) => {
      const statusClass = order.status.toLowerCase().replace(/\s+/g, '-')
      return <article className="customer-order-card" key={order.id}>
        <div className="customer-order-card-top"><div><span className="customer-order-id">{order.id}</span><span className={`customer-order-status status-${statusClass}`}><i />{order.status}</span></div><strong>{formatPrice(order.quotedTotal ?? order.total)}</strong></div>
        <p className="customer-order-summary">{order.itemDetails?.map((item) => `${item.quantity} × ${item.name}`).join(', ') || order.items} · {order.area} · {order.pharmacy}</p>
        <OrderProgress status={order.status} />
        {order.status === 'Awaiting customer' && <div className="customer-quote-action"><p><strong>{order.pharmacy}</strong> confirmed availability at <b>{formatPrice(order.quotedTotal ?? order.total)}</b>. Accept to send it to the pharmacy for packing.</p><div><button className="button button-dark" onClick={() => onAcceptQuote(order.id)}>Accept quote</button><button className="customer-decline-button" onClick={() => onDeclineQuote(order.id)}>Decline</button></div></div>}
        {order.preferredRider && order.rider === 'Not assigned' && <p className="customer-rider-line">Your rider preference <strong>{order.preferredRider}</strong> <span>· assignment follows pharmacy preparation</span></p>}
        {['Rider assigned', 'Picked up', 'On the way'].includes(order.status) && <p className="customer-delivery-code">Demo delivery code <strong>{getDemoOtp(order)}</strong><span>Share with the rider at handoff.</span></p>}
        {order.status === 'Cancelled' && <p className="customer-cancelled-note">This demo quote was declined. No payment or delivery was created.</p>}
        {order.rider !== 'Not assigned' && <p className="customer-rider-line">Delivery partner <strong>{order.rider}</strong></p>}
      </article>
    })}</div>
  </section>
}

export default function HomePage() {
  const { orders: customerOrders, createOrder, respondToQuote, error: trackingError } = useCustomerOrders()
  const [category, setCategory] = useState(categories[0])
  const [query, setQuery] = useState('')
  const [basket, setBasket] = useState({})
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [requestSent, setRequestSent] = useState(false)
  const [createdOrderId, setCreatedOrderId] = useState('')
  const [requestError, setRequestError] = useState('')
  const [submittingRequest, setSubmittingRequest] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [favorites, setFavorites] = useState([])
  const [toast, setToast] = useState('')

  const searchTerm = query.trim().toLowerCase()
  const isPharmacySearch = nearbyPharmacies.some((pharmacy) => pharmacy.name.toLowerCase().includes(searchTerm) && searchTerm.length > 1)
  const matchedMedicines = useMemo(() => {
    if (!searchTerm) return []
    return medicineDirectory.filter((medicine) => {
      const searchIndex = `${medicine.name} ${medicine.salt} ${medicine.strength} ${medicine.category} ${medicine.searchTerms.join(' ')} ${medicine.offers.map((offer) => offer.brand).join(' ')}`.toLowerCase()
      return isPharmacySearch || searchIndex.includes(searchTerm)
    })
  }, [searchTerm, isPharmacySearch])
  const matchingMedicineIds = useMemo(() => new Set(matchedMedicines.map((medicine) => medicine.id)), [matchedMedicines])

  const shownProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === categories[0] || product.category === category
    const productSearchIndex = `${product.name} ${product.detail} ${product.category}`.toLowerCase()
    const matchesSearch = !searchTerm || productSearchIndex.includes(searchTerm) || matchingMedicineIds.has(product.medicineId)
    return matchesCategory && matchesSearch
  }), [category, searchTerm, matchingMedicineIds])
  const basketCount = Object.values(basket).reduce((sum, quantity) => sum + quantity, 0)
  const sentOrder = customerOrders.find((order) => order.id === createdOrderId)

  function addProduct(id) {
    const product = products.find((item) => item.id === id)
    if (!product) return
    setBasket((current) => ({ ...current, [id]: (current[id] || 0) + 1 }))
    openRequest()
  }

  function changeQuantity(id, amount) {
    setBasket((current) => {
      const quantity = (current[id] || 0) + amount
      const next = { ...current }
      if (quantity <= 0) delete next[id]
      else next[id] = quantity
      return next
    })
  }

  function openRequest() {
    setRequestSent(false)
    setCreatedOrderId('')
    setRequestError('')
    setDrawerOpen(true)
  }

  async function placeDemoOrder({ customerName, deliveryArea, preferredRiderId }) {
    setRequestError('')
    setSubmittingRequest(true)
    try {
      const items = Object.entries(basket).map(([id, quantity]) => ({ id, quantity }))
      const order = await createOrder({ customer: customerName, area: deliveryArea, items, preferredRiderId })
      setCreatedOrderId(order.id)
      setBasket({})
      setRequestSent(true)
      return true
    } catch (issue) {
      setRequestError(issue.message)
      if (issue.status === 409 && preferredRiderId) return 'rider-unavailable'
    } finally {
      setSubmittingRequest(false)
    }
  }

  async function handleQuoteResponse(orderId, accepted) {
    try {
      await respondToQuote(orderId, accepted)
    } catch (issue) {
      setToast(issue.message)
      window.setTimeout(() => setToast(''), 3500)
    }
  }

  return (
    <main className="shop-site">
      <div className="announcement"><span className="announcement-dot" /> A neighbourhood pharmacy network, starting in Lahore <a href="#how-it-works">How it works <Icon name="arrow" size={14} /></a></div>
      <header className="shop-header">
        <a className="shop-brand" href="#home" aria-label="DawaCare home"><span className="brand-logo-frame"><img className="brand-logo" src="/dawacare-logo%20(1).png" alt="" /></span></a>
        <nav id="main-navigation" className={mobileMenuOpen ? 'shop-nav shop-nav-open' : 'shop-nav'} aria-label="Main navigation">
          <a href="#shop" onClick={() => setMobileMenuOpen(false)}>Shop essentials</a>
          <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How it works</a>
          <a href="#pharmacies" onClick={() => setMobileMenuOpen(false)}>Our pharmacies</a>
        </nav>
        <div className="header-actions">
          <a className="location-pill" href="#pharmacies"><Icon name="pin" size={17} /><span><small>DELIVERING TO</small>Gulberg III, Lahore</span></a>
          <button className="basket-button" onClick={openRequest} aria-label={`Open request, ${basketCount} items`}><Icon name="bag" size={19} /><span>My request</span><b>{basketCount}</b></button>
          <button className="mobile-menu-button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileMenuOpen} aria-controls="main-navigation"><Icon name={mobileMenuOpen ? 'close' : 'menu'} /></button>
        </div>
      </header>

      <section className="shop-hero" id="home">
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-copy">
          <p className="hero-kicker"><span className="hero-kicker-icon"><Icon name="shield" size={15} /></span> EVERYDAY HEALTH, A LITTLE CLOSER</p>
          <h1>Care that comes<br />right to <em>your door.</em></h1>
          <p className="hero-description">Find everyday pharmacy essentials from neighbourhood pharmacies. Check availability first, then choose the offer that works for you.</p>
          <form className="hero-search" onSubmit={(event) => { event.preventDefault(); document.querySelector(query.trim() ? '#medicine-search-results' : '#shop')?.scrollIntoView({ behavior: 'smooth' }) }}>
            <Icon name="search" size={20} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search medicines & everyday care" aria-label="Search products" /><button type="submit" aria-label="Search"><Icon name="arrow" size={18} /></button>
          </form>
          <div className="hero-assurance"><span><Icon name="check" size={15} /> Licensed local pharmacies</span><i /><span>OTC essentials only</span></div>
        </div>
        <div className="hero-artwork" aria-label="Illustration of a pharmacy delivery bag">
          <div className="art-sun" />
          <div className="art-orbit orbit-a" /><div className="art-orbit orbit-b" />
          <div className="hero-sticker"><span>CARE<br />NEARBY</span><b>✳</b></div>
          <div className="delivery-bag"><div className="bag-handle" /><div className="bag-logo">d<span>+</span></div><div className="bag-label">GOOD CARE<br /><small>GOOD NEIGHBOURS</small></div><div className="bag-side" /></div>
          <div className="floating-delivery-card"><span className="floating-icon"><Icon name="clock" size={19} /></span><span><strong>At your door, soon</strong><small>Typical local delivery window</small></span><b>↗</b></div>
          <span className="hero-art-note">A LITTLE CLOSER TO HOME · LAHORE</span>
        </div>
        <div className="hero-bottom-note"><span>01</span><span>MADE FOR YOUR NEIGHBOURHOOD</span><span className="hero-bottom-line" /></div>
      </section>

      <CustomerOrders orders={customerOrders} onAcceptQuote={(id) => handleQuoteResponse(id, true)} onDeclineQuote={(id) => handleQuoteResponse(id, false)} error={trackingError} />

      <section className="trust-strip" aria-label="Service principles">
        <div><span className="trust-icon"><Icon name="shield" size={20} /></span><span><strong>Licensed pharmacies</strong><small>Vetted partners, not open listings</small></span></div>
        <div><span className="trust-icon"><Icon name="clock" size={20} /></span><span><strong>Availability, confirmed</strong><small>Choose only after a pharmacy replies</small></span></div>
        <div><span className="trust-icon trust-icon-cross">+</span><span><strong>OTC essentials only</strong><small>Controlled medicines are not offered</small></span></div>
        <div className="trust-local"><span className="trust-local-dot" /> STARTING IN GULBERG, LAHORE</div>
      </section>

      <section className="shop-section" id="shop">
        <div className="section-heading shop-section-heading">
          <div><p className="shop-eyebrow">THE EVERYDAY EDIT <span>01 / 03</span></p><h2>Small essentials.<br /><em>Thoughtfully nearby.</em></h2></div>
          <p>A considered selection of over-the-counter and personal-care staples. Listings and prices shown here are illustrative; your pharmacy confirms what’s available.</p>
        </div>
        <div className="catalog-controls">
          <div className="category-list" role="tablist" aria-label="Product categories">
            {categories.map((item) => <button key={item} role="tab" aria-selected={category === item} className={category === item ? 'category-chip category-chip-active' : 'category-chip'} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <span className="catalog-count">{shownProducts.length} SAMPLE ITEMS</span>
        </div>
        {shownProducts.length ? <div className="product-grid">
          {shownProducts.map((product, index) => (
            <article className="product-card" key={product.id}>
              <div className="product-card-art-wrap">
                <ProductArtwork product={product} />
                <span className="product-tag">{product.note}</span>
                <button className={favorites.includes(product.id) ? 'favorite-button favorite-active' : 'favorite-button'} aria-label={`${favorites.includes(product.id) ? 'Remove' : 'Add'} ${product.name} ${favorites.includes(product.id) ? 'from' : 'to'} favorites`} onClick={() => setFavorites((current) => current.includes(product.id) ? current.filter((id) => id !== product.id) : [...current, product.id])}><Icon name="heart" size={17} /></button>
              </div>
              <div className="product-card-info"><p className="product-category">{product.category}</p><h3>{product.name}</h3><p className="product-detail">{product.detail}</p><div className="product-card-bottom"><span><strong>{formatPrice(product.price)}</strong><small>{product.medicineId ? 'from · demo' : 'indicative'}</small></span><button className="add-button" onClick={() => addProduct(product.id)} aria-label={`Add ${product.name} to request`}><Icon name="plus" size={18} /></button></div></div>
              <span className="product-index">0{(index % 8) + 1}</span>
            </article>
          ))}
        </div> : null}
        {searchTerm && <section className="medicine-search-results" id="medicine-search-results" aria-live="polite" aria-label="Medicine search matches">
          <div className="medicine-results-heading">
            <div><p className="shop-eyebrow">MEDICINE MATCHES <span>{String(matchedMedicines.length).padStart(2, '0')} RESULTS</span></p><h3>Salt, brands &amp; nearby prices</h3></div>
            <span className="sample-data-pill">{sampleAvailabilityLabel}</span>
          </div>
          {matchedMedicines.length ? <div className="medicine-results-list">
            {matchedMedicines.map((medicine) => {
              const offers = medicine.offers.filter((offer) => {
                if (!isPharmacySearch) return true
                const pharmacy = nearbyPharmacies.find((item) => item.id === offer.pharmacyId)
                return pharmacy?.name.toLowerCase().includes(searchTerm)
              })
              const brands = [...new Set(medicine.offers.map((offer) => offer.brand))]
              const catalogueProduct = products.find((product) => product.medicineId === medicine.id)
              return <article className="medicine-result-card" key={medicine.id}>
                <div className="medicine-result-summary">
                  <div><span className="medicine-result-category">{medicine.category}</span><h4>{medicine.name}</h4><p><strong>Salt / active ingredient</strong><span>{medicine.salt}</span><i />{medicine.strength}</p></div>
                  <div className="related-brands"><span>RELATED BRANDS</span><div>{brands.map((brand) => <button key={brand} onClick={() => setQuery(brand)}>{brand}</button>)}</div></div>
                </div>
                <div className="medicine-offers">
                  <div className="medicine-offer-heading"><span>BRAND / PACK</span><span>PHARMACY</span><span>SAMPLE PRICE</span><span>STATUS</span></div>
                  {offers.map((offer) => {
                    const pharmacy = nearbyPharmacies.find((item) => item.id === offer.pharmacyId)
                    if (!pharmacy) return null
                    return <div className="medicine-offer-row" key={`${medicine.id}-${offer.pharmacyId}`}>
                      <button className="offer-brand" data-label="Brand / pack" onClick={() => setQuery(offer.brand)}><strong>{offer.brand}</strong><small>{offer.pack}</small></button>
                      <button className="offer-pharmacy" data-label="Pharmacy" onClick={() => setQuery(pharmacy.name)}><strong>{pharmacy.name}</strong><small>{pharmacy.area}</small></button>
                      <strong className="offer-price" data-label="Sample price">{formatPrice(offer.price)}</strong>
                      <span className="offer-status" data-label="Availability"><i /> Available · demo</span>
                    </div>
                  })}
                </div>
                {catalogueProduct && <div className="medicine-result-action"><span>Catalogue option · {formatPrice(catalogueProduct.price)}</span><button type="button" onClick={() => addProduct(catalogueProduct.id)}>Add {medicine.name} to request <Icon name="arrow" size={16} /></button></div>}
              </article>
            })}
          </div> : <div className="medicine-no-results"><strong>No salt or brand match for “{query}”.</strong><span>Try paracetamol, Panadol, ibuprofen, cetirizine, or ORS.</span><button className="text-button" onClick={() => setQuery('')}>Clear search</button></div>}
          <p className="medicine-results-disclaimer">All brand, price and stock rows are fictional demo data for layout testing. Confirm actual product composition, price and availability with a licensed pharmacy.</p>
        </section>}
        <div className="catalog-footnote"><span><Icon name="shield" size={16} /> Listings are examples, not a live inventory.</span><a href="#how-it-works">About availability &amp; pricing <Icon name="arrow" size={14} /></a></div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-visual">
          <div className="how-visual-top"><span>THE NEIGHBOURHOOD LOOP</span><span>LAHORE / 01</span></div>
          <div className="map-lines" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
          <div className="map-pin map-pin-one"><span>+</span></div><div className="map-pin map-pin-two"><span>+</span></div><div className="map-pin map-pin-three"><span>+</span></div>
          <div className="map-route" />
          <div className="map-center"><span>d<span>+</span></span><small>YOUR NEIGHBOURHOOD</small></div>
          <div className="map-caption"><span className="map-caption-dot" /> 3 LOCAL PHARMACIES <i /> 1 RIDER NETWORK</div>
        </div>
        <div className="how-copy">
          <p className="shop-eyebrow">SIMPLE BY DESIGN <span>02 / 03</span></p>
          <h2>First the ask.<br />Then the <em>yes.</em></h2>
          <p className="how-intro">No guessing about stock. Your request goes to nearby pharmacies, and they confirm availability and price before you decide.</p>
          <div className="steps-list">
            <article><span>01</span><div><h3>Tell us what you need</h3><p>Browse essentials or share an item request. Prescription fulfilment is outside this initial launch.</p></div><b>↗</b></article>
            <article><span>02</span><div><h3>Compare confirmed offers</h3><p>Nearby licensed pharmacies respond with what’s available and the price.</p></div><b>↗</b></article>
            <article><span>03</span><div><h3>Choose, then receive</h3><p>Select an offer and a registered rider delivers the pharmacy-sealed order.</p></div><b>↗</b></article>
          </div>
          <p className="cash-note"><span>PKR</span> Cash on delivery in the initial service area</p>
        </div>
      </section>

      <section className="pharmacy-section" id="pharmacies">
        <div className="section-heading pharmacy-heading"><div><p className="shop-eyebrow">GOOD CARE, CLOSE BY <span>03 / 03</span></p><h2>Rooted in the<br /><em>neighbourhood.</em></h2></div><p>We’re building a small, accountable network with licensed pharmacies and registered riders, beginning in Gulberg, Lahore.</p></div>
        <div className="pharmacy-list">{nearbyPharmacies.map((pharmacy, index) => <article className="pharmacy-card" key={pharmacy.id}><div className={`pharmacy-monogram pharmacy-${pharmacy.tone}`}>{pharmacy.initials}<span>+</span></div><div className="pharmacy-main"><span className="pharmacy-number">0{index + 1} / NEAR YOU</span><h3>{pharmacy.name}</h3><p><Icon name="pin" size={14} /> {pharmacy.area} <i /> {pharmacy.distance}</p></div><div className="pharmacy-status"><span><i /> {pharmacy.status}</span><small>Typical delivery · {pharmacy.eta}</small></div><span className="pharmacy-arrow"><Icon name="arrow" size={18} /></span></article>)}</div>
        <p className="pharmacy-disclaimer">Sample partner names, opening statuses and delivery estimates are for demonstration only. Live participation and licence status must be verified before launch.</p>
      </section>

      <section className="safety-band">
        <span className="safety-mark"><Icon name="shield" size={24} /></span><div><p className="shop-eyebrow">A CLEAR LINE ON CARE</p><h2>OTC essentials, for this first chapter.</h2><p>We don’t list controlled medicines. Prescription products require a separate pharmacist-reviewed flow and are not part of this launch.</p></div><span className="safety-number">01—A</span>
      </section>

      <footer className="shop-footer">
        <div className="footer-main"><a className="shop-brand footer-brand" href="#home" aria-label="DawaCare home"><span className="brand-logo-frame"><img className="brand-logo" src="/dawacare-logo%20(1).png" alt="" /></span></a><p>Good care begins close to home.<br />Made with care in Lahore.</p><a className="admin-link" href="/admin.html">Operations preview <span>↗</span></a></div>
        <div className="footer-bottom"><span>© 2025 DAWACARE · CONCEPT PREVIEW</span><span>ILLUSTRATIVE CATALOGUE · NOT LIVE PHARMACY AVAILABILITY</span><a href="#home">BACK TO TOP ↑</a></div>
      </footer>

      {drawerOpen && <RequestDrawer basket={basket} onChange={changeQuantity} onClose={() => setDrawerOpen(false)} onSubmit={placeDemoOrder} sent={requestSent} sentOrder={sentOrder} error={requestError} submitting={submittingRequest} />}
      {toast && <div className="shop-toast" role="status"><Icon name="check" size={17} /> {toast}</div>}
    </main>
  )
}
