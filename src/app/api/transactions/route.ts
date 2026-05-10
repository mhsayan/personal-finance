import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const accountId = searchParams.get('accountId');
    const categoryId = searchParams.get('categoryId');
    const type = searchParams.get('type');
    const month = searchParams.get('month');
    const year = searchParams.get('year');

    const where: Record<string, unknown> = {};
    if (accountId) where.accountId = accountId;
    if (categoryId) where.categoryId = categoryId;
    if (type) where.type = type;
    if (month && year) {
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
      where.date = { gte: startDate, lte: endDate };
    } else if (year) {
      const startDate = new Date(parseInt(year), 0, 1);
      const endDate = new Date(parseInt(year), 11, 31, 23, 59, 59);
      where.date = { gte: startDate, lte: endDate };
    }

    const transactions = await db.transaction.findMany({
      where,
      orderBy: { date: 'desc' },
      include: {
        account: true,
        category: true,
      },
    });

    return NextResponse.json(transactions);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, type, description, notes, date, accountId, categoryId } = body;

    if (!amount || !type || !date || !accountId || !categoryId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const transaction = await db.transaction.create({
      data: {
        amount: parseFloat(amount),
        type,
        description: description || '',
        notes: notes || null,
        date: new Date(date),
        accountId,
        categoryId,
      },
      include: {
        account: true,
        category: true,
      },
    });

    // Update account balance
    const balanceChange = type === 'INCOME' ? parseFloat(amount) : -parseFloat(amount);
    await db.account.update({
      where: { id: accountId },
      data: { balance: { increment: balanceChange } },
    });

    return NextResponse.json(transaction, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, amount, type, description, notes, date, accountId, categoryId } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    // Get old transaction to reverse balance change
    const oldTransaction = await db.transaction.findUnique({ where: { id } });
    if (!oldTransaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    // Reverse old balance change
    const oldBalanceChange = oldTransaction.type === 'INCOME' ? -oldTransaction.amount : oldTransaction.amount;
    await db.account.update({
      where: { id: oldTransaction.accountId },
      data: { balance: { increment: oldBalanceChange } },
    });

    // Update transaction
    const transaction = await db.transaction.update({
      where: { id },
      data: {
        amount: amount !== undefined ? parseFloat(amount) : undefined,
        type: type || undefined,
        description: description !== undefined ? description : undefined,
        notes: notes !== undefined ? (notes || null) : undefined,
        date: date ? new Date(date) : undefined,
        accountId: accountId || undefined,
        categoryId: categoryId || undefined,
      },
      include: {
        account: true,
        category: true,
      },
    });

    // Apply new balance change
    const newAmount = amount !== undefined ? parseFloat(amount) : oldTransaction.amount;
    const newType = type || oldTransaction.type;
    const newAccountId = accountId || oldTransaction.accountId;
    const newBalanceChange = newType === 'INCOME' ? newAmount : -newAmount;
    await db.account.update({
      where: { id: newAccountId },
      data: { balance: { increment: newBalanceChange } },
    });

    return NextResponse.json(transaction);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    // Get transaction to reverse balance change
    const transaction = await db.transaction.findUnique({ where: { id } });
    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    // Reverse balance change
    const balanceChange = transaction.type === 'INCOME' ? -transaction.amount : transaction.amount;
    await db.account.update({
      where: { id: transaction.accountId },
      data: { balance: { increment: balanceChange } },
    });

    await db.transaction.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete transaction' }, { status: 500 });
  }
}
