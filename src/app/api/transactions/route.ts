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

    const transformed = transactions.map(t => ({
      ...t,
      amount: t.amount / 100,
    }));

    return NextResponse.json(transformed);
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

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 });
    }

    const amountInCents = Math.round(parsedAmount * 100);

    const transaction = await db.$transaction(async (prisma) => {
      const tx = await prisma.transaction.create({
        data: {
          amount: amountInCents,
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
      const balanceChange = type === 'INCOME' ? amountInCents : -amountInCents;
      await prisma.account.update({
        where: { id: accountId },
        data: { balance: { increment: balanceChange } },
      });

      return tx;
    });

    return NextResponse.json({ ...transaction, amount: transaction.amount / 100 }, { status: 201 });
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

    let parsedAmount: number | undefined;
    let amountInCents: number | undefined;

    if (amount !== undefined) {
      parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 });
      }
      amountInCents = Math.round(parsedAmount * 100);
    }

    const updatedTransaction = await db.$transaction(async (prisma) => {
      const oldTransaction = await prisma.transaction.findUnique({ where: { id } });
      if (!oldTransaction) {
        throw new Error('NOT_FOUND');
      }

      // Reverse old balance change
      const oldBalanceChange = oldTransaction.type === 'INCOME' ? -oldTransaction.amount : oldTransaction.amount;
      await prisma.account.update({
        where: { id: oldTransaction.accountId },
        data: { balance: { increment: oldBalanceChange } },
      });

      // Update transaction
      const tx = await prisma.transaction.update({
        where: { id },
        data: {
          amount: amountInCents !== undefined ? amountInCents : undefined,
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
      const newAmountCents = amountInCents !== undefined ? amountInCents : oldTransaction.amount;
      const newType = type || oldTransaction.type;
      const newAccountId = accountId || oldTransaction.accountId;
      const newBalanceChange = newType === 'INCOME' ? newAmountCents : -newAmountCents;
      
      await prisma.account.update({
        where: { id: newAccountId },
        data: { balance: { increment: newBalanceChange } },
      });

      return tx;
    });

    return NextResponse.json({ ...updatedTransaction, amount: updatedTransaction.amount / 100 });
  } catch (error: any) {
    if (error.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }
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

    await db.$transaction(async (prisma) => {
      const transaction = await prisma.transaction.findUnique({ where: { id } });
      if (!transaction) {
        throw new Error('NOT_FOUND');
      }

      // Reverse balance change
      const balanceChange = transaction.type === 'INCOME' ? -transaction.amount : transaction.amount;
      await prisma.account.update({
        where: { id: transaction.accountId },
        data: { balance: { increment: balanceChange } },
      });

      await prisma.transaction.delete({ where: { id } });
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to delete transaction' }, { status: 500 });
  }
}
