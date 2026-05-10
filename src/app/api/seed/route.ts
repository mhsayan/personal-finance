import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

const defaultCategories = [
  // Expense categories
  { name: 'Food & Dining', icon: 'utensils', color: '#ef4444', type: 'EXPENSE' },
  { name: 'Transportation', icon: 'car', color: '#f97316', type: 'EXPENSE' },
  { name: 'Shopping', icon: 'shopping-bag', color: '#eab308', type: 'EXPENSE' },
  { name: 'Entertainment', icon: 'film', color: '#84cc16', type: 'EXPENSE' },
  { name: 'Bills & Utilities', icon: 'zap', color: '#22c55e', type: 'EXPENSE' },
  { name: 'Healthcare', icon: 'heart-pulse', color: '#14b8a6', type: 'EXPENSE' },
  { name: 'Education', icon: 'graduation-cap', color: '#06b6d4', type: 'EXPENSE' },
  { name: 'Rent & Housing', icon: 'home', color: '#0ea5e9', type: 'EXPENSE' },
  { name: 'Insurance', icon: 'shield', color: '#8b5cf6', type: 'EXPENSE' },
  { name: 'Subscriptions', icon: 'repeat', color: '#d946ef', type: 'EXPENSE' },
  { name: 'Personal Care', icon: 'sparkles', color: '#ec4899', type: 'EXPENSE' },
  { name: 'Other Expenses', icon: 'receipt', color: '#6b7280', type: 'EXPENSE' },
  // Income categories
  { name: 'Salary', icon: 'briefcase', color: '#10b981', type: 'INCOME' },
  { name: 'Freelance', icon: 'laptop', color: '#06b6d4', type: 'INCOME' },
  { name: 'Investments', icon: 'trending-up', color: '#8b5cf6', type: 'INCOME' },
  { name: 'Gifts', icon: 'gift', color: '#f97316', type: 'INCOME' },
  { name: 'Other Income', icon: 'wallet', color: '#6b7280', type: 'INCOME' },
];

const defaultAccounts = [
  { name: 'Main Bank Account', type: 'BANK', balance: 0, color: '#10b981', icon: 'landmark' },
  { name: 'Cash', type: 'CASH', balance: 0, color: '#eab308', icon: 'banknote' },
  { name: 'Credit Card', type: 'CREDIT_CARD', balance: 0, color: '#ef4444', icon: 'credit-card' },
];

export async function POST() {
  try {
    // Seed categories
    for (const cat of defaultCategories) {
      const existing = await db.category.findFirst({ where: { name: cat.name } });
      if (!existing) {
        await db.category.create({ data: cat });
      }
    }

    // Seed accounts
    for (const acc of defaultAccounts) {
      const existing = await db.account.findFirst({ where: { name: acc.name } });
      if (!existing) {
        await db.account.create({ data: acc });
      }
    }

    return NextResponse.json({ success: true, message: 'Database seeded successfully' });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ error: 'Failed to seed database' }, { status: 500 });
  }
}
