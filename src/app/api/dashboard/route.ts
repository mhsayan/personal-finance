import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month');
    const year = searchParams.get('year');

    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    // Total balance across all accounts
    const accounts = await db.account.findMany();
    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);

    // Monthly transactions
    const startDate = new Date(targetYear, targetMonth - 1, 1);
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);

    const transactions = await db.transaction.findMany({
      where: {
        date: { gte: startDate, lte: endDate },
      },
      include: {
        category: true,
        account: true,
      },
    });

    const totalIncome = transactions
      .filter((t) => t.type === 'INCOME')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = transactions
      .filter((t) => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);

    // Expenses by category
    const expensesByCategory = transactions
      .filter((t) => t.type === 'EXPENSE')
      .reduce((acc, t) => {
        const key = t.categoryId;
        if (!acc[key]) {
          acc[key] = {
            categoryId: t.categoryId,
            categoryName: t.category.name,
            categoryColor: t.category.color,
            total: 0,
          };
        }
        acc[key].total += t.amount;
        return acc;
      }, {} as Record<string, { categoryId: string; categoryName: string; categoryColor: string; total: number }>);

    // Daily spending for the month (for trend chart)
    const dailySpending: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'EXPENSE')
      .forEach((t) => {
        const day = new Date(t.date).getDate().toString();
        dailySpending[day] = (dailySpending[day] || 0) + t.amount;
      });

    // Last 6 months trend
    const sixMonthsAgo = new Date(targetYear, targetMonth - 7, 1);
    const allRecentTransactions = await db.transaction.findMany({
      where: {
        date: { gte: sixMonthsAgo, lte: endDate },
      },
    });

    const monthlyTrend: { month: string; income: number; expense: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const mDate = new Date(targetYear, targetMonth - 1 - i, 1);
      const mStart = new Date(mDate.getFullYear(), mDate.getMonth(), 1);
      const mEnd = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0, 23, 59, 59);

      const monthIncome = allRecentTransactions
        .filter((t) => t.type === 'INCOME' && new Date(t.date) >= mStart && new Date(t.date) <= mEnd)
        .reduce((sum, t) => sum + t.amount, 0);

      const monthExpense = allRecentTransactions
        .filter((t) => t.type === 'EXPENSE' && new Date(t.date) >= mStart && new Date(t.date) <= mEnd)
        .reduce((sum, t) => sum + t.amount, 0);

      monthlyTrend.push({
        month: mDate.toLocaleString('default', { month: 'short' }),
        income: monthIncome / 100,
        expense: monthExpense / 100,
      });
    }

    // Budget progress
    const budgets = await db.budget.findMany({
      where: { month: targetMonth, year: targetYear },
      include: { category: true },
    });

    const budgetProgress = budgets.map((b) => {
      const spent = transactions
        .filter((t) => t.type === 'EXPENSE' && t.categoryId === b.categoryId)
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        ...b,
        amount: b.amount / 100,
        spent: spent / 100,
        percentage: b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0,
      };
    });

    // Goals progress
    const goals = await db.goal.findMany();

    // Previous month data for comparison
    const prevStartDate = new Date(targetYear, targetMonth - 2, 1);
    const prevEndDate = new Date(targetYear, targetMonth - 1, 0, 23, 59, 59);

    const prevTransactions = await db.transaction.findMany({
      where: {
        date: { gte: prevStartDate, lte: prevEndDate },
      },
    });

    const prevIncome = prevTransactions
      .filter((t) => t.type === 'INCOME')
      .reduce((sum, t) => sum + t.amount, 0);

    const prevExpenses = prevTransactions
      .filter((t) => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);

    // Financial health score calculation (0-100)
    const netSavings = totalIncome - totalExpenses;
    const savingsRatio = totalIncome > 0 ? netSavings / totalIncome : 0;
    const budgetAdherence = budgetProgress.length > 0
      ? budgetProgress.filter(b => b.percentage <= 100).length / budgetProgress.length
      : 1;
    const goalProgress = goals.length > 0
      ? goals.reduce((sum, g) => sum + (g.targetAmount > 0 ? Math.min(g.currentAmount / g.targetAmount, 1) : 0), 0) / goals.length
      : 0.5;

    const healthScore = Math.round(
      (Math.max(savingsRatio, 0) * 0.4 + budgetAdherence * 0.35 + goalProgress * 0.25) * 100
    );

    // Account breakdown
    const accountBreakdown = accounts.map((acc) => ({
      id: acc.id,
      name: acc.name,
      type: acc.type,
      balance: acc.balance / 100,
      color: acc.color,
    }));

    return NextResponse.json({
      totalBalance: totalBalance / 100,
      totalIncome: totalIncome / 100,
      totalExpenses: totalExpenses / 100,
      netSavings: netSavings / 100,
      transactionCount: transactions.length,
      expensesByCategory: Object.values(expensesByCategory).map(c => ({ ...c, total: c.total / 100 })),
      dailySpending: Object.fromEntries(Object.entries(dailySpending).map(([k, v]) => [k, v / 100])),
      monthlyTrend,
      budgetProgress,
      goals: goals.map(g => ({ ...g, targetAmount: g.targetAmount / 100, currentAmount: g.currentAmount / 100 })),
      accountBreakdown,
      previousMonth: {
        income: prevIncome / 100,
        expenses: prevExpenses / 100,
      },
      incomeChange: prevIncome > 0 ? Math.round(((totalIncome - prevIncome) / prevIncome) * 100) : 0,
      expenseChange: prevExpenses > 0 ? Math.round(((totalExpenses - prevExpenses) / prevExpenses) * 100) : 0,
      healthScore,
      targetMonth,
      targetYear,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
