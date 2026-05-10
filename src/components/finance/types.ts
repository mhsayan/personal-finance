export type AccountType = 'BANK' | 'CASH' | 'CREDIT_CARD';
export type TransactionType = 'INCOME' | 'EXPENSE';
export type CategoryType = 'INCOME' | 'EXPENSE';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
  _count?: { transactions: number };
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
  createdAt: string;
}

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  description: string;
  notes?: string;
  date: string;
  accountId: string;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
  account: Account;
  category: Category;
}

export interface Transfer {
  id: string;
  amount: number;
  description: string;
  date: string;
  fromAccountId: string;
  toAccountId: string;
  createdAt: string;
  fromAccount: Account;
  toAccount: Account;
}

export interface Budget {
  id: string;
  amount: number;
  month: number;
  year: number;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
  category: Category;
  spent?: number;
  percentage?: number;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string | null;
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  totalBalance: number;
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
  transactionCount: number;
  expensesByCategory: {
    categoryId: string;
    categoryName: string;
    categoryColor: string;
    total: number;
  }[];
  dailySpending: Record<string, number>;
  monthlyTrend: {
    month: string;
    income: number;
    expense: number;
  }[];
  budgetProgress: (Budget & { spent: number; percentage: number })[];
  goals: Goal[];
  accountBreakdown: {
    id: string;
    name: string;
    type: string;
    balance: number;
    color: string;
  }[];
  previousMonth: {
    income: number;
    expenses: number;
  };
  incomeChange: number;
  expenseChange: number;
  healthScore: number;
  targetMonth: number;
  targetYear: number;
}

export interface RecurringTransaction {
  id: string;
  amount: number;
  type: TransactionType;
  description: string;
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  startDate: string;
  endDate: string | null;
  lastRunAt: string | null;
  nextRunAt: string | null;
  accountId: string;
  categoryId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  account: Account;
  category: Category;
}

export interface ImportResult {
  accounts: number;
  transactions: number;
  categories: number;
  budgets: number;
  goals: number;
  recurring: number;
  errors: string[];
}

export type ViewType = 'dashboard' | 'transactions' | 'accounts' | 'transfers' | 'budgets' | 'goals' | 'categories' | 'summary' | 'recurring';
