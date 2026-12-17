import 'dotenv/config'
import express from 'express'
import session from 'express-session'
import multer from 'multer'
import { createClient } from '@supabase/supabase-js'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDemoAuditEvent, createInitialWorkflow, getDemoOtp } from './src/data/demoWorkflow.js'
import { initialRiders, products, RIDER_DELIVERY_FEE } from './src/data/medicine.js'

const root = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(root, 'data')
const uploadDir = path.join(root, 'public', 'uploads')
const projectsPath = path.join(dataDir, 'projects.json')
const demoWorkflowPath = path.join(dataDir, 'dawacare-demo-workflow.json')
const app = express()
const port = Number(process.env.API_PORT || 5175)
const isVercel = Boolean(process.env.VERCEL)
const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const hasSupabaseConfig = Boolean(supabaseUrl || supabaseServiceRoleKey)

if (hasSupabaseConfig && !(supabaseUrl && supabaseServiceRoleKey)) {
  throw new Error('Set both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
}
if (isVercel && !hasSupabaseConfig) {
  throw new Error('Vercel deployment requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
}
if (isVercel && (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET)) {
  throw new Error('Vercel deployment requires ADMIN_EMAIL, ADMIN_PASSWORD, and SESSION_SECRET.')
}

const supabase = hasSupabaseConfig
  ? createClient(supabaseUrl, supabaseServiceRoleKey, { auth: { persistSession: false } })
  : null

const starterProjects = [
  { id: 'northstar', title: 'Northstar Finance', type: 'PRODUCT DESIGN · 2025', description: 'A calmer way to make confident decisions with money.', mark: 'N' },
  { id: 'goodland', title: 'Goodland Studio', type: 'BRAND & DIGITAL · 2024', description: 'A fresh identity for a more thoughtful kind of real estate.', mark: 'g.' },
  { id: 'fieldnotes', title: 'Fieldnotes', type: 'WEB DEVELOPMENT · 2024', description: 'A tiny corner of the internet for ideas worth keeping.', mark: 'f_' },
]

if (!supabase) {
  await fs.mkdir(dataDir, { recursive: true })
  await fs.mkdir(uploadDir, { recursive: true })
  try { await fs.access(projectsPath) } catch { await fs.writeFile(projectsPath, JSON.stringify(starterProjects, null, 2)) }
  try { await fs.access(demoWorkflowPath) } catch { await fs.writeFile(demoWorkflowPath, JSON.stringify(createInitialWorkflow(), null, 2)) }
}

app.use(express.json({ limit: '1mb' }))
app.set('trust proxy', 1)

class SupabaseSessionStore extends session.Store {
  constructor(client) {
    super()
    this.client = client
  }

  get(sessionId, callback) {
    this.client.from('app_sessions')
      .select('session_data, expires_at')
      .eq('session_id', sessionId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) return callback(error)
        if (!data) return callback(null, null)
        if (Date.parse(data.expires_at) <= Date.now()) {
          return this.destroy(sessionId, (destroyError) => callback(destroyError || null, null))
        }
        callback(null, data.session_data)
      })
      .catch(callback)
  }

  set(sessionId, sessionData, callback = () => {}) {
    const expiresAt = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires).toISOString()
      : new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString()
    this.client.from('app_sessions')
      .upsert({ session_id: sessionId, session_data: sessionData, expires_at: expiresAt })
      .then(({ error }) => callback(error || null))
      .catch(callback)
  }

  touch(sessionId, sessionData, callback = () => {}) {
    this.set(sessionId, sessionData, callback)
  }

  destroy(sessionId, callback = () => {}) {
    this.client.from('app_sessions')
      .delete()
      .eq('session_id', sessionId)
      .then(({ error }) => callback(error || null))
      .catch(callback)
  }
}

