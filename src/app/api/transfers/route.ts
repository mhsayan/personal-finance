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

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, amount, description, date, fromAccountId, toAccountId } = body;

    if (!id) {
      return NextResponse.json({ error: 'Transfer ID is required' }, { status: 400 });
    }

    // Find the existing transfer
    const existingTransfer = await db.transfer.findUnique({ where: { id } });
    if (!existingTransfer) {
      return NextResponse.json({ error: 'Transfer not found' }, { status: 404 });
    }

    const parsedAmount = amount !== undefined ? parseFloat(amount) : existingTransfer.amount;
    const newFromAccountId = fromAccountId || existingTransfer.fromAccountId;
    const newToAccountId = toAccountId || existingTransfer.toAccountId;

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 });
    }

    if (newFromAccountId === newToAccountId) {
      return NextResponse.json({ error: 'Cannot transfer to the same account' }, { status: 400 });
    }

    // Reverse the old transfer (credit back fromAccount, debit toAccount)
    await db.account.update({
      where: { id: existingTransfer.fromAccountId },
      data: { balance: { increment: existingTransfer.amount } },
    });
    await db.account.update({
      where: { id: existingTransfer.toAccountId },
      data: { balance: { increment: -existingTransfer.amount } },
    });

    // Update the transfer record
    const updatedTransfer = await db.transfer.update({
      where: { id },
      data: {
        amount: parsedAmount,
        description: description !== undefined ? description : existingTransfer.description,
        date: date ? new Date(date) : existingTransfer.date,
        fromAccountId: newFromAccountId,
        toAccountId: newToAccountId,
      },
      include: {
        fromAccount: true,
        toAccount: true,
      },
    });

    // Apply the new transfer (debit fromAccount, credit toAccount)
    await db.account.update({
      where: { id: newFromAccountId },
      data: { balance: { increment: -parsedAmount } },
    });
    await db.account.update({
      where: { id: newToAccountId },
      data: { balance: { increment: parsedAmount } },
    });

    return NextResponse.json(updatedTransfer);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update transfer' }, { status: 500 });
  }
}
