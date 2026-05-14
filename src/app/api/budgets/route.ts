import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month');
    const year = searchParams.get('year');

    const where: Record<string, unknown> = {};
    if (month) where.month = parseInt(month);
    if (year) where.year = parseInt(year);

    const budgets = await db.budget.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    });

    return NextResponse.json(budgets.map(budget => ({
      ...budget,
      amount: budget.amount / 100
    })));
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch budgets' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, month, year, categoryId } = body;

    const parsedAmount = amount !== undefined && amount !== null ? parseFloat(amount) : NaN;

    if (isNaN(parsedAmount) || parsedAmount < 0 || !month || !year || !categoryId) {
      return NextResponse.json({ error: 'Missing required fields or invalid amount' }, { status: 400 });
    }

    const amountInCents = Math.round(parsedAmount * 100);

    const budget = await db.budget.upsert({
      where: {
        month_year_categoryId: {
          month: parseInt(month),
          year: parseInt(year),
          categoryId,
        },
      },
      update: { amount: amountInCents },
      create: {
        amount: amountInCents,
        month: parseInt(month),
        year: parseInt(year),
        categoryId,
      },
      include: {
        category: true,
      },
    });

    return NextResponse.json(budget, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create/update budget' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await db.budget.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete budget' }, { status: 500 });
  }
}
