import { auditEvents, initialCases, initialOrders, initialPharmacies, initialRiders } from './medicine.js'

export const demoOrderSteps = [
  { label: 'Request sent', description: 'Shared with the pharmacy network' },
  { label: 'Pharmacy confirmed', description: 'Availability and price confirmed' },
  { label: 'Rider pickup', description: 'A rider collects the sealed order' },
  { label: 'Delivery handoff', description: 'Customer delivery code verified' },
]

export function getOrderStepIndex(status) {
  if (status === 'Cancelled') return -1
  if (status === 'Awaiting pharmacy') return 0
  if (status === 'Awaiting customer' || status === 'At pharmacy') return 1
  if (status === 'Awaiting rider' || status === 'Rider assigned' || status === 'Picked up') return 2
  if (status === 'On the way') return 3
  if (status === 'Delivered') return demoOrderSteps.length
  return 0
}

export function getDemoOtp(order) {
  return order.demoOtp || order.id.replace(/\D/g, '').slice(-4)
}

export function createDemoAuditEvent(actor, action, type) {
  return {
    time: new Intl.DateTimeFormat('en-PK', { hour: 'numeric', minute: '2-digit' }).format(new Date()),
    actor,
    action,
    type,
  }
}

export function createInitialWorkflow() {
  const lastOrderNumber = Math.max(...initialOrders.map((order) => Number(order.id.replace(/\D/g, ''))))
  return {
    version: 1,
    orders: initialOrders,
    pharmacies: initialPharmacies,
    riders: initialRiders,
    cases: initialCases,
    auditEvents,
    nextOrderNumber: lastOrderNumber + 1,
  }
}
