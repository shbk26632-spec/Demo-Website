import 'dotenv/config'
import express from 'express'
import session from 'express-session'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDemoAuditEvent, createInitialWorkflow, getDemoOtp } from './src/data/demoWorkflow.js'
import { products } from './src/data/medicine.js'

const root = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(root, 'data')
const uploadDir = path.join(root, 'public', 'uploads')
const projectsPath = path.join(dataDir, 'projects.json')
const demoWorkflowPath = path.join(dataDir, 'dawacare-demo-workflow.json')
const app = express()
const port = Number(process.env.API_PORT || 5175)

const starterProjects = [
  { id: 'northstar', title: 'Northstar Finance', type: 'PRODUCT DESIGN · 2025', description: 'A calmer way to make confident decisions with money.', mark: 'N' },
  { id: 'goodland', title: 'Goodland Studio', type: 'BRAND & DIGITAL · 2024', description: 'A fresh identity for a more thoughtful kind of real estate.', mark: 'g.' },
  { id: 'fieldnotes', title: 'Fieldnotes', type: 'WEB DEVELOPMENT · 2024', description: 'A tiny corner of the internet for ideas worth keeping.', mark: 'f_' },
]

await fs.mkdir(dataDir, { recursive: true })
await fs.mkdir(uploadDir, { recursive: true })
try { await fs.access(projectsPath) } catch { await fs.writeFile(projectsPath, JSON.stringify(starterProjects, null, 2)) }
try { await fs.access(demoWorkflowPath) } catch { await fs.writeFile(demoWorkflowPath, JSON.stringify(createInitialWorkflow(), null, 2)) }

