import { Branch, Customer, DishRecipe, Ingredient, Order, OrderStatus } from '../types';

export const api = {
  // Branches
  async getBranches(): Promise<Branch[]> {
    const res = await fetch('/api/branches');
    if (!res.ok) throw new Error('Failed to fetch branches');
    return res.json();
  },

  // Customers
  async getCustomers(): Promise<Customer[]> {
    const res = await fetch('/api/customers');
    if (!res.ok) throw new Error('Failed to fetch customers');
    return res.json();
  },

  async createCustomer(customer: Partial<Customer>): Promise<Customer> {
    const res = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customer),
    });
    if (!res.ok) throw new Error('Failed to create customer');
    return res.json();
  },

  async updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer> {
    const res = await fetch(`/api/customers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update customer');
    return res.json();
  },

  // Recipes & Menu
  async getRecipes(): Promise<DishRecipe[]> {
    const res = await fetch('/api/recipes');
    if (!res.ok) throw new Error('Failed to fetch recipes');
    return res.json();
  },

  async createRecipe(recipe: Partial<DishRecipe>): Promise<DishRecipe> {
    const res = await fetch('/api/recipes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(recipe),
    });
    if (!res.ok) throw new Error('Failed to create recipe');
    return res.json();
  },

  async updateRecipe(id: string, updates: Partial<DishRecipe>): Promise<DishRecipe> {
    const res = await fetch(`/api/recipes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update recipe');
    return res.json();
  },

  async deleteRecipe(id: string): Promise<{ success: boolean; id: string }> {
    const res = await fetch(`/api/recipes/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete recipe');
    return res.json();
  },

  // Ingredients & Inventory
  async getIngredients(): Promise<Ingredient[]> {
    const res = await fetch('/api/ingredients');
    if (!res.ok) throw new Error('Failed to fetch ingredients');
    return res.json();
  },

  async updateIngredient(id: string, updates: Partial<Ingredient>): Promise<Ingredient> {
    const res = await fetch(`/api/ingredients/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update ingredient');
    return res.json();
  },

  async adjustStock(ingredientId: string, deltaAmount?: number, newStock?: number, reason?: string): Promise<Ingredient> {
    const res = await fetch('/api/inventory/adjust', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ingredientId, deltaAmount, newStock, reason }),
    });
    if (!res.ok) throw new Error('Failed to adjust stock');
    return res.json();
  },

  // Orders
  async getOrders(branchId?: string, status?: string): Promise<Order[]> {
    const params = new URLSearchParams();
    if (branchId) params.append('branchId', branchId);
    if (status) params.append('status', status);
    const res = await fetch(`/api/orders?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch orders');
    return res.json();
  },

  async createOrder(order: Partial<Order>): Promise<Order> {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
    if (!res.ok) throw new Error('Failed to create order');
    return res.json();
  },

  async updateOrderStatus(id: string, status: OrderStatus, driverName?: string, driverPhone?: string, note?: string): Promise<Order> {
    const res = await fetch(`/api/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, driverName, driverPhone, note }),
    });
    if (!res.ok) throw new Error('Failed to update order status');
    return res.json();
  },

  async updateOrderPayment(id: string, status: 'pendiente' | 'pagado', paidAmount?: number, change?: number): Promise<Order> {
    const res = await fetch(`/api/orders/${id}/payment`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, paidAmount, change }),
    });
    if (!res.ok) throw new Error('Failed to update payment');
    return res.json();
  },

  // Geocoding
  async searchAddress(query: string): Promise<any[]> {
    try {
      const res = await fetch(`/api/geocode/search?q=${encodeURIComponent(query)}`);
      if (!res.ok) return [];
      return res.json();
    } catch {
      return [];
    }
  },

  async reverseGeocode(lat: number, lon: number): Promise<any> {
    try {
      const res = await fetch(`/api/geocode/reverse?lat=${lat}&lon=${lon}`);
      if (!res.ok) return null;
      return res.json();
    } catch {
      return null;
    }
  },
};

// SSE Listener hook helper
export function setupSSE(
  onEvent: (payload: { type: string; data: any }) => void,
  onOpen?: () => void,
  onError?: () => void
): () => void {
  let eventSource: EventSource | null = null;
  let reconnectTimer: any = null;

  function connect() {
    try {
      eventSource = new EventSource('/api/events');

      eventSource.onopen = () => {
        onOpen?.();
        onEvent({ type: 'SSE_STATUS', data: { connected: true } });
      };

      eventSource.onmessage = (e) => {
        try {
          const payload = JSON.parse(e.data);
          onEvent(payload);
        } catch (err) {
          console.error('Failed to parse SSE event data', err);
        }
      };

      eventSource.onerror = () => {
        onError?.();
        onEvent({ type: 'SSE_STATUS', data: { connected: false } });
        eventSource?.close();
        // Auto-reconnect after 3 seconds
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(connect, 3000);
      };
    } catch (e) {
      console.warn('SSE connection initiation failed', e);
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, 3000);
    }
  }

  connect();

  return () => {
    clearTimeout(reconnectTimer);
    if (eventSource) {
      eventSource.close();
    }
  };
}
