const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

class ApiClient {
  private getAuthHeader(): Record<string, string> {
    if (typeof window === 'undefined') return {};
    let token = localStorage.getItem('auth_token');
    if (!token && typeof document !== 'undefined') {
      const match = document.cookie.match(/(?:^|;\s*)auth_token=([^;]+)/);
      if (match?.[1]) {
        token = decodeURIComponent(match[1]);
        localStorage.setItem('auth_token', token);
      }
    }
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private getLanguageHeader(): Record<string, string> {
    if (typeof window === 'undefined') return { 'Accept-Language': 'en' };
    const lang = localStorage.getItem('pharmacare_language') || 'en';
    return { 'Accept-Language': lang };
  }

  async request(endpoint: string, options: RequestInit = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...this.getAuthHeader(),
      ...this.getLanguageHeader(),
      ...(options.headers as Record<string, string>),
    };

    try {
      const response = await fetch(url, { ...options, headers });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Request failed' }));
        if (
          response.status === 401 &&
          typeof window !== 'undefined' &&
          !endpoint.startsWith('/auth/login') &&
          !endpoint.startsWith('/auth/register')
        ) {
          localStorage.removeItem('auth_token');
          localStorage.removeItem('user');
          document.cookie = 'auth_token=; path=/; max-age=0';
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        throw new Error(error.error || error.message || `HTTP ${response.status}`);
      }

      return response.json();
    } catch (error) {
      console.error('API Request Failed:', {
        url,
        endpoint,
        error: error instanceof Error ? error.message : 'Unknown error',
        API_BASE_URL
      });
      throw error;
    }
  }

  // Generic HTTP methods
  async get(endpoint: string) {
    return this.request(endpoint, { method: 'GET' });
  }

