import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as mockDb from './mock-db';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  public isFallbackActive = false;

  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      console.log('PostgreSQL database connected successfully via Prisma.');
    } catch (err) {
      this.isFallbackActive = true;
      console.warn('PostgreSQL unavailable. Activated in-memory operational proxy fallback:', (err as Error).message);
      this.initializeFallbackProxy();
    }
  }

  async onModuleDestroy() {
    if (!this.isFallbackActive) {
      await this.$disconnect();
    }
  }

  private initializeFallbackProxy() {
    const memoryDb: Record<string, any[]> = {
      organization: [mockDb.mockOrganization],
      location: mockDb.mockLocations,
      product: mockDb.mockProducts,
      device: mockDb.mockDevices,
      customer: mockDb.mockCustomers,
      supplier: mockDb.mockSuppliers,
      expense: mockDb.mockExpenses,
      swap: mockDb.mockSwaps,
      approvalRequest: mockDb.mockApprovalRequests,
      notification: mockDb.mockNotifications,
      salesOrder: mockDb.mockSalesOrders,
      transfer: mockDb.mockTransfers,
    };

    // Helper: fuzzy search
    const matchesQuery = (item: any, query: any): boolean => {
      if (!query || typeof query !== 'object') return true;
      for (const [key, val] of Object.entries(query)) {
        if (val && typeof val === 'object') {
          // Handle Prisma nested objects (like contains/mode)
          if ('contains' in val) {
            const fieldVal = String(item[key] || '').toLowerCase();
            const searchVal = String((val as any).contains).toLowerCase();
            if (!fieldVal.includes(searchVal)) return false;
          }
        } else if (item[key] !== val) {
          return false;
        }
      }
      return true;
    };

    // Helper: evaluate where clause
    const filterItems = (table: string, whereClause: any): any[] => {
      const items = memoryDb[table] || [];
      if (!whereClause) return items;
      
      // Simple OR handler
      if (whereClause.OR && Array.isArray(whereClause.OR)) {
        return items.filter(item => 
          whereClause.OR.some((q: any) => matchesQuery(item, q))
        );
      }
      
      return items.filter(item => matchesQuery(item, whereClause));
    };

    // Generate mock actions for each model
    const tables = Object.keys(memoryDb);
    for (const table of tables) {
      const mockModel: any = {
        findMany: async (args: any = {}) => {
          let items = filterItems(table, args.where);
          if (args.orderBy) {
            // Sort handling logic (simplified)
            items = [...items];
          }
          if (args.take) {
            items = items.slice(0, args.take);
          }
          return items;
        },
        findFirst: async (args: any = {}) => {
          const items = filterItems(table, args.where);
          return items[0] || null;
        },
        findUnique: async (args: any = {}) => {
          const items = filterItems(table, args.where);
          return items[0] || null;
        },
        create: async (args: any = {}) => {
          const newId = `${table.substring(0,3)}-${Date.now()}`;
          const newItem = {
            id: newId,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...args.data,
          };
          memoryDb[table].push(newItem);
          return newItem;
        },
        update: async (args: any = {}) => {
          const items = filterItems(table, args.where);
          if (items[0]) {
            Object.assign(items[0], args.data);
            items[0].updatedAt = new Date();
            return items[0];
          }
          throw new Error(`Record to update not found in mock ${table}`);
        },
        updateMany: async (args: any = {}) => {
          const items = filterItems(table, args.where);
          items.forEach(item => {
            Object.assign(item, args.data);
            item.updatedAt = new Date();
          });
          return { count: items.length };
        },
        delete: async (args: any = {}) => {
          const items = filterItems(table, args.where);
          if (items[0]) {
            memoryDb[table] = memoryDb[table].filter(i => i.id !== items[0].id);
            return items[0];
          }
          throw new Error(`Record to delete not found in mock ${table}`);
        },
        count: async (args: any = {}) => {
          const items = filterItems(table, args.where);
          return items.length;
        },
      };

      // Assign the proxy to the class instance dynamically
      Object.defineProperty(this, table, {
        value: mockModel,
        writable: true,
        configurable: true,
      });
    }
  }
}
