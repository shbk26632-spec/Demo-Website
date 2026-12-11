export const categories = ['All items', 'Everyday relief', 'First aid', 'Personal care', 'Wellness']

export const products = [
  { id: 'pain-relief', medicineId: 'paracetamol', name: 'Paracetamol tablets', detail: '500 mg · 20 tablets', category: 'Everyday relief', price: 145, note: 'OTC example', color: 'mint', initials: 'P', shape: 'bottle' },
  { id: 'ibuprofen', medicineId: 'ibuprofen', name: 'Ibuprofen tablets', detail: '200 mg · 10 tablets', category: 'Everyday relief', price: 220, note: 'OTC example', color: 'orange', initials: 'I', shape: 'bottle' },
  { id: 'cetirizine', medicineId: 'cetirizine', name: 'Cetirizine tablets', detail: '10 mg · 10 tablets', category: 'Everyday relief', price: 140, note: 'OTC example', color: 'lilac', initials: 'C', shape: 'bottle' },
  { id: 'bandages', name: 'Assorted bandages', detail: 'Flexible fabric · 20 strips', category: 'First aid', price: 240, note: 'Everyday first aid', color: 'peach', initials: '+', shape: 'box' },
  { id: 'vitamin-c', medicineId: 'vitamin-c', name: 'Vitamin C tablets', detail: '500 mg · 30 tablets', category: 'Wellness', price: 190, note: 'OTC example', color: 'yellow', initials: 'C', shape: 'bottle' },
  { id: 'hand-sanitizer', name: 'Hand sanitizer', detail: '70% alcohol · 100 ml', category: 'Personal care', price: 195, note: 'Personal care', color: 'blue', initials: 'S', shape: 'bottle' },
  { id: 'thermometer', name: 'Digital thermometer', detail: 'Fast-read · 1 piece', category: 'First aid', price: 890, note: 'Home essentials', color: 'lilac', initials: '°', shape: 'device' },
  { id: 'oral-rehydration', medicineId: 'ors', name: 'Oral rehydration salts', detail: 'Single sachet · assorted', category: 'Everyday relief', price: 50, note: 'OTC example', color: 'green', initials: 'ORS', shape: 'sachet' },
  { id: 'tissues', name: 'Pocket tissues', detail: 'Soft pack · 10 sheets', category: 'Personal care', price: 60, note: 'Personal care', color: 'pink', initials: 'soft', shape: 'box' },
  { id: 'multivitamin', name: 'Daily multivitamin', detail: '30 tablets · adult', category: 'Wellness', price: 680, note: 'OTC example', color: 'orange', initials: '＋', shape: 'bottle' },
]

export const nearbyPharmacies = [
  { id: 'wellcare', name: 'Wellcare Pharmacy', area: 'Gulberg III', distance: '0.8 km', eta: '25–35 min', status: 'Open now', initials: 'W', tone: 'green' },
  { id: 'citymed', name: 'CityMed Pharmacy', area: 'Main Market', distance: '1.4 km', eta: '30–40 min', status: 'Open now', initials: 'C', tone: 'blue' },
  { id: 'healthplus', name: 'HealthPlus Chemist', area: 'Liberty Market', distance: '1.9 km', eta: '35–45 min', status: 'Open now', initials: 'H', tone: 'peach' },
]

