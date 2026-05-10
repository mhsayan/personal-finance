import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    const categories = await db.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { transactions: true, budgets: true } },
      },
    });
    return NextResponse.json(categories);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, icon, color, type } = body;

    if (!name || !type) {
      return NextResponse.json({ error: 'Name and type are required' }, { status: 400 });
    }

    const category = await db.category.create({
      data: { name, icon: icon || 'tag', color: color || '#6366f1', type },
    });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    // Check if category has transactions
    const transactionCount = await db.transaction.count({ where: { categoryId: id } });
    if (transactionCount > 0) {
      return NextResponse.json({
        error: `Cannot delete category with ${transactionCount} transactions. Please reassign or delete those transactions first.`,
      }, { status: 400 });
    }

    // Check if category has budgets
    const budgetCount = await db.budget.count({ where: { categoryId: id } });
    if (budgetCount > 0) {
      await db.budget.deleteMany({ where: { categoryId: id } });
    }

    await db.category.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 });
  }
}
