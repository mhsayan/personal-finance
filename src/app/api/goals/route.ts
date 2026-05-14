import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    const goals = await db.goal.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(goals.map(goal => ({
      ...goal,
      targetAmount: goal.targetAmount / 100,
      currentAmount: goal.currentAmount / 100
    })));
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch goals' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, targetAmount, currentAmount, deadline, color, icon } = body;

    const parsedTarget = targetAmount !== undefined && targetAmount !== null ? parseFloat(targetAmount) : NaN;

    if (!name || isNaN(parsedTarget) || parsedTarget <= 0) {
      return NextResponse.json({ error: 'Name and valid positive target amount are required' }, { status: 400 });
    }

    const parsedCurrent = currentAmount ? parseFloat(currentAmount) : 0;

    const goal = await db.goal.create({
      data: {
        name,
        targetAmount: Math.round(parsedTarget * 100),
        currentAmount: Math.round(parsedCurrent * 100),
        deadline: deadline ? new Date(deadline) : null,
        color: color || '#10b981',
        icon: icon || 'target',
      },
    });

    return NextResponse.json(goal, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create goal' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, targetAmount, currentAmount, deadline, color, icon } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    let parsedTarget: number | undefined;
    if (targetAmount !== undefined && targetAmount !== null) {
      parsedTarget = parseFloat(targetAmount);
      if (isNaN(parsedTarget) || parsedTarget <= 0) {
        return NextResponse.json({ error: 'Valid positive target amount is required' }, { status: 400 });
      }
    }

    const goal = await db.goal.update({
      where: { id },
      data: {
        name: name || undefined,
        targetAmount: parsedTarget !== undefined ? Math.round(parsedTarget * 100) : undefined,
        currentAmount: currentAmount !== undefined && currentAmount !== null ? Math.round(parseFloat(currentAmount) * 100) : undefined,
        deadline: deadline !== undefined ? (deadline ? new Date(deadline) : null) : undefined,
        color: color || undefined,
        icon: icon || undefined,
      },
    });

    return NextResponse.json(goal);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update goal' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await db.goal.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete goal' }, { status: 500 });
  }
}
