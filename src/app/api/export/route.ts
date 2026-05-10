import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatCSV(headers: string[], rows: string[][]): string {
  const headerLine = headers.map(escapeCSV).join(',');
  const dataLines = rows.map((row) => row.map(escapeCSV).join(','));
  return [headerLine, ...dataLines].join('\n');
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'json';

    // Fetch all financial data with relations
    const [accounts, transactions, transfers, budgets, goals, categories, recurringTransactions] =
      await Promise.all([
        db.account.findMany({ orderBy: { createdAt: 'asc' } }),
        db.transaction.findMany({
          orderBy: { date: 'desc' },
          include: { account: true, category: true },
        }),
        db.transfer.findMany({
          orderBy: { date: 'desc' },
          include: { fromAccount: true, toAccount: true },
        }),
        db.budget.findMany({
          orderBy: { year: 'desc' },
          include: { category: true },
        }),
        db.goal.findMany({ orderBy: { createdAt: 'asc' } }),
        db.category.findMany({ orderBy: { name: 'asc' } }),
        db.recurringTransaction.findMany({
          orderBy: { createdAt: 'asc' },
          include: { account: true, category: true },
        }),
      ]);

    if (format === 'csv') {
      // Build CSV with multiple sections
      let csv = '';

      // Accounts section
      csv += 'ACCOUNTS\n';
      csv += formatCSV(
        ['ID', 'Name', 'Type', 'Balance', 'Color', 'Icon', 'Created At'],
        accounts.map((a) => [
          a.id,
          a.name,
          a.type,
          a.balance.toString(),
          a.color,
          a.icon,
          a.createdAt.toISOString(),
        ])
      );
      csv += '\n\n';

      // Categories section
      csv += 'CATEGORIES\n';
      csv += formatCSV(
        ['ID', 'Name', 'Type', 'Color', 'Icon', 'Created At'],
        categories.map((c) => [
          c.id,
          c.name,
          c.type,
          c.color,
          c.icon,
          c.createdAt.toISOString(),
        ])
      );
      csv += '\n\n';

      // Transactions section
      csv += 'TRANSACTIONS\n';
      csv += formatCSV(
        ['ID', 'Date', 'Type', 'Description', 'Notes', 'Amount', 'Account', 'Category', 'Created At'],
        transactions.map((t) => [
          t.id,
          t.date.toISOString().split('T')[0],
          t.type,
          t.description,
          t.notes || '',
          t.amount.toString(),
          t.account.name,
          t.category.name,
          t.createdAt.toISOString(),
        ])
      );
      csv += '\n\n';

      // Transfers section
      csv += 'TRANSFERS\n';
      csv += formatCSV(
        ['ID', 'Date', 'Amount', 'From Account', 'To Account', 'Description', 'Created At'],
        transfers.map((t) => [
          t.id,
          t.date.toISOString().split('T')[0],
          t.amount.toString(),
          t.fromAccount.name,
          t.toAccount.name,
          t.description,
          t.createdAt.toISOString(),
        ])
      );
      csv += '\n\n';

      // Budgets section
      csv += 'BUDGETS\n';
      csv += formatCSV(
        ['ID', 'Month', 'Year', 'Amount', 'Category', 'Created At', 'Updated At'],
        budgets.map((b) => [
          b.id,
          b.month.toString(),
          b.year.toString(),
          b.amount.toString(),
          b.category.name,
          b.createdAt.toISOString(),
          b.updatedAt.toISOString(),
        ])
      );
      csv += '\n\n';

      // Goals section
      csv += 'GOALS\n';
      csv += formatCSV(
        ['ID', 'Name', 'Target Amount', 'Current Amount', 'Deadline', 'Color', 'Icon', 'Created At'],
        goals.map((g) => [
          g.id,
          g.name,
          g.targetAmount.toString(),
          g.currentAmount.toString(),
          g.deadline ? g.deadline.toISOString().split('T')[0] : '',
          g.color,
          g.icon,
          g.createdAt.toISOString(),
        ])
      );
      csv += '\n\n';

      // Recurring Transactions section
      csv += 'RECURRING TRANSACTIONS\n';
      csv += formatCSV(
        ['ID', 'Description', 'Type', 'Amount', 'Frequency', 'Account', 'Category', 'Start Date', 'End Date', 'Active', 'Last Run', 'Next Run', 'Created At'],
        recurringTransactions.map((r) => [
          r.id,
          r.description,
          r.type,
          r.amount.toString(),
          r.frequency,
          r.account.name,
          r.category.name,
          r.startDate.toISOString().split('T')[0],
          r.endDate ? r.endDate.toISOString().split('T')[0] : '',
          r.isActive ? 'Yes' : 'No',
          r.lastRunAt ? r.lastRunAt.toISOString().split('T')[0] : '',
          r.nextRunAt ? r.nextRunAt.toISOString().split('T')[0] : '',
          r.createdAt.toISOString(),
        ])
      );

      const timestamp = new Date().toISOString().split('T')[0];
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="finance-export-${timestamp}.csv"`,
        },
      });
    }

    // JSON format
    const exportData = {
      exportedAt: new Date().toISOString(),
      accounts,
      categories,
      transactions: transactions.map((t) => ({
        id: t.id,
        amount: t.amount,
        type: t.type,
        description: t.description,
        notes: t.notes,
        date: t.date.toISOString(),
        accountId: t.accountId,
        accountName: t.account.name,
        categoryId: t.categoryId,
        categoryName: t.category.name,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      })),
      transfers: transfers.map((t) => ({
        id: t.id,
        amount: t.amount,
        description: t.description,
        date: t.date.toISOString(),
        fromAccountId: t.fromAccountId,
        fromAccountName: t.fromAccount.name,
        toAccountId: t.toAccountId,
        toAccountName: t.toAccount.name,
        createdAt: t.createdAt.toISOString(),
      })),
      budgets: budgets.map((b) => ({
        id: b.id,
        amount: b.amount,
        month: b.month,
        year: b.year,
        categoryId: b.categoryId,
        categoryName: b.category.name,
        createdAt: b.createdAt.toISOString(),
        updatedAt: b.updatedAt.toISOString(),
      })),
      goals: goals.map((g) => ({
        id: g.id,
        name: g.name,
        targetAmount: g.targetAmount,
        currentAmount: g.currentAmount,
        deadline: g.deadline ? g.deadline.toISOString() : null,
        color: g.color,
        icon: g.icon,
        createdAt: g.createdAt.toISOString(),
        updatedAt: g.updatedAt.toISOString(),
      })),
      recurringTransactions: recurringTransactions.map((r) => ({
        id: r.id,
        amount: r.amount,
        type: r.type,
        description: r.description,
        frequency: r.frequency,
        startDate: r.startDate.toISOString(),
        endDate: r.endDate ? r.endDate.toISOString() : null,
        lastRunAt: r.lastRunAt ? r.lastRunAt.toISOString() : null,
        nextRunAt: r.nextRunAt ? r.nextRunAt.toISOString() : null,
        accountId: r.accountId,
        accountName: r.account.name,
        categoryId: r.categoryId,
        categoryName: r.category.name,
        isActive: r.isActive,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
    };

    const timestamp = new Date().toISOString().split('T')[0];
    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="finance-export-${timestamp}.json"`,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to export data' }, { status: 500 });
  }
}