  async post(endpoint: string, data?: any) {
    return this.request(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put(endpoint: string, data?: any) {
    return this.request(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch(endpoint: string, data?: any) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete(endpoint: string, data?: any) {
    return this.request(endpoint, {
      method: 'DELETE',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // Auth
  async login(email: string, password: string) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token) {
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      // Set cookie for middleware
      document.cookie = `auth_token=${data.token}; path=/; max-age=${30 * 24 * 60 * 60}; SameSite=Lax`;
    }
    return data;
  }

  async register(userData: {
    email: string;
    password: string;
    fullName: string;
    pharmacyName: string;
    role: string;
  }) {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (data.token) {
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      // Set cookie for middleware
      document.cookie = `auth_token=${data.token}; path=/; max-age=${30 * 24 * 60 * 60}; SameSite=Lax`;
    }
    return data;
  }

  logout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    // Clear cookie
    document.cookie = 'auth_token=; path=/; max-age=0';
  }

  async forgotPassword(email: string) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(email: string, code: string, newPassword: string) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, newPassword }),
    });
  }

  // Medicines
  async getMedicines() {
    return this.request('/medicines');
  }

  async getNextMedicineCodes() {
    return this.request('/medicines/next-codes');
  }

  async getMedicine(id: string) {
    return this.request(`/medicines/${id}`);
  }

  async createMedicine(medicine: any) {
    return this.request('/medicines', {
      method: 'POST',
      body: JSON.stringify(medicine),
    });
  }

  async updateMedicine(id: string, medicine: any) {
    return this.request(`/medicines/${id}`, {
      method: 'PUT',
      body: JSON.stringify(medicine),
    });
  }

  async patchMedicine(id: string, updates: any) {
    return this.request(`/medicines/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteMedicine(id: string) {
    return this.request(`/medicines/${id}`, {
      method: 'DELETE',
    });
  }

  async bulkDeleteMedicines(ids: string[]) {
    return this.request('/medicines', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    });
  }

  // Dashboard
  private dashboardSummaryCache: { data: any; timestamp: number } | null = null;
  private dashboardSummaryInFlight: Promise<any> | null = null;
  private static readonly DASHBOARD_CACHE_TTL_MS = 30_000;

  getCachedDashboardSummary(): any | null {
    if (this.dashboardSummaryCache && Date.now() - this.dashboardSummaryCache.timestamp < ApiClient.DASHBOARD_CACHE_TTL_MS) {
      return this.dashboardSummaryCache.data;
    }
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('pharmacare_dashboard_summary');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Date.now() - parsed.timestamp < ApiClient.DASHBOARD_CACHE_TTL_MS) {
            this.dashboardSummaryCache = parsed;
            return parsed.data;
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    return null;
  }

  async getDashboardSummary(forceRefresh = false) {
    if (!forceRefresh && this.dashboardSummaryInFlight) {
      return this.dashboardSummaryInFlight;
    }

    this.dashboardSummaryInFlight = this.request('/dashboard/summary')
      .then((data) => {
        const entry = { data, timestamp: Date.now() };
        this.dashboardSummaryCache = entry;
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem('pharmacare_dashboard_summary', JSON.stringify(entry));
          } catch {
            // Ignore quota errors
          }
        }
        return data;
      })
      .finally(() => {
        this.dashboardSummaryInFlight = null;
      });

    return this.dashboardSummaryInFlight;
  }

  async getDashboardMetrics() {
    return this.request('/dashboard/metrics');
  }

  async getInventoryByCategory() {
    return this.request('/dashboard/inventory-by-category');
  }

  async getSalesTrend() {
    return this.request('/dashboard/sales-trend');
  }

  async getTopMedicines() {
    return this.request('/dashboard/top-medicines');
  }

  async getRecentSales() {
    return this.request('/dashboard/recent-sales');
  }

  async getExpiryAlerts() {
    return this.request('/dashboard/expiry-alerts');
  }

  // Customers
  async getCustomers() {
    const data = await this.request('/customers');
    return data.customers || []; // Extract customers array from response
  }

  async getCustomer(id: string) {
    return this.request(`/customers/${id}`);
  }

  async createCustomer(customer: any) {
    return this.request('/customers', {
      method: 'POST',
      body: JSON.stringify(customer),
    });
  }

  async updateCustomer(id: string, customer: any) {
    return this.request(`/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(customer),
    });
  }

  async deleteCustomer(id: string) {
    return this.request(`/customers/${id}`, {
      method: 'DELETE',
    });
  }

  // Suppliers
  async getSuppliers() {
    return this.request('/suppliers');
  }

  async getSupplier(id: string) {
    return this.request(`/suppliers/${id}`);
  }

  async createSupplier(supplier: any) {
    return this.request('/suppliers', {
      method: 'POST',
      body: JSON.stringify(supplier),
    });
  }

  async updateSupplier(id: string, supplier: any) {
    return this.request(`/suppliers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(supplier),
    });
  }

  async deleteSupplier(id: string) {
    return this.request(`/suppliers/${id}`, {
      method: 'DELETE',
    });
  }

  // Prescriptions
  async getPrescriptions() {
    return this.request('/prescriptions');
  }

  async getPrescription(id: string) {
    return this.request(`/prescriptions/${id}`);
  }

  async createPrescription(prescription: any) {
    return this.request('/prescriptions', {
      method: 'POST',
      body: JSON.stringify(prescription),
    });
  }

  async updatePrescription(id: string, prescription: any) {
    return this.request(`/prescriptions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(prescription),
    });
  }

  async deletePrescription(id: string) {
    return this.request(`/prescriptions/${id}`, {
      method: 'DELETE',
    });
  }

  async fillPrescription(id: string, data?: { status?: 'filled' | 'partially_filled'; saleId?: string; deductStock?: boolean }) {
    return this.request(`/prescriptions/${id}/fill`, {
      method: 'PATCH',
      body: JSON.stringify(data || {}),
    });
  }

  // Products (Non-medicine inventory)
  async getProducts() {
    return this.request('/products');
  }

  async getNextProductCodes() {
    return this.request('/products/next-codes');
  }

  async getProduct(id: string) {
    return this.request(`/products/${id}`);
  }

  async createProduct(product: any) {
    return this.request('/products', {
      method: 'POST',
      body: JSON.stringify(product),
    });
  }

  async updateProduct(id: string, product: any) {
    return this.request(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    });
  }

  async deleteProduct(id: string) {
    return this.request(`/products/${id}`, {
      method: 'DELETE',
    });
  }

  // Categories
  async getCategories(type?: 'medicine' | 'non-medicine') {
    const query = type ? `?type=${encodeURIComponent(type)}` : '';
    return this.request(`/categories${query}`);
  }

  async createCategory(category: { name: string; type: 'medicine' | 'non-medicine'; description?: string }) {
    return this.request('/categories', {
      method: 'POST',
      body: JSON.stringify(category),
    });
  }

  async updateCategory(id: string, category: { name?: string; description?: string; isActive?: boolean }) {
    return this.request(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(category),
    });
  }

  async deleteCategory(id: string) {
    return this.request(`/categories/${id}`, {
      method: 'DELETE',
    });
  }

  // Orders
  async getPendingOrders() {
    return this.request('/orders/pending');
  }

  async getOrders(filters?: { status?: string; startDate?: string; endDate?: string }) {
    const params = new URLSearchParams(filters as any);
    return this.request(`/orders?${params}`);
  }

  async getOrder(id: string) {
    return this.request(`/orders/${id}`);
  }

  async createOrder(order: any) {
    return this.request('/orders', {
      method: 'POST',
      body: JSON.stringify(order),
    });
  }

  async completeOrder(id: string, payment: any) {
    return this.request(`/orders/${id}/complete`, {
      method: 'POST',
      body: JSON.stringify(payment),
    });
  }

  async getSalesAnalytics(filters?: { startDate?: string; endDate?: string; groupBy?: string }) {
    const params = new URLSearchParams(filters as any);
    return this.request(`/orders/analytics?${params}`);
  }

  async cancelOrder(id: string) {
    return this.request(`/orders/${id}/cancel`, {
      method: 'POST',
    });
  }

  async returnOrder(id: string, reason?: string) {
    return this.request(`/orders/${id}/return`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Customer return' }),
    });
  }

  async createSampleOrders() {
    return this.request('/orders/create-sample-data', {
      method: 'POST',
    });
  }

  // Users
  async getUsers(filters?: { role?: string; status?: string; search?: string }) {
    const params = new URLSearchParams(filters as any);
    return this.request(`/users?${params}`);
  }

  async getUser(id: string) {
    return this.request(`/users/${id}`);
  }

  async createUser(user: any) {
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(user),
    });
  }

  async updateUser(id: string, user: any) {
    return this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(user),
    });
  }

  async updateUserPassword(id: string, password: string) {
    return this.request(`/users/${id}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ password }),
    });
  }

  async deleteUser(id: string) {
    return this.request(`/users/${id}`, {
      method: 'DELETE',
    });
  }

  // Notifications
  async getNotifications(params?: { read?: boolean; type?: string; category?: string; priority?: string; page?: number; limit?: number }) {
    const queryParams = new URLSearchParams();
    if (params?.read !== undefined) queryParams.append('read', String(params.read));
    if (params?.type) queryParams.append('type', params.type);
    if (params?.category) queryParams.append('category', params.category);
    if (params?.priority) queryParams.append('priority', params.priority);
    if (params?.page) queryParams.append('page', String(params.page));
    if (params?.limit) queryParams.append('limit', String(params.limit));
    
    const query = queryParams.toString();
    return this.request(`/notifications${query ? `?${query}` : ''}`);
  }

  async markNotificationAsRead(id: string) {
    return this.request(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  }

  async markAllNotificationsAsRead() {
    return this.request('/notifications/read-all', {
      method: 'PATCH',
    });
  }

  async deleteNotification(id: string) {
    return this.request(`/notifications/${id}`, {
      method: 'DELETE',
    });
  }

  async deleteAllReadNotifications() {
    return this.request('/notifications/read/all', {
      method: 'DELETE',
    });
  }

  async getNotificationStats() {
    return this.request('/notifications/stats');
  }

  // Stock Movements
  async getStockMovements(params?: { medicineId?: string; type?: string; limit?: number }) {
    const qs = new URLSearchParams();
    if (params?.medicineId) qs.set('medicineId', params.medicineId);
    if (params?.type) qs.set('type', params.type);
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return this.request(`/stock-movements${q ? `?${q}` : ''}`);
  }

  async createStockMovement(data: {
    medicineId: string;
    type: 'in' | 'out' | 'adjustment' | 'return' | 'expired' | 'damaged';
    quantity: number;
    reason: string;
    notes?: string;
  }) {
    return this.request('/stock-movements', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Purchase Orders
  async getPurchaseOrders(params?: { status?: string; supplierId?: string }) {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.supplierId) qs.set('supplierId', params.supplierId);
    const q = qs.toString();
    return this.request(`/purchase-orders${q ? `?${q}` : ''}`);
  }

  async createPurchaseOrder(data: Record<string, unknown>) {
    return this.request('/purchase-orders', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async receivePurchaseOrder(id: string, data?: Record<string, unknown>) {
    return this.request(`/purchase-orders/${id}/receive`, {
      method: 'PATCH',
      body: JSON.stringify(data || {}),
    });
  }

  // Public Storefront Content
  async getPublicContent() {
    return this.request('/public-content');
  }

  async searchPublicCatalog(q?: string, category?: string) {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category && category !== 'all') params.set('category', category);
    const qs = params.toString();
    return this.request(`/public-content/search${qs ? `?${qs}` : ''}`);
  }

  async getAdminPublicContent() {
    return this.request('/public-content/admin');
  }

  async createPublicItem(data: {
    section: 'category' | 'deal' | 'recent';
    name: string;
    description?: string;
    image: string;
    price?: number;
    originalPrice?: number;
    discount?: string;
    quantity?: string;
    sortOrder?: number;
    isActive?: boolean;
  }) {
    return this.request('/public-content', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updatePublicItem(
    id: string,
    data: Partial<{
      section: 'category' | 'deal' | 'recent';
      name: string;
      description: string;
      image: string;
      price: number;
      originalPrice: number | null;
      discount: string;
      quantity: string;
      sortOrder: number;
      isActive: boolean;
    }>
  ) {
    return this.request(`/public-content/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deletePublicItem(id: string) {
    return this.request(`/public-content/${id}`, {
      method: 'DELETE',
    });
  }

  // Settings
  async getSettings() {
    return this.request('/settings');
  }

  async updateSettings(data: Record<string, unknown>) {
    return this.request('/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Reports & Expenses
  async getReportFilters() {
    return this.request('/reports/filters');
  }

  async getReport(endpoint: string, params?: Record<string, string | number | undefined>) {
    const query = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null && v !== '') {
          query.append(k, String(v));
        }
      }
    }
    const qs = query.toString();
    return this.request(`/reports/${endpoint}${qs ? `?${qs}` : ''}`);
  }

  async createExpense(data: Record<string, unknown>) {
    return this.request('/expenses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteExpense(id: string) {
    return this.request(`/expenses/${id}`, {
      method: 'DELETE',
    });
  }

  // Batches & FEFO
  async getBatches(params?: { medicineId?: string; status?: string }) {
    const query = new URLSearchParams();
    if (params?.medicineId) query.append('medicineId', params.medicineId);
    if (params?.status) query.append('status', params.status);
    const qs = query.toString();
    return this.request(`/batches${qs ? `?${qs}` : ''}`);
  }

  async createBatch(data: Record<string, unknown>) {
    return this.request('/batches', { method: 'POST', body: JSON.stringify(data) });
  }

  async recallBatch(id: string) {
    return this.request(`/batches/${id}/recall`, { method: 'PATCH' });
  }

  // Supplier PO Payments
  async recordPurchaseOrderPayment(id: string, amount: number) {
    return this.request(`/purchase-orders/${id}/payment`, {
      method: 'PATCH',
      body: JSON.stringify({ amount }),
    });
  }

  // Cashier Shifts
  async getCurrentShift() {
    return this.request('/shifts/current');
  }

  async openShift(openingBalance: number, notes?: string) {
    return this.request('/shifts/open', {
      method: 'POST',
      body: JSON.stringify({ openingBalance, notes }),
    });
  }

  async closeShift(closingBalance: number, notes?: string) {
    return this.request('/shifts/close', {
      method: 'POST',
      body: JSON.stringify({ closingBalance, notes }),
    });
  }

  // Database Backup & Restore
  async exportDatabaseBackup() {
    return this.request('/backup/export');
  }

  async restoreDatabaseBackup(collections: Record<string, unknown[]>) {
    return this.request('/backup/restore', {
      method: 'POST',
      body: JSON.stringify({ collections }),
    });
  }
}

export const api = new ApiClient();
// Commit on 2024-06-24 at 9:57
// Commit on 2024-06-6 at 10:14
