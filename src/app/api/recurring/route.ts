import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    const recurring = await db.recurringTransaction.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        account: true,
        category: true,
      },
    });
    return NextResponse.json(recurring.map(r => ({
      ...r,
      amount: r.amount / 100
    })));
  } catch (error) {
    console.error('Recurring GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch recurring transactions' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, type, description, frequency, startDate, endDate, accountId, categoryId } = body;

    const parsedAmount = amount !== undefined && amount !== null ? parseFloat(amount) : NaN;

    if (isNaN(parsedAmount) || parsedAmount <= 0 || !type || !frequency || !startDate || !accountId || !categoryId) {
      return NextResponse.json({ error: 'Missing required fields or invalid amount' }, { status: 400 });
    }

    const nextRunAt = new Date(startDate);

    const recurring = await db.recurringTransaction.create({
      data: {
        amount: Math.round(parsedAmount * 100),
        type,
        description: description || '',
        frequency,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        lastRunAt: null,
        nextRunAt,
        accountId,
        categoryId,
        isActive: true,
      },
      include: {
        account: true,
        category: true,
      },
    });

    return NextResponse.json(recurring, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create recurring transaction' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    let parsedAmount: number | undefined;
    if (data.amount !== undefined && data.amount !== null) {
      parsedAmount = parseFloat(data.amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return NextResponse.json({ error: 'Valid positive amount is required' }, { status: 400 });
      }
    }

    const recurring = await db.recurringTransaction.update({
      where: { id },
      data: {
        ...data,
        amount: parsedAmount !== undefined ? Math.round(parsedAmount * 100) : undefined,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : data.endDate === null ? null : undefined,
        nextRunAt: data.nextRunAt ? new Date(data.nextRunAt) : undefined,
      },
      include: {
        account: true,
        category: true,
      },
    });

    return NextResponse.json(recurring);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update recurring transaction' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await db.recurringTransaction.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete recurring transaction' }, { status: 500 });
  }
}
