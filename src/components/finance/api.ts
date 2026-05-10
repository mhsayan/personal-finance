import {
  Account,
  Category,
  Transaction,
  Transfer,
  Budget,
  Goal,
  DashboardData,
  RecurringTransaction,
  ImportResult,
} from './types';

const API_BASE = '/api';

async function fetchAPI<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  // Accounts
  getAccounts: () => fetchAPI<Account[]>('/accounts'),
  createAccount: (data: Partial<Account>) =>
    fetchAPI<Account>('/accounts', { method: 'POST', body: JSON.stringify(data) }),
  updateAccount: (data: Partial<Account> & { id: string }) =>
    fetchAPI<Account>('/accounts', { method: 'PUT', body: JSON.stringify(data) }),
  deleteAccount: (id: string) =>
    fetchAPI<{ success: boolean }>(`/accounts?id=${id}`, { method: 'DELETE' }),

  // Transactions
  getTransactions: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchAPI<Transaction[]>(`/transactions${query}`);
  },
  createTransaction: (data: Partial<Transaction>) =>
    fetchAPI<Transaction>('/transactions', { method: 'POST', body: JSON.stringify(data) }),
  updateTransaction: (data: Partial<Transaction> & { id: string }) =>
    fetchAPI<Transaction>('/transactions', { method: 'PUT', body: JSON.stringify(data) }),
  deleteTransaction: (id: string) =>
    fetchAPI<{ success: boolean }>(`/transactions?id=${id}`, { method: 'DELETE' }),

  // Transfers
  getTransfers: () => fetchAPI<Transfer[]>('/transfers'),
  createTransfer: (data: Partial<Transfer>) =>
    fetchAPI<Transfer>('/transfers', { method: 'POST', body: JSON.stringify(data) }),
  updateTransfer: (data: Partial<Transfer> & { id: string }) =>
    fetchAPI<Transfer>('/transfers', { method: 'PUT', body: JSON.stringify(data) }),
  deleteTransfer: (id: string) =>
    fetchAPI<{ success: boolean }>(`/transfers?id=${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: () => fetchAPI<Category[]>('/categories'),
  createCategory: (data: Partial<Category>) =>
    fetchAPI<Category>('/categories', { method: 'POST', body: JSON.stringify(data) }),
  deleteCategory: (id: string) =>
    fetchAPI<{ success: boolean }>(`/categories?id=${id}`, { method: 'DELETE' }),

  // Budgets
  getBudgets: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchAPI<Budget[]>(`/budgets${query}`);
  },
  createBudget: (data: Partial<Budget>) =>
    fetchAPI<Budget>('/budgets', { method: 'POST', body: JSON.stringify(data) }),
  deleteBudget: (id: string) =>
    fetchAPI<{ success: boolean }>(`/budgets?id=${id}`, { method: 'DELETE' }),

  // Goals
  getGoals: () => fetchAPI<Goal[]>('/goals'),
  createGoal: (data: Partial<Goal>) =>
    fetchAPI<Goal>('/goals', { method: 'POST', body: JSON.stringify(data) }),
  updateGoal: (data: Partial<Goal> & { id: string }) =>
    fetchAPI<Goal>('/goals', { method: 'PUT', body: JSON.stringify(data) }),
  deleteGoal: (id: string) =>
    fetchAPI<{ success: boolean }>(`/goals?id=${id}`, { method: 'DELETE' }),

  // Recurring Transactions
  getRecurringTransactions: () => fetchAPI<RecurringTransaction[]>('/recurring'),
  createRecurringTransaction: (data: Partial<RecurringTransaction>) =>
    fetchAPI<RecurringTransaction>('/recurring', { method: 'POST', body: JSON.stringify(data) }),
  updateRecurringTransaction: (data: Partial<RecurringTransaction> & { id: string }) =>
    fetchAPI<RecurringTransaction>('/recurring', { method: 'PUT', body: JSON.stringify(data) }),
  deleteRecurringTransaction: (id: string) =>
    fetchAPI<{ success: boolean }>(`/recurring?id=${id}`, { method: 'DELETE' }),

  // Dashboard
  getDashboard: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchAPI<DashboardData>(`/dashboard${query}`);
  },

  // Export
  exportData: async (format: 'csv' | 'json'): Promise<void> => {
    const res = await fetch(`${API_BASE}/export?format=${format}`);
    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Export failed' }));
      throw new Error(error.error || 'Export failed');
    }
    const blob = await res.blob();
    const contentDisposition = res.headers.get('Content-Disposition') || '';
    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
    const filename = filenameMatch ? filenameMatch[1] : `finance-export.${format}`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  },

  // Import
  importData: async (data: string, format: 'csv' | 'json'): Promise<ImportResult> => {
    return fetchAPI<ImportResult>('/import', { method: 'POST', body: JSON.stringify({ data, format }) });
  },

  // Seed
  seedDatabase: () =>
    fetchAPI<{ success: boolean }>('/seed', { method: 'POST' }),
};
