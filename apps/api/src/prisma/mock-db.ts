export const mockOrganization = {
  id: 'org-abutwins-01',
  name: 'Abu Twins Softskills Investment',
  code: 'ABUTWINS',
  primaryCurrency: 'NGN',
  timeZone: 'Africa/Lagos',
  createdAt: new Date('2025-01-15T09:00:00Z'),
};

export const mockLocations = [
  { id: 'loc-lag-wh', organizationId: 'org-abutwins-01', name: 'Lagos Main Warehouse', code: 'WH-LAG', type: 'WAREHOUSE', address: 'Plot 14 Commercial Avenue, Yaba', city: 'Lagos', state: 'Lagos', isVirtual: false, createdAt: new Date() },
  { id: 'loc-ikj-store', organizationId: 'org-abutwins-01', name: 'Ikeja Retail Store', code: 'STR-IKJ', type: 'STORE', address: 'Computer Village, Ikeja', city: 'Lagos', state: 'Lagos', isVirtual: false, createdAt: new Date() },
  { id: 'loc-abj-hub', organizationId: 'org-abutwins-01', name: 'Abuja Distribution Hub', code: 'WH-ABJ', type: 'WAREHOUSE', address: 'Wuse II, Abuja', city: 'Abuja', state: 'FCT', isVirtual: false, createdAt: new Date() },
  { id: 'loc-rep-center', organizationId: 'org-abutwins-01', name: 'Abu Twins Repair Workshop', code: 'REP-CTR', type: 'REPAIR_CENTER', address: 'Level 2, Technical Wing, Ikeja', city: 'Lagos', state: 'Lagos', isVirtual: false, createdAt: new Date() },
];

export const mockProducts = [
  { id: 'prod-iphone15pro', organizationId: 'org-abutwins-01', name: 'iPhone 15 Pro Max 256GB', sku: 'APL-IP15PM-256', barcode: '190198765432', brandName: 'Apple', defaultCostPrice: 1200000, defaultSellingPrice: 1350000 },
  { id: 'prod-s24ultra', organizationId: 'org-abutwins-01', name: 'Samsung Galaxy S24 Ultra 512GB', sku: 'SAM-S24U-512', barcode: '880609876543', brandName: 'Samsung', defaultCostPrice: 1100000, defaultSellingPrice: 1250000 },
];

export const mockDevices = [
  { id: 'dev-001', organizationId: 'org-abutwins-01', productId: 'prod-iphone15pro', productName: 'iPhone 15 Pro Max 256GB', productSku: 'APL-IP15PM-256', brandName: 'Apple', imei1: '356938112049182', serialNumber: 'DNQW1234XYZ', barcode: '190198765432', status: 'AVAILABLE', condition: 'NEW', currentLocationId: 'loc-lag-wh', currentLocationName: 'Lagos Main Warehouse', costPrice: 1200000, sellingPrice: 1350000, createdAt: new Date() },
  { id: 'dev-002', organizationId: 'org-abutwins-01', productId: 'prod-s24ultra', productName: 'Samsung Galaxy S24 Ultra 512GB', productSku: 'SAM-S24U-512', brandName: 'Samsung', imei1: '358912345678901', serialNumber: 'RV8N1234ABC', barcode: '880609876543', status: 'AT_STORE', condition: 'OPEN_BOX', currentLocationId: 'loc-ikj-store', currentLocationName: 'Ikeja Retail Store', costPrice: 1100000, sellingPrice: 1250000, createdAt: new Date() },
];

export const mockCustomers = [
  { id: 'c1', organizationId: 'org-abutwins-01', name: 'Alhaji Musa Bello', phone: '0803-456-7890', email: 'musa@email.com', address: 'Ikeja, Lagos', createdAt: new Date() },
  { id: 'c2', organizationId: 'org-abutwins-01', name: 'Mrs Chioma Okafor', phone: '0812-234-5678', email: 'chioma@email.com', address: 'Victoria Island, Lagos', createdAt: new Date() },
];

export const mockSuppliers = [
  { id: 's1', organizationId: 'org-abutwins-01', name: 'Global Tech Wholesale FZE', contactPerson: 'Mr Ahmed Al-Rashid', email: 'orders@globaltech.ae', phone: '+971-4-123-4567', address: 'Jebel Ali Free Zone, Dubai, UAE', createdAt: new Date() },
];

export const mockExpenses = [
  { id: 'exp-1', organizationId: 'org-abutwins-01', locationId: 'loc-ikj-store', referenceNumber: 'EXP-101', category: 'UTILITY', description: 'Monthly electricity bill', amount: 45000, currency: 'NGN', paymentMethod: 'TRANSFER', recordedByUserId: 'usr-001', recordedByUserName: 'Fatima Usman', approvalStatus: 'APPROVED', expenseDate: new Date() },
];

export const mockSwaps = [];
export const mockApprovalRequests = [
  {
    id: 'apr1',
    organizationId: 'org-abutwins-01',
    referenceNumber: 'APR-2026-000218',
    type: 'SELL_BELOW_MIN',
    status: 'PENDING',
    priority: 'HIGH',
    entityType: 'SALE',
    entityRef: 'SO-2026-000218',
    subject: 'Sale below minimum price',
    description: 'iPhone 15 Pro 256GB sold at ₦840,000 (min: ₦920,000).',
    requestedByUserId: 'usr-003',
    requestedByUserName: 'Fatima Usman',
    assignedToUserName: 'Branch Manager',
    createdAt: new Date(),
  },
];
export const mockNotifications = [
  {
    id: 'ntf-1',
    organizationId: 'org-abutwins-01',
    userId: 'usr-001',
    type: 'APPROVAL_REQUEST',
    title: 'Approval needed',
    body: 'Sale below minimum price — ₦840,000',
    icon: 'approval',
    isRead: false,
    createdAt: new Date(),
  },
];
export const mockSalesOrders = [];
export const mockTransfers = [];