app.use(express.json({ limit: '1mb' }))
app.use(session({
  name: 'portfolio.admin',
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 8 * 60 * 60 * 1000 },
}))
app.use('/uploads', express.static(uploadDir))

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
const serviceZones = {
  'Gulberg III': 'gulberg',
  'Gulberg II': 'gulberg',
  'Main Market': 'main-market',
  'Liberty Market': 'liberty',
}
async function readProjects() { return JSON.parse(await fs.readFile(projectsPath, 'utf8')) }
async function writeProjects(projects) { await fs.writeFile(projectsPath, JSON.stringify(projects, null, 2)) }
async function readDemoWorkflow() { return JSON.parse(await fs.readFile(demoWorkflowPath, 'utf8')) }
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
  const { trackingToken, ...safeOrder } = order
  return safeOrder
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
    response.json({ ...workflow, orders: workflow.orders.map(publicOrder) })
  } catch (error) { next(error) }
})
app.get('/api/demo/riders', async (request, response, next) => {
  try {
    const area = request.query.area
    if (!Object.prototype.hasOwnProperty.call(serviceZones, area)) return response.status(400).json({ error: 'Choose a supported Lahore delivery area.' })
    await workflowQueue
    const workflow = await readDemoWorkflow()
    const riders = workflow.riders
      .filter((rider) => rider.status === 'Available')
      .map((rider) => ({
        id: rider.id,
        name: rider.name,
        area: rider.area,
        rating: rider.rating,
        availability: rider.area === area
          ? 'In your area'
          : serviceZones[rider.area] === serviceZones[area] ? 'Nearby zone' : 'Nearby service area',
        priority: rider.area === area ? 0 : serviceZones[rider.area] === serviceZones[area] ? 1 : 2,
      }))
      .sort((left, right) => left.priority - right.priority || left.name.localeCompare(right.name))
      .map(({ priority, ...rider }) => rider)
    response.set('Cache-Control', 'no-store')
    response.json({ riders })
  } catch (error) { next(error) }
})
app.post('/api/demo/orders', async (request, response, next) => {
  try {
    const customer = typeof request.body?.customer === 'string' ? request.body.customer.trim().replace(/\s+/g, ' ') : ''
    const area = request.body?.area
    const allowedAreas = ['Gulberg III', 'Gulberg II', 'Main Market', 'Liberty Market']
    const preferredRiderId = request.body?.preferredRiderId ?? ''
    const requestedItems = request.body?.items
    if (customer.length < 2 || customer.length > 60) return response.status(400).json({ error: 'Enter a name between 2 and 60 characters.' })
    if (!allowedAreas.includes(area)) return response.status(400).json({ error: 'Choose a supported Lahore delivery area.' })
    if (typeof preferredRiderId !== 'string') return response.status(400).json({ error: 'Choose a valid preferred rider or continue without one.' })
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
      const preferredRider = preferredRiderId
        ? workflow.riders.find((rider) => rider.id === preferredRiderId && rider.status === 'Available')
        : null
      if (preferredRiderId && !preferredRider) throw httpError(409, 'That rider is no longer available. Refresh nearby riders and choose again.')
      const id = `DD-${workflow.nextOrderNumber}`
      const order = {
        id,
        customer,
        area,
        items: `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`,
        itemDetails,
        pharmacy: 'Awaiting confirmation',
        rider: 'Not assigned',
        ...(preferredRider && { preferredRiderId: preferredRider.id, preferredRider: preferredRider.name }),
        total,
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
app.post('/api/demo/admin/orders/:id/actions', requireAdmin, async (request, response, next) => {
  try {
    const { action } = request.body || {}
    const result = await mutateDemoWorkflow((workflow) => {
      const order = workflow.orders.find((item) => item.id === request.params.id)
      if (!order) throw httpError(404, 'Order not found.')
      let updatedOrder
      let updatedRiders = workflow.riders
      let message

      if (action === 'confirm-pharmacy') {
        const pharmacy = workflow.pharmacies.find((item) => item.id === request.body?.pharmacyId && item.status === 'Verified')
        const quote = request.body?.quote
        if (order.status !== 'Awaiting pharmacy' || !pharmacy || !Number.isFinite(quote) || quote <= 0 || quote > 1000000) {
          throw httpError(409, 'Choose a verified pharmacy and a valid final price.')
        }
        updatedOrder = { ...order, pharmacy: pharmacy.name, pharmacyId: pharmacy.id, quotedTotal: quote, total: quote, status: 'Awaiting customer' }
        message = 'Pharmacy quote sent to customer.'
      } else if (action === 'ready-for-rider' && order.status === 'At pharmacy') {
        updatedOrder = { ...order, status: 'Awaiting rider' }
        message = 'Pharmacy marked the sealed order ready.'
      } else if (action === 'assign-rider') {
        const rider = workflow.riders.find((item) => item.id === request.body?.riderId && item.status === 'Available')
        if (order.status !== 'Awaiting rider' || !rider) throw httpError(409, 'Choose an available rider for an order awaiting dispatch.')
        updatedOrder = { ...order, rider: rider.name, riderId: rider.id, status: 'Rider assigned' }
        updatedRiders = workflow.riders.map((item) => item.id === rider.id ? { ...item, status: 'Assigned' } : item)
        message = `${rider.name} assigned to pickup.`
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
        updatedOrder = { ...order, status: 'Delivered' }
        updatedRiders = workflow.riders.map((item) => (order.riderId ? item.id === order.riderId : item.name === order.rider)
          ? { ...item, status: 'Available', deliveries: Number(item.deliveries || 0) + 1 }
          : item)
        message = 'Delivery code verified and order delivered.'
      } else {
        throw httpError(409, 'That action is not available for the current order status.')
      }

      const next = {
        ...workflow,
        orders: workflow.orders.map((item) => item.id === order.id ? updatedOrder : item),
        riders: updatedRiders,
        auditEvents: addWorkflowEvent(workflow, 'Operations team', `${message} · ${order.id}`),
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
app.post('/api/upload', requireAdmin, upload.single('file'), (request, response) => {
  if (!request.file) return response.status(400).json({ error: 'Choose an image or video first.' })
  response.json({ url: `/uploads/${request.file.filename}`, kind: request.file.mimetype.startsWith('video/') ? 'video' : 'image' })
})
app.use((error, _request, response, _next) => {
  console.error(error.message)
  response.status(error.status || (error instanceof multer.MulterError ? 400 : 500)).json({ error: error.message || 'Server error.' })
})

app.listen(port, '127.0.0.1', () => console.log(`DawaCare API listening on http://127.0.0.1:${port}`))