export const medicineDirectory = [
  {
    id: 'paracetamol',
    name: 'Paracetamol',
    salt: 'Paracetamol (acetaminophen)',
    strength: '500 mg · tablet',
    category: 'Everyday relief',
    searchTerms: ['paracetamol', 'acetaminophen', 'panadol', 'calpol'],
    offers: [
      { brand: 'Panadol', pharmacyId: 'wellcare', price: 260, pack: '20 tablets' },
      { brand: 'Calpol', pharmacyId: 'citymed', price: 225, pack: '20 tablets' },
      { brand: 'Generic paracetamol', pharmacyId: 'healthplus', price: 145, pack: '20 tablets' },
    ],
  },
  {
    id: 'ibuprofen',
    name: 'Ibuprofen',
    salt: 'Ibuprofen',
    strength: '200 mg · tablet',
    category: 'Everyday relief',
    searchTerms: ['ibuprofen', 'brufen', 'ibugesic'],
    offers: [
      { brand: 'Brufen', pharmacyId: 'wellcare', price: 390, pack: '10 tablets' },
      { brand: 'Ibugesic', pharmacyId: 'citymed', price: 350, pack: '10 tablets' },
      { brand: 'Generic ibuprofen', pharmacyId: 'healthplus', price: 220, pack: '10 tablets' },
    ],
  },
  {
    id: 'cetirizine',
    name: 'Cetirizine',
    salt: 'Cetirizine hydrochloride',
    strength: '10 mg · tablet',
    category: 'Everyday relief',
    searchTerms: ['cetirizine', 'rigix', 'zyrtec'],
    offers: [
      { brand: 'Rigix', pharmacyId: 'wellcare', price: 220, pack: '10 tablets' },
      { brand: 'Zyrtec', pharmacyId: 'citymed', price: 310, pack: '10 tablets' },
      { brand: 'Generic cetirizine', pharmacyId: 'healthplus', price: 140, pack: '10 tablets' },
    ],
  },
  {
    id: 'ors',
    name: 'Oral rehydration salts',
    salt: 'Oral Rehydration Salts (ORS)',
    strength: 'Single sachet',
    category: 'Everyday relief',
    searchTerms: ['ors', 'oral rehydration salts', 'electral'],
    offers: [
      { brand: 'Electral', pharmacyId: 'wellcare', price: 75, pack: '1 sachet' },
      { brand: 'ORS sachet', pharmacyId: 'citymed', price: 55, pack: '1 sachet' },
      { brand: 'ORS sachet', pharmacyId: 'healthplus', price: 50, pack: '1 sachet' },
    ],
  },
  {
    id: 'vitamin-c',
    name: 'Vitamin C',
    salt: 'Ascorbic acid',
    strength: '500 mg · tablet',
    category: 'Wellness',
    searchTerms: ['vitamin c', 'ascorbic acid', 'ceevit', 'redoxon'],
    offers: [
      { brand: 'Ceevit', pharmacyId: 'wellcare', price: 240, pack: '30 tablets' },
      { brand: 'Redoxon', pharmacyId: 'citymed', price: 480, pack: '30 tablets' },
      { brand: 'Generic vitamin C', pharmacyId: 'healthplus', price: 190, pack: '30 tablets' },
    ],
  },
]

export const sampleAvailabilityLabel = 'DEMO STOCK · NOT LIVE'
export const RIDER_DELIVERY_FEE = 150

export const initialOrders = [
  { id: 'DD-1048', customer: 'Ayesha R.', area: 'Gulberg III', items: '2 items', pharmacy: 'Wellcare Pharmacy', rider: 'Bilal Ahmed', total: 620, status: 'At pharmacy', time: '10:42 AM', payment: 'Cash on delivery' },
  { id: 'DD-1047', customer: 'Hamza K.', area: 'Main Market', items: '1 item', pharmacy: 'CityMed Pharmacy', rider: 'Not assigned', total: 890, status: 'Awaiting rider', time: '10:31 AM', payment: 'Cash on delivery' },
  { id: 'DD-1046', customer: 'Sana M.', area: 'Liberty Market', items: '3 items', pharmacy: 'HealthPlus Chemist', rider: 'Omar Farooq', total: 475, status: 'On the way', time: '10:18 AM', payment: 'Cash on delivery' },
  { id: 'DD-1045', customer: 'Usman A.', area: 'Gulberg II', items: '2 items', pharmacy: 'Wellcare Pharmacy', rider: 'Zain Ali', total: 340, status: 'Delivered', time: '9:56 AM', payment: 'Cash on delivery' },
  { id: 'DD-1044', customer: 'Mariam T.', area: 'Gulberg III', items: '2 items', pharmacy: 'HealthPlus Chemist', rider: 'Omar Farooq', total: 510, status: 'On the way', time: '9:48 AM', payment: 'Cash on delivery' },
  { id: 'DD-1043', customer: 'M. Hassan', area: 'Main Market', items: '2 items', pharmacy: 'MediPoint Pharmacy', rider: 'Not assigned', total: 725, status: 'Awaiting rider', time: '9:36 AM', payment: 'Cash on delivery' },
  { id: 'DD-1042', customer: 'Sana M.', area: 'Liberty Market', items: '1 item', pharmacy: 'CityMed Pharmacy', rider: 'Bilal Ahmed', total: 185, status: 'Delivered', time: '9:20 AM', payment: 'Cash on delivery' },
  { id: 'DD-1041', customer: 'Ayesha R.', area: 'Gulberg III', items: '2 items', pharmacy: 'Wellcare Pharmacy', rider: 'Bilal Ahmed', total: 420, status: 'On the way', time: '9:05 AM', payment: 'Cash on delivery' },
  { id: 'DD-1040', customer: 'Omar T.', area: 'Gulberg II', items: '3 items', pharmacy: 'Crescent Pharmacy', rider: 'Not assigned', total: 1090, status: 'At pharmacy', time: '8:52 AM', payment: 'Cash on delivery' },
  { id: 'DD-1039', customer: 'Fatima N.', area: 'Main Market', items: '1 item', pharmacy: 'Care Corner Pharmacy', rider: 'Adeel Khan', total: 260, status: 'Delivered', time: '8:38 AM', payment: 'Cash on delivery' },
]

