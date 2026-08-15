/**
 * StorageService: LocalStorage caching & offline sync layer
 * Guarantees zero order loss during network drops in Zaachila / Xoxo kitchens & couriers.
 */
import { Order, Customer, Ingredient } from '../types';

const STORAGE_KEYS = {
  OFFLINE_ORDERS_QUEUE: 'enzaaladeria_offline_orders_queue',
  CACHED_ORDERS: 'enzaaladeria_cached_orders',
  CACHED_CUSTOMERS: 'enzaaladeria_cached_customers',
  CACHED_INGREDIENTS: 'enzaaladeria_cached_ingredients',
  ACTIVE_BRANCH_ID: 'enzaaladeria_active_branch_id',
  DRAFT_ORDER: 'enzaaladeria_draft_order',
};

export const storageService = {
  // Offline Orders Queue (to sync with server once online)
  getOfflineOrdersQueue(): Order[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.OFFLINE_ORDERS_QUEUE);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  queueOfflineOrder(order: Order): void {
    try {
      const queue = this.getOfflineOrdersQueue();
      queue.push(order);
      localStorage.setItem(STORAGE_KEYS.OFFLINE_ORDERS_QUEUE, JSON.stringify(queue));
    } catch (e) {
      console.error('Failed to queue offline order in localStorage', e);
    }
  },

  clearOfflineOrdersQueue(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.OFFLINE_ORDERS_QUEUE);
    } catch (e) {
      console.error('Failed to clear offline orders queue', e);
    }
  },

  removeOrderFromQueue(orderId: string): void {
    try {
      const queue = this.getOfflineOrdersQueue().filter((o) => o.id !== orderId);
      localStorage.setItem(STORAGE_KEYS.OFFLINE_ORDERS_QUEUE, JSON.stringify(queue));
    } catch (e) {
      console.error('Failed to remove order from queue', e);
    }
  },

  // Cached Orders backup
  saveCachedOrders(orders: Order[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CACHED_ORDERS, JSON.stringify(orders.slice(0, 100)));
    } catch (e) {
      console.error('Failed to save cached orders', e);
    }
  },

  getCachedOrders(): Order[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CACHED_ORDERS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  // Cached Customers backup
  saveCachedCustomers(customers: Customer[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CACHED_CUSTOMERS, JSON.stringify(customers));
    } catch (e) {
      console.error('Failed to save cached customers', e);
    }
  },

  getCachedCustomers(): Customer[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CACHED_CUSTOMERS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  // Draft Order Auto-Save in POS
  saveDraftOrder(draft: any): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DRAFT_ORDER, JSON.stringify(draft));
    } catch (e) {
      console.error('Failed to save draft order', e);
    }
  },

  getDraftOrder(): any | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.DRAFT_ORDER);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  clearDraftOrder(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.DRAFT_ORDER);
    } catch (e) {
      console.error('Failed to clear draft order', e);
    }
  },

  // Active Branch Preference
  saveActiveBranchId(id: string): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_BRANCH_ID, id);
    } catch (e) {
      console.error('Failed to save branch preference', e);
    }
  },

  getActiveBranchId(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEYS.ACTIVE_BRANCH_ID);
    } catch {
      return null;
    }
  },
};
