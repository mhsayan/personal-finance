import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    const transfers = await db.transfer.findMany({
      orderBy: { date: 'desc' },
      include: {
        fromAccount: true,
        toAccount: true,
      },
    });
    return NextResponse.json(transfers);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch transfers' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, description, date, fromAccountId, toAccountId } = body;

    if (!amount || !date || !fromAccountId || !toAccountId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (fromAccountId === toAccountId) {
      return NextResponse.json({ error: 'Cannot transfer to the same account' }, { status: 400 });
    }

    const parsedAmount = parseFloat(amount);

    // Create transfer record
    const transfer = await db.transfer.create({
      data: {
        amount: parsedAmount,
        description: description || '',
        date: new Date(date),
        fromAccountId,
        toAccountId,
      },
      include: {
        fromAccount: true,
        toAccount: true,
      },
    });

    // Update account balances
    await db.account.update({
      where: { id: fromAccountId },
      data: { balance: { increment: -parsedAmount } },
    });

    await db.account.update({
      where: { id: toAccountId },
      data: { balance: { increment: parsedAmount } },
    });

    return NextResponse.json(transfer, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create transfer' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    const transfer = await db.transfer.findUnique({ where: { id } });
    if (!transfer) {
      return NextResponse.json({ error: 'Transfer not found' }, { status: 404 });
    }

    // Reverse account balances
    await db.account.update({
      where: { id: transfer.fromAccountId },
      data: { balance: { increment: transfer.amount } },
    });

    await db.account.update({
      where: { id: transfer.toAccountId },
      data: { balance: { increment: -transfer.amount } },
    });

    await db.transfer.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete transfer' }, { status: 500 });
  }
}