export const initialPharmacies = [
  { id: 'PH-021', name: 'Wellcare Pharmacy', area: 'Gulberg III', license: 'LHR-PH-20481', expiry: '18 Aug 2027', status: 'Verified', orders: 128, rating: '4.9' },
  { id: 'PH-022', name: 'CityMed Pharmacy', area: 'Main Market', license: 'LHR-PH-19837', expiry: '02 Dec 2025', status: 'Review due', orders: 86, rating: '4.8' },
  { id: 'PH-023', name: 'HealthPlus Chemist', area: 'Liberty Market', license: 'Pending review', expiry: '—', status: 'Pending', orders: 0, rating: '—' },
  { id: 'PH-024', name: 'Care Corner Pharmacy', area: 'Gulberg II', license: 'LHR-PH-22704', expiry: '14 Mar 2027', status: 'Verified', orders: 42, rating: '4.7' },
  { id: 'PH-025', name: 'MediPoint Pharmacy', area: 'Main Market', license: 'LHR-PH-23190', expiry: '20 Nov 2026', status: 'Review due', orders: 59, rating: '4.6' },
  { id: 'PH-026', name: 'Crescent Pharmacy', area: 'Gulberg II', license: 'LHR-PH-23912', expiry: '05 May 2028', status: 'Verified', orders: 76, rating: '4.8' },
]

export const initialRiders = [
  { id: 'RD-031', name: 'Bilal Ahmed', area: 'Gulberg III', status: 'On delivery', deliveries: 214, rating: '4.9', deliveryFee: RIDER_DELIVERY_FEE, earnings: 0 },
  { id: 'RD-032', name: 'Omar Farooq', area: 'Liberty Market', status: 'On delivery', deliveries: 176, rating: '4.8', deliveryFee: RIDER_DELIVERY_FEE, earnings: 0 },
  { id: 'RD-033', name: 'Zain Ali', area: 'Gulberg II', status: 'Available', deliveries: 98, rating: '4.9', deliveryFee: RIDER_DELIVERY_FEE, earnings: 0 },
  { id: 'RD-034', name: 'Haris Mahmood', area: 'Main Market', status: 'Offline', deliveries: 132, rating: '4.7', deliveryFee: RIDER_DELIVERY_FEE, earnings: 0 },
  { id: 'RD-035', name: 'Adeel Khan', area: 'Main Market', status: 'Available', deliveries: 84, rating: '4.8', deliveryFee: RIDER_DELIVERY_FEE, earnings: 0 },
  { id: 'RD-036', name: 'Noman Sheikh', area: 'Gulberg III', status: 'Offline', deliveries: 61, rating: '4.6', deliveryFee: RIDER_DELIVERY_FEE, earnings: 0 },
]

export const initialCases = [
  { id: 'CS-0082', type: 'Late delivery', customer: 'Ayesha R.', order: 'DD-1041', priority: 'Normal', status: 'Open', age: '18 min ago' },
  { id: 'CS-0081', type: 'Price mismatch', customer: 'M. Hassan', order: 'DD-1043', priority: 'Review', status: 'In review', age: '42 min ago' },
  { id: 'CS-0080', type: 'Order update', customer: 'Sana M.', order: 'DD-1042', priority: 'Normal', status: 'Resolved', age: '1 hr ago' },
  { id: 'CS-0083', type: 'Availability query', customer: 'Omar T.', order: 'DD-1040', priority: 'Normal', status: 'Open', age: '26 min ago' },
  { id: 'CS-0084', type: 'Delivery instructions', customer: 'Hamza K.', order: 'DD-1047', priority: 'Normal', status: 'In review', age: '54 min ago' },
  { id: 'CS-0085', type: 'Damaged packaging', customer: 'Fatima N.', order: 'DD-1039', priority: 'High', status: 'Resolved', age: '2 hr ago' },
  { id: 'CS-0086', type: 'Substitution request', customer: 'Hamza K.', order: 'DD-1047', priority: 'Review', status: 'Open', age: '11 min ago' },
]

export const auditEvents = [
  { time: '10:42 AM', actor: 'Operations team', action: 'Order DD-1048 assigned to Wellcare Pharmacy', type: 'Order' },
  { time: '10:31 AM', actor: 'System', action: 'Availability request sent to 3 nearby pharmacies for DD-1047', type: 'Dispatch' },
  { time: '10:18 AM', actor: 'Operations team', action: 'Delivery status updated for DD-1046', type: 'Delivery' },
  { time: '10:02 AM', actor: 'Operations team', action: 'Rider RD-033 marked available for the next dispatch', type: 'Rider' },
  { time: '9:56 AM', actor: 'System', action: 'Cash-on-delivery handoff recorded for DD-1045', type: 'Delivery' },
  { time: '9:40 AM', actor: 'Operations team', action: 'CityMed licence flagged for expiry review', type: 'Compliance' },
  { time: '9:22 AM', actor: 'System', action: 'Pharmacy confirmation received for DD-1043', type: 'Order' },
  { time: 'Yesterday', actor: 'Operations team', action: 'Crescent Pharmacy licence record reviewed', type: 'Compliance' },
]
