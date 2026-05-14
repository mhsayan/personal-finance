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

    const transformed = transfers.map(t => ({
      ...t,
      amount: t.amount / 100,
    }));

    return NextResponse.json(transformed);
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
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 });
    }

    const amountInCents = Math.round(parsedAmount * 100);

    const transfer = await db.$transaction(async (prisma) => {
      // Create transfer record
      const t = await prisma.transfer.create({
        data: {
          amount: amountInCents,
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
      await prisma.account.update({
        where: { id: fromAccountId },
        data: { balance: { increment: -amountInCents } },
      });

      await prisma.account.update({
        where: { id: toAccountId },
        data: { balance: { increment: amountInCents } },
      });

      return t;
    });

    return NextResponse.json({ ...transfer, amount: transfer.amount / 100 }, { status: 201 });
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

    await db.$transaction(async (prisma) => {
      const transfer = await prisma.transfer.findUnique({ where: { id } });
      if (!transfer) {
        throw new Error('NOT_FOUND');
      }

      // Reverse account balances
      await prisma.account.update({
        where: { id: transfer.fromAccountId },
        data: { balance: { increment: transfer.amount } },
      });

      await prisma.account.update({
        where: { id: transfer.toAccountId },
        data: { balance: { increment: -transfer.amount } },
      });

      await prisma.transfer.delete({ where: { id } });
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Transfer not found' }, { status: 404 });
    }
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

    let parsedAmount: number | undefined;
    let amountInCents: number | undefined;

    if (amount !== undefined) {
      parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 });
      }
      amountInCents = Math.round(parsedAmount * 100);
    }

    const updatedTransfer = await db.$transaction(async (prisma) => {
      // Find the existing transfer
      const existingTransfer = await prisma.transfer.findUnique({ where: { id } });
      if (!existingTransfer) {
        throw new Error('NOT_FOUND');
      }

      const newFromAccountId = fromAccountId || existingTransfer.fromAccountId;
      const newToAccountId = toAccountId || existingTransfer.toAccountId;

      if (newFromAccountId === newToAccountId) {
        throw new Error('SAME_ACCOUNT');
      }

      // Reverse the old transfer (credit back fromAccount, debit toAccount)
      await prisma.account.update({
        where: { id: existingTransfer.fromAccountId },
        data: { balance: { increment: existingTransfer.amount } },
      });
      await prisma.account.update({
        where: { id: existingTransfer.toAccountId },
        data: { balance: { increment: -existingTransfer.amount } },
      });

      // Update the transfer record
      const t = await prisma.transfer.update({
        where: { id },
        data: {
          amount: amountInCents !== undefined ? amountInCents : undefined,
          description: description !== undefined ? description : undefined,
          date: date ? new Date(date) : undefined,
          fromAccountId: newFromAccountId,
          toAccountId: newToAccountId,
        },
        include: {
          fromAccount: true,
          toAccount: true,
        },
      });

      // Apply the new transfer (debit fromAccount, credit toAccount)
      const newAmountCents = amountInCents !== undefined ? amountInCents : existingTransfer.amount;
      
      await prisma.account.update({
        where: { id: newFromAccountId },
        data: { balance: { increment: -newAmountCents } },
      });
      await prisma.account.update({
        where: { id: newToAccountId },
        data: { balance: { increment: newAmountCents } },
      });

      return t;
    });

    return NextResponse.json({ ...updatedTransfer, amount: updatedTransfer.amount / 100 });
  } catch (error: any) {
    if (error.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Transfer not found' }, { status: 404 });
    }
    if (error.message === 'SAME_ACCOUNT') {
      return NextResponse.json({ error: 'Cannot transfer to the same account' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to update transfer' }, { status: 500 });
  }
}
