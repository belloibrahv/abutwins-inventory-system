import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Abu Twins Softskills Investment master operational data...');

  // 1. Organization
  const org = await prisma.organization.upsert({
    where: { code: 'ABUTWINS' },
    update: {},
    create: {
      id: 'org-abutwins-01',
      name: 'Abu Twins Softskills Investment',
      code: 'ABUTWINS',
      primaryCurrency: 'NGN',
      timeZone: 'Africa/Lagos',
    },
  });
  console.log(`✓ Organization initialized: ${org.name}`);

  // 2. Locations
  const locations = [
    {
      id: 'loc-lag-wh',
      name: 'Lagos Main Warehouse',
      code: 'WH-LAG',
      type: 'WAREHOUSE',
      address: 'Plot 14 Commercial Avenue, Yaba',
      city: 'Lagos',
      state: 'Lagos',
    },
    {
      id: 'loc-ikj-store',
      name: 'Ikeja Retail Store',
      code: 'STR-IKJ',
      type: 'STORE',
      address: 'Computer Village, Ikeja',
      city: 'Lagos',
      state: 'Lagos',
    },
    {
      id: 'loc-abj-hub',
      name: 'Abuja Distribution Hub',
      code: 'WH-ABJ',
      type: 'WAREHOUSE',
      address: 'Wuse II, Abuja',
      city: 'Abuja',
      state: 'FCT',
    },
    {
      id: 'loc-rep-center',
      name: 'Abu Twins Repair Workshop',
      code: 'REP-CTR',
      type: 'REPAIR_CENTER',
      address: 'Level 2, Technical Wing, Ikeja',
      city: 'Lagos',
      state: 'Lagos',
    },
    {
      id: 'loc-transit',
      name: 'In-Transit / Logistics Hub',
      code: 'VIRT-TRANSIT',
      type: 'VIRTUAL',
      isVirtual: true,
      city: 'Lagos',
      state: 'Lagos',
    },
  ];

  for (const loc of locations) {
    await prisma.location.upsert({
      where: {
        organizationId_code: {
          organizationId: org.id,
          code: loc.code,
        },
      },
      update: {},
      create: {
        ...loc,
        organizationId: org.id,
      },
    });
  }
  console.log(`✓ ${locations.length} operational locations initialized.`);

  // 3. Super Admin User with Bcrypt Hashed Password
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('AbuTwinsAdmin2026!', salt);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@abutwins.ng' },
    update: { passwordHash },
    create: {
      id: 'usr-admin-01',
      organizationId: org.id,
      name: 'Alhaji Abubakar (Abu Twins Admin)',
      email: 'admin@abutwins.ng',
      passwordHash,
      role: 'SUPER_ADMIN',
      permissions: ['*'],
      assignedLocationIds: ['loc-lag-wh', 'loc-ikj-store', 'loc-abj-hub'],
    },
  });
  console.log(`✓ Super Admin created: ${admin.email} (Password: AbuTwinsAdmin2026!)`);

  // 4. Brands & Categories
  const apple = await prisma.brand.upsert({
    where: { slug: 'apple' },
    update: {},
    create: { id: 'brand-apple', name: 'Apple', slug: 'apple' },
  });

  const samsung = await prisma.brand.upsert({
    where: { slug: 'samsung' },
    update: {},
    create: { id: 'brand-samsung', name: 'Samsung', slug: 'samsung' },
  });

  const smartphones = await prisma.category.upsert({
    where: { slug: 'smartphones' },
    update: {},
    create: { id: 'cat-phones', name: 'Smartphones', slug: 'smartphones' },
  });

  const laptops = await prisma.category.upsert({
    where: { slug: 'laptops' },
    update: {},
    create: { id: 'cat-laptops', name: 'Laptops', slug: 'laptops' },
  });

  // 5. Products Catalog
  const products = [
    {
      id: 'prod-ip15pm',
      name: 'iPhone 15 Pro Max 256GB',
      slug: 'iphone-15-pro-max-256gb',
      sku: 'APL-IP15PM-256-NT',
      barcode: '195949038291',
      brandId: apple.id,
      categoryId: smartphones.id,
      defaultCostPrice: 1650000,
      defaultSellingPrice: 1850000,
      isSerialized: true,
    },
    {
      id: 'prod-ip15p',
      name: 'iPhone 15 Pro 128GB',
      slug: 'iphone-15-pro-128gb',
      sku: 'APL-IP15P-128-BT',
      barcode: '195949038154',
      brandId: apple.id,
      categoryId: smartphones.id,
      defaultCostPrice: 1350000,
      defaultSellingPrice: 1520000,
      isSerialized: true,
    },
    {
      id: 'prod-ip14',
      name: 'iPhone 14 128GB (UK-Used)',
      slug: 'iphone-14-128gb-uk-used',
      sku: 'APL-IP14-128-MID-UK',
      barcode: '194253399214',
      brandId: apple.id,
      categoryId: smartphones.id,
      defaultCostPrice: 720000,
      defaultSellingPrice: 840000,
      isSerialized: true,
    },
    {
      id: 'prod-s24u',
      name: 'Samsung Galaxy S24 Ultra 512GB',
      slug: 'samsung-s24-ultra-512gb',
      sku: 'SAM-S24U-512-TG',
      barcode: '887276801928',
      brandId: samsung.id,
      categoryId: smartphones.id,
      defaultCostPrice: 1720000,
      defaultSellingPrice: 1950000,
      isSerialized: true,
    },
    {
      id: 'prod-mbp14',
      name: 'MacBook Pro 14" M3 Pro 512GB',
      slug: 'macbook-pro-14-m3-pro-512gb',
      sku: 'APL-MBP14-M3P-SB',
      barcode: '195949129032',
      brandId: apple.id,
      categoryId: laptops.id,
      defaultCostPrice: 2450000,
      defaultSellingPrice: 2800000,
      isSerialized: true,
    },
  ];

  for (const prod of products) {
    await prisma.product.upsert({
      where: {
        organizationId_sku: {
          organizationId: org.id,
          sku: prod.sku,
        },
      },
      update: {},
      create: {
        ...prod,
        organizationId: org.id,
      },
    });
  }
  console.log(`✓ ${products.length} product catalog items registered.`);
  console.log('🎉 Abu Twins master operational database bootstrap complete!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