app.use(session({
  ...(supabase && { store: new SupabaseSessionStore(supabase) }),
  name: 'portfolio.admin',
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 60 * 60 * 1000 },
}))
if (!supabase) app.use('/uploads', express.static(uploadDir))

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, uploadDir),
    filename: (_request, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) callback(null, true)
    else callback(new Error('Only image and video files are accepted.'))
  },
})

const isConfigured = () => Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD)
function safeEqual(left, right) {
  const a = Buffer.from(String(left || ''))
  const b = Buffer.from(String(right || ''))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
function requireAdmin(request, response, next) {
  if (request.session.authenticated) return next()
  return response.status(401).json({ error: 'Please sign in to manage this workspace.' })
}

async function readStoredState(key, initialValue) {
  const { data, error } = await supabase.from('app_state')
    .select('revision, value')
    .eq('key', key)
    .maybeSingle()
  if (error) throw error
  if (data) return data

  const { error: insertError } = await supabase.from('app_state')
    .upsert({ key, revision: 1, value: initialValue }, { onConflict: 'key', ignoreDuplicates: true })
  if (insertError) throw insertError
  return readStoredState(key, initialValue)
}

async function writeStoredState(key, value, revision) {
  const { data, error } = await supabase.from('app_state')
    .update({ value, revision: revision + 1, updated_at: new Date().toISOString() })
    .eq('key', key)
    .eq('revision', revision)
    .select('key')
  if (error) throw error
  return data.length > 0
}

const serviceZones = {
  'Gulberg III': 'gulberg',
  'Gulberg II': 'gulberg',
  'Main Market': 'main-market',
  'Liberty Market': 'liberty',
}
function findNearbyAvailableRiders(workflow, area) {
  const zone = serviceZones[area]
  return workflow.riders
    .filter((rider) => rider.status === 'Available')
    .map((rider) => ({
      rider,
      priority: rider.area === area ? 0 : serviceZones[rider.area] === zone ? 1 : 2,
    }))
    .sort((left, right) => left.priority - right.priority || left.rider.name.localeCompare(right.rider.name))
    .map(({ rider }) => rider)
}
async function readProjects() {
  if (supabase) return (await readStoredState('projects', starterProjects)).value
  return JSON.parse(await fs.readFile(projectsPath, 'utf8'))
}
async function writeProjects(projects) {
  if (supabase) {
    const current = await readStoredState('projects', starterProjects)
    if (!await writeStoredState('projects', projects, current.revision)) {
      throw httpError(409, 'Projects were changed in another session. Reload and try again.')
    }
    return
  }
  await fs.writeFile(projectsPath, JSON.stringify(projects, null, 2))
}
function normalizeDemoWorkflow(workflow) {
  const seedRiders = new Map(initialRiders.map((rider) => [rider.id, rider]))
  const riders = workflow.riders.map((rider) => {
    const seed = seedRiders.get(rider.id)
    if (!seed) throw new Error(`Missing payout configuration for rider ${rider.id}.`)
    return {
      ...rider,
      deliveryFee: RIDER_DELIVERY_FEE,
      earnings: Number.isFinite(rider.earnings) ? rider.earnings : seed.earnings,
    }
  })
  const riderById = new Map(riders.map((rider) => [rider.id, rider]))
  const orders = workflow.orders.map((order) => {
    const assignedRider = order.riderId ? riderById.get(order.riderId) : riders.find((rider) => rider.name === order.rider)
    const dispatchOffers = order.dispatchOffers === undefined && order.status === 'Awaiting rider'
      ? findNearbyAvailableRiders({ riders }, order.area).map((rider) => ({ riderId: rider.id, status: 'Pending' }))
      : order.dispatchOffers
    return {
      ...order,
      deliveryFee: RIDER_DELIVERY_FEE,
      ...(order.rider !== 'Not assigned' && assignedRider && { deliveryFee: assignedRider.deliveryFee }),
      ...(order.rider !== 'Not assigned' && assignedRider && !Number.isFinite(order.riderPayout) && order.status === 'Delivered' && { riderPayout: RIDER_DELIVERY_FEE }),
      ...(dispatchOffers !== undefined && { dispatchOffers }),
    }
  })
  return { ...workflow, riders, orders }
}
async function readDemoWorkflow() {
  const workflow = supabase
    ? (await readStoredState('workflow', createInitialWorkflow())).value
    : JSON.parse(await fs.readFile(demoWorkflowPath, 'utf8'))
  return normalizeDemoWorkflow(workflow)
}
async function writeDemoWorkflow(workflow) {
  const temporaryPath = `${demoWorkflowPath}.${crypto.randomUUID()}.tmp`
  try {
    await fs.writeFile(temporaryPath, JSON.stringify(workflow, null, 2))
    await fs.rename(temporaryPath, demoWorkflowPath)
  } catch (error) {
    await fs.rm(temporaryPath, { force: true })
    throw error
  }
}

let workflowQueue = Promise.resolve()
function mutateDemoWorkflow(mutation) {
  if (supabase) {
    return (async () => {
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const snapshot = await readStoredState('workflow', createInitialWorkflow())
        const current = normalizeDemoWorkflow(snapshot.value)
        const transaction = mutation(current)
        if (!transaction || !transaction.workflow) throw new Error('Order workflow transaction did not return valid data.')
        if (transaction.workflow === current) return transaction.result
        if (await writeStoredState('workflow', transaction.workflow, snapshot.revision)) return transaction.result
      }
      throw httpError(503, 'The workflow is busy. Please retry your request.')
    })()
  }

  let result
  const operation = workflowQueue.then(async () => {
    const current = await readDemoWorkflow()
    const transaction = mutation(current)
    if (!transaction || !transaction.workflow) throw new Error('Order workflow transaction did not return valid data.')
    if (transaction.workflow !== current) await writeDemoWorkflow(transaction.workflow)
    result = transaction.result
  })
  workflowQueue = operation.catch(() => {})
  return operation.then(() => result)
}

function httpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function publicOrder(order) {
  const { trackingToken, bagNumber, dispatchOffers, ...safeOrder } = order
  return safeOrder
}

function adminOrder(order) {
  return {
    ...publicOrder(order),
    dispatchOfferCount: order.dispatchOffers?.length || 0,
    pendingRiderOffers: order.dispatchOffers?.filter((offer) => offer.status === 'Pending').length || 0,
  }
}

function addWorkflowEvent(workflow, actor, action, type = 'Order') {
  return [createDemoAuditEvent(actor, action, type), ...workflow.auditEvents].slice(0, 200)
}

function orderResponse(order, message) {
  return { order: publicOrder(order), message }
}

app.get('/api/session', (request, response) => response.json({ authenticated: Boolean(request.session.authenticated) }))
app.post('/api/login', (request, response, next) => {
  if (!isConfigured()) return response.status(503).json({ error: 'Set ADMIN_EMAIL and ADMIN_PASSWORD in .env, then restart the server.' })
  const valid = safeEqual(request.body?.email?.trim().toLowerCase(), process.env.ADMIN_EMAIL.trim().toLowerCase()) && safeEqual(request.body?.password, process.env.ADMIN_PASSWORD)
  if (!valid) return response.status(401).json({ error: 'Email or password is incorrect.' })
  request.session.regenerate((error) => {
    if (error) return next(error)
    request.session.authenticated = true
    request.session.save((saveError) => saveError ? next(saveError) : response.json({ authenticated: true }))
  })
})
app.post('/api/logout', requireAdmin, (request, response, next) => request.session.destroy((error) => error ? next(error) : response.clearCookie('portfolio.admin').json({ authenticated: false })))
app.get('/api/projects', async (_request, response, next) => {
  try { response.json(await readProjects()) } catch (error) { next(error) }
})
app.put('/api/projects', requireAdmin, async (request, response, next) => {
  try {
    if (!Array.isArray(request.body)) return response.status(400).json({ error: 'Projects must be a list.' })
    await writeProjects(request.body)
    response.json(request.body)
  } catch (error) { next(error) }
})
app.get('/api/demo/admin/workflow', requireAdmin, async (_request, response, next) => {
  try {
    await workflowQueue
    const workflow = await readDemoWorkflow()
    response.set('Cache-Control', 'no-store')
    response.json({ ...workflow, orders: workflow.orders.map(adminOrder) })
  } catch (error) { next(error) }
})
app.get('/api/demo/rider-console', async (_request, response, next) => {
  try {
    await workflowQueue
    const workflow = await readDemoWorkflow()
    const riders = workflow.riders.map(({ id, name, area, status, rating, deliveries, earnings }) => ({
      id, name, area, status, rating, deliveries, earnings,
    }))
    response.set('Cache-Control', 'no-store')
    response.json({ riders })
  } catch (error) { next(error) }
})
app.get('/api/demo/rider-console/:riderId', async (request, response, next) => {
  try {
    await workflowQueue
    const workflow = await readDemoWorkflow()
    const rider = workflow.riders.find((item) => item.id === request.params.riderId)
    if (!rider) return response.status(404).json({ error: 'Rider profile not found.' })
    const offers = workflow.orders
      .filter((order) => order.status === 'Awaiting rider' && order.dispatchOffers?.some((offer) => offer.riderId === rider.id && offer.status === 'Pending'))
      .map((order) => ({
        id: order.id,
        area: order.area,
        pharmacy: order.pharmacy,
        items: order.items,
        itemDetails: order.itemDetails,
        total: order.quotedTotal ?? order.total,
        deliveryFee: RIDER_DELIVERY_FEE,
      }))
    const activeOrders = workflow.orders
      .filter((order) => order.riderId === rider.id && ['Rider assigned', 'Picked up', 'On the way'].includes(order.status))
      .map((order) => ({
        id: order.id,
        area: order.area,
        pharmacy: order.pharmacy,
        items: order.items,
        status: order.status,
        bagNumber: order.bagNumber,
        deliveryFee: order.deliveryFee,
      }))
    response.set('Cache-Control', 'no-store')
    response.json({
      rider: {
        id: rider.id,
        name: rider.name,
        area: rider.area,
        status: rider.status,
        rating: rider.rating,
        deliveries: rider.deliveries,
        earnings: rider.earnings,
        deliveryFee: RIDER_DELIVERY_FEE,
      },
      offers,
      activeOrders,
    })
  } catch (error) { next(error) }
})
app.post('/api/demo/orders', async (request, response, next) => {
  try {
    const customer = typeof request.body?.customer === 'string' ? request.body.customer.trim().replace(/\s+/g, ' ') : ''
    const area = request.body?.area
    const allowedAreas = ['Gulberg III', 'Gulberg II', 'Main Market', 'Liberty Market']
    const requestedItems = request.body?.items
    if (customer.length < 2 || customer.length > 60) return response.status(400).json({ error: 'Enter a name between 2 and 60 characters.' })
    if (!allowedAreas.includes(area)) return response.status(400).json({ error: 'Choose a supported Lahore delivery area.' })
    if (!Array.isArray(requestedItems) || requestedItems.length < 1 || requestedItems.length > 20) return response.status(400).json({ error: 'Add between 1 and 20 items to the request.' })

    const itemDetails = []
    const seenProducts = new Set()
    for (const requestedItem of requestedItems) {
      const product = products.find((item) => item.id === requestedItem?.id)
      const quantity = requestedItem?.quantity
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20 || seenProducts.has(product.id)) {
        return response.status(400).json({ error: 'The request contains an invalid product or quantity.' })
      }
      seenProducts.add(product.id)
      itemDetails.push({ name: product.name, quantity, unitPrice: product.price })
    }

    const itemCount = itemDetails.reduce((count, item) => count + item.quantity, 0)
    const total = itemDetails.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const trackingToken = crypto.randomBytes(32).toString('base64url')
    const result = await mutateDemoWorkflow((workflow) => {
      const id = `DD-${workflow.nextOrderNumber}`
      const order = {
        id,
        customer,
        area,
        items: `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`,
        itemDetails,
        pharmacy: 'Awaiting confirmation',
        rider: 'Not assigned',
        total,
        deliveryFee: RIDER_DELIVERY_FEE,
        customerTotal: total + RIDER_DELIVERY_FEE,
        status: 'Awaiting pharmacy',
        time: new Intl.DateTimeFormat('en-PK', { hour: 'numeric', minute: '2-digit' }).format(new Date()),
        payment: 'Cash on delivery',
        customerCreated: true,
        demoOtp: String(crypto.randomInt(1000, 10000)),
        trackingToken,
      }
      const next = {
        ...workflow,
        nextOrderNumber: workflow.nextOrderNumber + 1,
        orders: [order, ...workflow.orders],
        auditEvents: addWorkflowEvent(workflow, 'Customer demo', `Placed demo order ${id}`),
      }
      return { workflow: next, result: { order: publicOrder(order), trackingToken } }
    })
    response.status(201).json(result)
  } catch (error) { next(error) }
})
app.get('/api/demo/orders/:id', async (request, response, next) => {
  try {
    await workflowQueue
    const workflow = await readDemoWorkflow()
    const order = workflow.orders.find((item) => item.id === request.params.id)
    const token = request.get('x-order-tracking')
    if (!order || !token || !safeEqual(order.trackingToken, token)) return response.status(404).json({ error: 'Order not found.' })
    response.set('Cache-Control', 'no-store')
    response.json({ order: publicOrder(order) })
  } catch (error) { next(error) }
})
app.post('/api/demo/orders/:id/quote-response', async (request, response, next) => {
  try {
    const token = request.body?.trackingToken
    const accepted = request.body?.accepted
    if (typeof token !== 'string' || typeof accepted !== 'boolean') return response.status(400).json({ error: 'A tracking token and quote decision are required.' })
    const result = await mutateDemoWorkflow((workflow) => {
      const order = workflow.orders.find((item) => item.id === request.params.id)
      if (!order || !safeEqual(order.trackingToken, token)) throw httpError(404, 'Order not found.')
      if (order.status !== 'Awaiting customer') throw httpError(409, 'This quote is no longer waiting for a decision.')
      const updatedOrder = { ...order, status: accepted ? 'At pharmacy' : 'Cancelled' }
      const next = {
        ...workflow,
        orders: workflow.orders.map((item) => item.id === order.id ? updatedOrder : item),
        auditEvents: addWorkflowEvent(workflow, 'Customer demo', `${accepted ? 'Accepted' : 'Declined'} pharmacy quote for ${order.id}`),
      }
      return { workflow: next, result: orderResponse(updatedOrder, accepted ? 'Quote accepted.' : 'Quote declined.') }
    })
    response.json(result)
  } catch (error) { next(error) }
})
app.post('/api/demo/rider-console/:riderId/orders/:orderId/actions', async (request, response, next) => {
  try {
    const { action, otp } = request.body || {}
    const result = await mutateDemoWorkflow((workflow) => {
      const rider = workflow.riders.find((item) => item.id === request.params.riderId)
      const order = workflow.orders.find((item) => item.id === request.params.orderId)
      if (!rider) throw httpError(404, 'Rider profile not found.')
      if (!order) throw httpError(404, 'Delivery request not found.')

      let updatedOrder
      let updatedRiders = workflow.riders
      let message
      let type = 'Dispatch'

      if (action === 'accept-offer') {
        const offer = order.dispatchOffers?.find((item) => item.riderId === rider.id && item.status === 'Pending')
        if (order.status !== 'Awaiting rider' || !offer || rider.status !== 'Available') {
          throw httpError(409, 'This pickup offer is no longer available.')
        }
        updatedOrder = {
          ...order,
          rider: rider.name,
          riderId: rider.id,
          deliveryFee: RIDER_DELIVERY_FEE,
          bagNumber: `BG-${crypto.randomInt(100000, 1000000)}`,
          status: 'Rider assigned',
          dispatchOffers: order.dispatchOffers.map((item) => ({
            ...item,
            status: item.riderId === rider.id ? 'Accepted' : item.status === 'Pending' ? 'Withdrawn' : item.status,
          })),
        }
        updatedRiders = workflow.riders.map((item) => item.id === rider.id ? { ...item, status: 'Assigned' } : item)
        message = `${rider.name} accepted delivery request · ${order.id}`
      } else if (action === 'decline-offer') {
        const offer = order.dispatchOffers?.find((item) => item.riderId === rider.id && item.status === 'Pending')
        if (order.status !== 'Awaiting rider' || !offer || rider.status !== 'Available') {
          throw httpError(409, 'This pickup offer is no longer available.')
        }
        updatedOrder = {
          ...order,
          dispatchOffers: order.dispatchOffers.map((item) => item.riderId === rider.id ? { ...item, status: 'Declined' } : item),
        }
        message = `${rider.name} declined delivery request · ${order.id}`
      } else if (action === 'confirm-pickup' && order.status === 'Rider assigned' && order.riderId === rider.id) {
        updatedOrder = { ...order, status: 'Picked up' }
        updatedRiders = workflow.riders.map((item) => item.id === rider.id ? { ...item, status: 'On delivery' } : item)
        message = `${rider.name} confirmed pharmacy pickup · ${order.id}`
        type = 'Delivery'
      } else if (action === 'start-delivery' && order.status === 'Picked up' && order.riderId === rider.id) {
        updatedOrder = { ...order, status: 'On the way' }
        message = `${rider.name} started delivery · ${order.id}`
        type = 'Delivery'
      } else if (action === 'complete-delivery') {
        if (order.status !== 'On the way' || order.riderId !== rider.id) {
          throw httpError(409, 'Only the assigned rider can complete this delivery.')
        }
        if (String(otp || '').trim() !== getDemoOtp(order)) throw httpError(400, 'The customer delivery code does not match.')
        updatedOrder = { ...order, status: 'Delivered', riderPayout: RIDER_DELIVERY_FEE }
        updatedRiders = workflow.riders.map((item) => item.id === rider.id
          ? {
            ...item,
            status: 'Available',
            deliveries: Number(item.deliveries || 0) + 1,
            earnings: Number(item.earnings || 0) + RIDER_DELIVERY_FEE,
          }
          : item)
        message = `${rider.name} completed delivery · ${order.id}; PKR ${RIDER_DELIVERY_FEE} payout credited`
        type = 'Delivery'
      } else {
        throw httpError(409, 'That rider action is not available for the current delivery status.')
      }

      const next = {
        ...workflow,
        orders: workflow.orders.map((item) => item.id === order.id ? updatedOrder : item),
        riders: updatedRiders,
        auditEvents: addWorkflowEvent(workflow, rider.name, message, type),
      }
      return { workflow: next, result: orderResponse(updatedOrder, message) }
    })
    response.json(result)
  } catch (error) { next(error) }
})
app.post('/api/demo/admin/orders/:id/actions', requireAdmin, async (request, response, next) => {
  try {
    const { action } = request.body || {}
    const result = await mutateDemoWorkflow((workflow) => {
      const order = workflow.orders.find((item) => item.id === request.params.id)
      if (!order) throw httpError(404, 'Order not found.')
      let updatedOrder
      let updatedRiders = workflow.riders
      let message
      let auditType = 'Order'

      if (action === 'confirm-pharmacy') {
        const pharmacy = workflow.pharmacies.find((item) => item.id === request.body?.pharmacyId && item.status === 'Verified')
        const quote = request.body?.quote
        if (order.status !== 'Awaiting pharmacy' || !pharmacy || !Number.isFinite(quote) || quote <= 0 || quote > 1000000) {
          throw httpError(409, 'Choose a verified pharmacy and a valid final price.')
        }
        updatedOrder = { ...order, pharmacy: pharmacy.name, pharmacyId: pharmacy.id, quotedTotal: quote, total: quote, status: 'Awaiting customer' }
        message = 'Pharmacy quote sent to customer.'
      } else if (action === 'ready-for-rider' && order.status === 'At pharmacy') {
        const dispatchOffers = findNearbyAvailableRiders(workflow, order.area).map((rider) => ({ riderId: rider.id, status: 'Pending' }))
        updatedOrder = { ...order, status: 'Awaiting rider', dispatchOffers }
        message = dispatchOffers.length
          ? `Sealed order ready. Pickup request sent to ${dispatchOffers.length} nearby riders.`
          : 'Sealed order ready, but no nearby riders are currently available.'
        auditType = 'Dispatch'
      } else if (action === 'retry-rider-dispatch' && order.status === 'Awaiting rider') {
        if (order.dispatchOffers?.some((offer) => offer.status === 'Pending')) {
          throw httpError(409, 'Nearby riders still have an open pickup request.')
        }
        const dispatchOffers = findNearbyAvailableRiders(workflow, order.area).map((rider) => ({ riderId: rider.id, status: 'Pending' }))
        if (!dispatchOffers.length) throw httpError(409, 'No nearby riders are currently available.')
        updatedOrder = { ...order, dispatchOffers }
        message = `Pickup request sent to ${dispatchOffers.length} nearby riders.`
        auditType = 'Dispatch'
      } else if (action === 'confirm-pickup' && order.status === 'Rider assigned') {
        updatedOrder = { ...order, status: 'Picked up' }
        updatedRiders = workflow.riders.map((item) => item.id === order.riderId ? { ...item, status: 'On delivery' } : item)
        message = 'Pharmacy pickup confirmed.'
      } else if (action === 'start-delivery' && order.status === 'Picked up') {
        updatedOrder = { ...order, status: 'On the way' }
        message = 'Rider started delivery.'
      } else if (action === 'complete-delivery') {
        if (order.status !== 'On the way') throw httpError(409, 'Only an order on the way can be completed.')
        if (String(request.body?.otp || '').trim() !== getDemoOtp(order)) throw httpError(400, 'The customer delivery code does not match.')
        updatedOrder = { ...order, status: 'Delivered', riderPayout: RIDER_DELIVERY_FEE }
        updatedRiders = workflow.riders.map((item) => (order.riderId ? item.id === order.riderId : item.name === order.rider)
          ? {
            ...item,
            status: 'Available',
            deliveries: Number(item.deliveries || 0) + 1,
            earnings: Number(item.earnings || 0) + RIDER_DELIVERY_FEE,
          }
          : item)
        message = 'Delivery code verified and order delivered.'
      } else {
        throw httpError(409, 'That action is not available for the current order status.')
      }

      const next = {
        ...workflow,
        orders: workflow.orders.map((item) => item.id === order.id ? updatedOrder : item),
        riders: updatedRiders,
        auditEvents: addWorkflowEvent(workflow, auditType === 'Dispatch' ? 'Dispatch system' : 'Operations team', `${message} · ${order.id}`, auditType),
      }
      return { workflow: next, result: orderResponse(updatedOrder, message) }
    })
    response.json(result)
  } catch (error) { next(error) }
})
app.post('/api/demo/admin/riders/:id/availability', requireAdmin, async (request, response, next) => {
  try {
    const result = await mutateDemoWorkflow((workflow) => {
      const rider = workflow.riders.find((item) => item.id === request.params.id)
      const status = request.body?.status
      if (!rider) throw httpError(404, 'Rider not found.')
      if (!['Available', 'Offline'].includes(status) || !['Available', 'Offline'].includes(rider.status)) {
        throw httpError(409, 'Only an idle rider can change availability.')
      }
      const next = {
        ...workflow,
        riders: workflow.riders.map((item) => item.id === rider.id ? { ...item, status } : item),
        auditEvents: addWorkflowEvent(workflow, 'Operations team', `${rider.name} marked ${status.toLowerCase()}`, 'Rider'),
      }
      return { workflow: next, result: { message: `${rider.name} marked ${status.toLowerCase()}.` } }
    })
    response.json(result)
  } catch (error) { next(error) }
})
app.post('/api/demo/admin/pharmacies/:id/verify', requireAdmin, async (request, response, next) => {
  try {
    const result = await mutateDemoWorkflow((workflow) => {
      const pharmacy = workflow.pharmacies.find((item) => item.id === request.params.id)
      if (!pharmacy) throw httpError(404, 'Pharmacy not found.')
      const next = {
        ...workflow,
        pharmacies: workflow.pharmacies.map((item) => item.id === pharmacy.id ? { ...item, status: 'Verified', license: item.license === 'Pending review' ? 'LHR-PH-23190' : item.license } : item),
        auditEvents: addWorkflowEvent(workflow, 'Operations team', `${pharmacy.name} marked as reviewed`, 'Compliance'),
      }
      return { workflow: next, result: { message: `${pharmacy.name} marked as reviewed.` } }
    })
    response.json(result)
  } catch (error) { next(error) }
})
app.post('/api/demo/admin/cases/:id/update', requireAdmin, async (request, response, next) => {
  try {
    const result = await mutateDemoWorkflow((workflow) => {
      const selected = workflow.cases.find((item) => item.id === request.params.id)
      if (!selected) throw httpError(404, 'Support case not found.')
      const status = selected.status === 'Open' ? 'In review' : 'Resolved'
      const next = {
        ...workflow,
        cases: workflow.cases.map((item) => item.id === selected.id ? { ...item, status } : item),
        auditEvents: addWorkflowEvent(workflow, 'Operations team', `${selected.id} marked ${status.toLowerCase()}`, 'Support'),
      }
      return { workflow: next, result: { message: `${request.params.id} marked ${status.toLowerCase()}.` } }
    })
    response.json(result)
  } catch (error) { next(error) }
})
app.post('/api/upload', requireAdmin, (request, response, next) => {
  if (supabase) {
    const { fileName, contentType } = request.body || {}
    const extension = typeof fileName === 'string' ? path.extname(fileName).toLowerCase() : ''
    const allowedTypes = new Set([
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'video/mp4', 'video/webm', 'video/quicktime',
    ])
    if (!allowedTypes.has(contentType) || !extension) {
      return response.status(400).json({ error: 'Choose a supported image or video file.' })
    }
    const storagePath = `${crypto.randomUUID()}${extension}`
    return supabase.storage.from('portfolio-uploads').createSignedUploadUrl(storagePath)
      .then(({ data, error }) => {
        if (error) throw error
        const { data: publicUrl } = supabase.storage.from('portfolio-uploads').getPublicUrl(storagePath)
        response.json({
          path: storagePath,
          token: data.token,
          url: publicUrl.publicUrl,
          kind: contentType.startsWith('video/') ? 'video' : 'image',
        })
      })
      .catch(next)
  }

  upload.single('file')(request, response, (error) => {
    if (error) return next(error)
    if (!request.file) return response.status(400).json({ error: 'Choose an image or video first.' })
    response.json({ url: `/uploads/${request.file.filename}`, kind: request.file.mimetype.startsWith('video/') ? 'video' : 'image' })
  })
})
app.use((error, _request, response, _next) => {
  console.error(error.message)
  response.status(error.status || (error instanceof multer.MulterError ? 400 : 500)).json({ error: error.message || 'Server error.' })
})

export default app

if (!isVercel) {
  app.listen(port, '127.0.0.1', () => console.log(`DawaCare API listening on http://127.0.0.1:${port}`))
}
