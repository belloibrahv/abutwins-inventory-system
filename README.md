# Abu Twins Softskills Investment — Inventory & Operations Platform

Production-grade, offline-first serialized inventory and operations management platform designed for physical electronic devices (smartphones, laptops, gadgets) tracked by IMEI 1, IMEI 2, Serial Number, SKU, and Warehouse Hubs.

---

## 1. Brand Aesthetics & Design System

- **Primary Brand Blue / Indigo**: `#2B44A8` (Dark: `#1E317D`)
- **Accent Brand Olive**: `#78A329` (Highlight & In-Stock indicator)
- **Neutral Light (Cream)**: `#F3EFE6`
- **Typography**: Poppins (Headings & Brand) + Inter (Data & Numbers)
- **Monogram & Wordmark**: Vectorized SVG based on physical store signage.

---

## 2. Core Architecture

- **Frontend**: Next.js 15 (App Router), React, Tailwind CSS, Lucide icons, TanStack Table & Query, Zustand.
- **Offline Engine**: Dexie.js (IndexedDB) with monotonic client operation sequence (`OFF-LAG-YYYYMMDD-XXXXXX`), automatic sync worker, idempotency check, and conflict detection studio.
- **Backend API**: NestJS Modular Monolith with Swagger OpenAPI (`/api/v1`), JWT authentication, and structured responses.
- **Database Schema**: PostgreSQL with Prisma ORM (`packages/database`).
- **Validation**: Shared Zod schemas & Luhn checksum algorithm (`packages/validation`).

---

## 3. Key Operational Workflows

1. **Serialized Device Registry**: Exact IMEI 1, IMEI 2, and Serial Number tracking with immutable chronological movement timeline.
2. **Rapid Stock Intake (GRN)**: High-speed multi-device scanner with instant Luhn verification and collision guard.
3. **Inter-Location Transfers**: Origin dispatch, in-transit state, destination arrival scanning, and automated discrepancy reporting.
4. **Sales & Allocation (POS)**: Scan-to-allocate device validation, customer linkage, and instant dispatch receipt.
5. **Returns & RMA Fraud Protection**: Scanned return IMEI compared against original sale invoice with mandatory supervisor override for discrepancies (`RETURN_DEVICE_MISMATCH`).
6. **Technical Workshop & Quality Control**: Repair ticket diagnosis, parts replacement tracking, and QC pass/fail restock transition.
7. **Inventory Balances & Cycle Count**: Physical stock audit cycle comparing counted IMEIs vs expected on-shelf units with variance reporting.
8. **Offline Synchronization & Conflict Studio**: Full operations when offline with background cloud sync and conflict resolution tools.

---

## 4. Getting Started

### Development
```bash
# Install dependencies across monorepo
npm install

# Run automated validation & Luhn tests
node --experimental-strip-types tests/validation.test.ts

# Start Next.js Frontend
npm run dev --workspace=@abutwins/web

# Start NestJS API Backend
npm run start:dev --workspace=@abutwins/api
```

### Access URLs
- **Web Platform**: `http://localhost:3000`
- **API Backend**: `http://localhost:4000/api/v1`
- **Swagger Documentation**: `http://localhost:4000/api/docs`
