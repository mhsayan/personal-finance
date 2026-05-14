import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

interface ImportCounts {
  accounts: number;
  transactions: number;
  categories: number;
  budgets: number;
  goals: number;
  recurring: number;
  errors: string[];
}

type ExistingAccount = { id: string; name: string; type: string; balance: number; color: string; icon: string };
type ExistingCategory = { id: string; name: string; type: string; color: string; icon: string };

function parseCSVSections(csv: string): Record<string, string[][]> {
  const sections: Record<string, string[][]> = {};
  const lines = csv.split('\n');
  let currentSection = '';
  let currentRows: string[][] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (!line.includes(',') && line === line.toUpperCase() && /^[A-Z\s]+$/.test(line)) {
      if (currentSection && currentRows.length > 0) {
        sections[currentSection] = currentRows;
      }
      currentSection = line.trim();
      currentRows = [];
      continue;
    }

    const row = parseCSVLine(line);
    currentRows.push(row);
  }

  if (currentSection && currentRows.length > 0) {
    sections[currentSection] = currentRows;
  }

  return sections;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

async function findOrCreateAccountByName(name: string, type: string, existingAccounts: ExistingAccount[]): Promise<string | null> {
  const existing = existingAccounts.find(a => a.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing.id;

  const newAccount = await db.account.create({
    data: {
      name,
      type: type || 'BANK',
      balance: 0,
      color: '#10b981',
      icon: 'wallet',
    },
  });
  existingAccounts.push(newAccount);
  return newAccount.id;
}

async function findOrCreateCategoryByName(name: string, type: string, existingCategories: ExistingCategory[]): Promise<string | null> {
  const existing = existingCategories.find(c => c.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing.id;

  const newCategory = await db.category.create({
    data: {
      name,
      type: type || 'EXPENSE',
      color: '#6366f1',
      icon: 'tag',
    },
  });
  existingCategories.push(newCategory);
  return newCategory.id;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { data, format } = body;

    if (!data || !format) {
      return NextResponse.json({ error: 'Missing data or format' }, { status: 400 });
    }

    const counts: ImportCounts = {
      accounts: 0,
      transactions: 0,
      categories: 0,
      budgets: 0,
      goals: 0,
      recurring: 0,
      errors: [],
    };

    const existingAccounts = await db.account.findMany();
    const existingCategories = await db.category.findMany();

    if (format === 'json') {
      await importJSON(data, counts, existingAccounts, existingCategories);
    } else if (format === 'csv') {
      await importCSV(data, counts, existingAccounts, existingCategories);
    } else {
      return NextResponse.json({ error: 'Invalid format. Use csv or json.' }, { status: 400 });
    }

    return NextResponse.json(counts);
  } catch (error) {
    console.error('Import error:', error);
    return NextResponse.json({ error: 'Failed to import data' }, { status: 500 });
  }
}

async function importJSON(
  data: string,
  counts: ImportCounts,
  existingAccounts: ExistingAccount[],
  existingCategories: ExistingCategory[],
) {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(data);
  } catch {
    counts.errors.push('Invalid JSON format');
    return;
  }

  // Import accounts
  const accountsData = parsed.accounts as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(accountsData)) {
    for (const acc of accountsData) {
      try {
        const existing = existingAccounts.find(a => a.name.toLowerCase() === (acc.name as string)?.toLowerCase());
        if (existing) continue;

        const parsedBalance = typeof acc.balance === 'number' ? acc.balance : (parseFloat(acc.balance as string) || 0);
        const newAcc = await db.account.create({
          data: {
            name: acc.name as string,
            type: (acc.type as string) || 'BANK',
            balance: Math.round(parsedBalance * 100),
            color: (acc.color as string) || '#10b981',
            icon: (acc.icon as string) || 'wallet',
          },
        });
        existingAccounts.push(newAcc);
        counts.accounts++;
      } catch (e) {
        counts.errors.push(`Account "${acc.name}": ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import categories
  const categoriesData = parsed.categories as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(categoriesData)) {
    for (const cat of categoriesData) {
      try {
        const existing = existingCategories.find(c => c.name.toLowerCase() === (cat.name as string)?.toLowerCase());
        if (existing) continue;

        const newCat = await db.category.create({
          data: {
            name: cat.name as string,
            type: (cat.type as string) || 'EXPENSE',
            color: (cat.color as string) || '#6366f1',
            icon: (cat.icon as string) || 'tag',
          },
        });
        existingCategories.push(newCat);
        counts.categories++;
      } catch (e) {
        counts.errors.push(`Category "${cat.name}": ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import transactions
  const transactionsData = parsed.transactions as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(transactionsData)) {
    for (const txn of transactionsData) {
      try {
        let accountId = txn.accountId as string | undefined;
        let categoryId = txn.categoryId as string | undefined;

        if (accountId) {
          const accExists = existingAccounts.find(a => a.id === accountId);
          if (!accExists) {
            const accName = txn.accountName as string;
            accountId = accName ? (await findOrCreateAccountByName(accName, 'BANK', existingAccounts) || undefined) : undefined;
          }
        } else {
          const accName = txn.accountName as string;
          accountId = accName ? (await findOrCreateAccountByName(accName, 'BANK', existingAccounts) || undefined) : undefined;
        }

        const txnType = (txn.type as string) || 'EXPENSE';

        if (categoryId) {
          const catExists = existingCategories.find(c => c.id === categoryId);
          if (!catExists) {
            const catName = txn.categoryName as string;
            categoryId = catName ? (await findOrCreateCategoryByName(catName, txnType, existingCategories) || undefined) : undefined;
          }
        } else {
          const catName = txn.categoryName as string;
          categoryId = catName ? (await findOrCreateCategoryByName(catName, txnType, existingCategories) || undefined) : undefined;
        }

        if (!accountId || !categoryId) {
          counts.errors.push(`Transaction "${txn.description}": Could not resolve account or category`);
          continue;
        }

        const parsedAmount = typeof txn.amount === 'number' ? txn.amount : parseFloat(txn.amount as string);
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
          counts.errors.push(`Transaction "${txn.description}": Invalid amount`);
          continue;
        }
        const amount = Math.round(parsedAmount * 100);
        const balanceChange = txnType === 'INCOME' ? amount : -amount;

        await db.$transaction([
          db.transaction.create({
            data: {
              amount,
              type: txnType,
              description: (txn.description as string) || '',
              notes: (txn.notes as string) || null,
              date: new Date(txn.date as string),
              accountId,
              categoryId,
            },
          }),
          db.account.update({
            where: { id: accountId },
            data: { balance: { increment: balanceChange } },
          }),
        ]);
        counts.transactions++;
      } catch (e) {
        counts.errors.push(`Transaction "${txn.description}": ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import transfers
  const transfersData = parsed.transfers as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(transfersData)) {
    for (const t of transfersData) {
      try {
        let fromAccountId = t.fromAccountId as string | undefined;
        let toAccountId = t.toAccountId as string | undefined;

        if (fromAccountId) {
          const accExists = existingAccounts.find(a => a.id === fromAccountId);
          if (!accExists) {
            const accName = t.fromAccountName as string;
            fromAccountId = accName ? (await findOrCreateAccountByName(accName, 'BANK', existingAccounts) || undefined) : undefined;
          }
        } else {
          const accName = t.fromAccountName as string;
          fromAccountId = accName ? (await findOrCreateAccountByName(accName, 'BANK', existingAccounts) || undefined) : undefined;
        }

        if (toAccountId) {
          const accExists = existingAccounts.find(a => a.id === toAccountId);
          if (!accExists) {
            const accName = t.toAccountName as string;
            toAccountId = accName ? (await findOrCreateAccountByName(accName, 'BANK', existingAccounts) || undefined) : undefined;
          }
        } else {
          const accName = t.toAccountName as string;
          toAccountId = accName ? (await findOrCreateAccountByName(accName, 'BANK', existingAccounts) || undefined) : undefined;
        }

        if (!fromAccountId || !toAccountId) {
          counts.errors.push(`Transfer "${t.description}": Could not resolve accounts`);
          continue;
        }

        const parsedAmount = typeof t.amount === 'number' ? t.amount : parseFloat(t.amount as string);
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
          counts.errors.push(`Transfer "${t.description}": Invalid amount`);
          continue;
        }
        const amount = Math.round(parsedAmount * 100);

        await db.$transaction([
          db.transfer.create({
            data: {
              amount,
              description: (t.description as string) || '',
              date: new Date(t.date as string),
              fromAccountId,
              toAccountId,
            },
          }),
          db.account.update({
            where: { id: fromAccountId },
            data: { balance: { increment: -amount } },
          }),
          db.account.update({
            where: { id: toAccountId },
            data: { balance: { increment: amount } },
          }),
        ]);
      } catch (e) {
        counts.errors.push(`Transfer "${t.description}": ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import budgets
  const budgetsData = parsed.budgets as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(budgetsData)) {
    for (const b of budgetsData) {
      try {
        let categoryId = b.categoryId as string | undefined;

        if (categoryId) {
          const catExists = existingCategories.find(c => c.id === categoryId);
          if (!catExists) {
            const catName = b.categoryName as string;
            categoryId = catName ? (await findOrCreateCategoryByName(catName, 'EXPENSE', existingCategories) || undefined) : undefined;
          }
        } else {
          const catName = b.categoryName as string;
          categoryId = catName ? (await findOrCreateCategoryByName(catName, 'EXPENSE', existingCategories) || undefined) : undefined;
        }

        if (!categoryId) {
          counts.errors.push('Budget: Could not resolve category');
          continue;
        }

        const parsedAmount = typeof b.amount === 'number' ? b.amount : parseFloat(b.amount as string);
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
          counts.errors.push('Budget: Invalid amount');
          continue;
        }
        const amount = Math.round(parsedAmount * 100);

        const month = typeof b.month === 'number' ? b.month : parseInt(b.month as string);
        const year = typeof b.year === 'number' ? b.year : parseInt(b.year as string);

        if (isNaN(month) || isNaN(year) || month < 1 || month > 12) {
          counts.errors.push('Budget: Invalid month/year');
          continue;
        }

        const existingBudget = await db.budget.findUnique({
          where: { month_year_categoryId: { month, year, categoryId } },
        });

        if (existingBudget) {
          await db.budget.update({
            where: { id: existingBudget.id },
            data: { amount },
          });
        } else {
          await db.budget.create({
            data: { amount, month, year, categoryId },
          });
        }
        counts.budgets++;
      } catch (e) {
        counts.errors.push(`Budget: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import goals
  const goalsData = parsed.goals as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(goalsData)) {
    for (const g of goalsData) {
      try {
        const parsedTarget = typeof g.targetAmount === 'number' ? g.targetAmount : parseFloat(g.targetAmount as string);
        const parsedCurrent = typeof g.currentAmount === 'number' ? g.currentAmount : (parseFloat(g.currentAmount as string) || 0);

        if (isNaN(parsedTarget) || parsedTarget <= 0) {
          counts.errors.push(`Goal "${g.name}": Invalid target amount`);
          continue;
        }

        const targetAmount = Math.round(parsedTarget * 100);
        const currentAmount = Math.round((isNaN(parsedCurrent) ? 0 : parsedCurrent) * 100);

        await db.goal.create({
          data: {
            name: (g.name as string) || 'Unnamed Goal',
            targetAmount,
            currentAmount,
            deadline: g.deadline ? new Date(g.deadline as string) : null,
            color: (g.color as string) || '#10b981',
            icon: (g.icon as string) || 'target',
          },
        });
        counts.goals++;
      } catch (e) {
        counts.errors.push(`Goal "${g.name}": ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import recurring transactions
  const recurringData = parsed.recurringTransactions as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(recurringData)) {
    for (const r of recurringData) {
      try {
        let accountId = r.accountId as string | undefined;
        let categoryId = r.categoryId as string | undefined;

        if (accountId) {
          const accExists = existingAccounts.find(a => a.id === accountId);
          if (!accExists) {
            const accName = r.accountName as string;
            accountId = accName ? (await findOrCreateAccountByName(accName, 'BANK', existingAccounts) || undefined) : undefined;
          }
        } else {
          const accName = r.accountName as string;
            accountId = accName ? (await findOrCreateAccountByName(accName, 'BANK', existingAccounts) || undefined) : undefined;
        }

        const rType = (r.type as string) || 'EXPENSE';

        if (categoryId) {
          const catExists = existingCategories.find(c => c.id === categoryId);
          if (!catExists) {
            const catName = r.categoryName as string;
            categoryId = catName ? (await findOrCreateCategoryByName(catName, rType, existingCategories) || undefined) : undefined;
          }
        } else {
          const catName = r.categoryName as string;
            categoryId = catName ? (await findOrCreateCategoryByName(catName, rType, existingCategories) || undefined) : undefined;
        }

        if (!accountId || !categoryId) {
          counts.errors.push(`Recurring "${r.description}": Could not resolve account or category`);
          continue;
        }

        const parsedAmount = typeof r.amount === 'number' ? r.amount : parseFloat(r.amount as string);
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
          counts.errors.push(`Recurring "${r.description}": Invalid amount`);
          continue;
        }
        const amount = Math.round(parsedAmount * 100);

        await db.recurringTransaction.create({
          data: {
            amount,
            type: rType,
            description: (r.description as string) || '',
            frequency: (r.frequency as string) || 'MONTHLY',
            startDate: new Date(r.startDate as string),
            endDate: r.endDate ? new Date(r.endDate as string) : null,
            lastRunAt: r.lastRunAt ? new Date(r.lastRunAt as string) : null,
            nextRunAt: r.nextRunAt ? new Date(r.nextRunAt as string) : null,
            isActive: r.isActive !== false,
            accountId,
            categoryId,
          },
        });
        counts.recurring++;
      } catch (e) {
        counts.errors.push(`Recurring "${r.description}": ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }
}

async function importCSV(
  data: string,
  counts: ImportCounts,
  existingAccounts: ExistingAccount[],
  existingCategories: ExistingCategory[],
) {
  const sections = parseCSVSections(data);

  const makeGetValue = (headers: string[], row: string[]) => (header: string) => {
    const idx = headers.indexOf(header);
    return idx >= 0 && idx < row.length ? row[idx] : '';
  };

  // Import accounts
  const accountsRows = sections['ACCOUNTS'];
  if (accountsRows && accountsRows.length > 1) {
    const headers = accountsRows[0];
    for (let i = 1; i < accountsRows.length; i++) {
      const row = accountsRows[i];
      try {
        const getValue = makeGetValue(headers, row);
        const name = getValue('Name');
        if (!name) continue;

        const existing = existingAccounts.find(a => a.name.toLowerCase() === name.toLowerCase());
        if (existing) continue;

        const parsedBalance = parseFloat(getValue('Balance')) || 0;
        const balance = Math.round(parsedBalance * 100);

        const newAcc = await db.account.create({
          data: {
            name,
            type: getValue('Type') || 'BANK',
            balance,
            color: getValue('Color') || '#10b981',
            icon: getValue('Icon') || 'wallet',
          },
        });
        existingAccounts.push(newAcc);
        counts.accounts++;
      } catch (e) {
        counts.errors.push(`Account row ${i}: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import categories
  const categoriesRows = sections['CATEGORIES'];
  if (categoriesRows && categoriesRows.length > 1) {
    const headers = categoriesRows[0];
    for (let i = 1; i < categoriesRows.length; i++) {
      const row = categoriesRows[i];
      try {
        const getValue = makeGetValue(headers, row);
        const name = getValue('Name');
        if (!name) continue;

        const existing = existingCategories.find(c => c.name.toLowerCase() === name.toLowerCase());
        if (existing) continue;

        const newCat = await db.category.create({
          data: {
            name,
            type: getValue('Type') || 'EXPENSE',
            color: getValue('Color') || '#6366f1',
            icon: getValue('Icon') || 'tag',
          },
        });
        existingCategories.push(newCat);
        counts.categories++;
      } catch (e) {
        counts.errors.push(`Category row ${i}: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import transactions
  const transactionsRows = sections['TRANSACTIONS'];
  if (transactionsRows && transactionsRows.length > 1) {
    const headers = transactionsRows[0];
    for (let i = 1; i < transactionsRows.length; i++) {
      const row = transactionsRows[i];
      try {
        const getValue = makeGetValue(headers, row);
        const parsedAmount = parseFloat(getValue('Amount'));
        if (isNaN(parsedAmount) || parsedAmount <= 0) continue;
        const amount = Math.round(parsedAmount * 100);

        const accountName = getValue('Account');
        const categoryName = getValue('Category');
        const txnType = getValue('Type') || 'EXPENSE';

        const accountId = accountName ? (await findOrCreateAccountByName(accountName, 'BANK', existingAccounts) || undefined) : undefined;
        const categoryId = categoryName ? (await findOrCreateCategoryByName(categoryName, txnType, existingCategories) || undefined) : undefined;

        if (!accountId || !categoryId) {
          counts.errors.push(`Transaction row ${i}: Could not resolve account or category`);
          continue;
        }

        const balanceChange = txnType === 'INCOME' ? amount : -amount;

        await db.$transaction([
          db.transaction.create({
            data: {
              amount,
              type: txnType,
              description: getValue('Description') || '',
              notes: getValue('Notes') || null,
              date: new Date(getValue('Date') || new Date()),
              accountId,
              categoryId,
            },
          }),
          db.account.update({
            where: { id: accountId },
            data: { balance: { increment: balanceChange } },
          }),
        ]);
        counts.transactions++;
      } catch (e) {
        counts.errors.push(`Transaction row ${i}: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import transfers
  const transfersRows = sections['TRANSFERS'];
  if (transfersRows && transfersRows.length > 1) {
    const headers = transfersRows[0];
    for (let i = 1; i < transfersRows.length; i++) {
      const row = transfersRows[i];
      try {
        const getValue = makeGetValue(headers, row);
        const parsedAmount = parseFloat(getValue('Amount'));
        if (isNaN(parsedAmount) || parsedAmount <= 0) continue;
        const amount = Math.round(parsedAmount * 100);

        const fromAccountName = getValue('From Account');
        const toAccountName = getValue('To Account');

        const fromAccountId = fromAccountName ? await findOrCreateAccountByName(fromAccountName, 'BANK', existingAccounts) : null;
        const toAccountId = toAccountName ? await findOrCreateAccountByName(toAccountName, 'BANK', existingAccounts) : null;

        if (!fromAccountId || !toAccountId) {
          counts.errors.push(`Transfer row ${i}: Could not resolve accounts`);
          continue;
        }

        await db.$transaction([
          db.transfer.create({
            data: {
              amount,
              description: getValue('Description') || '',
              date: new Date(getValue('Date') || new Date()),
              fromAccountId,
              toAccountId,
            },
          }),
          db.account.update({
            where: { id: fromAccountId },
            data: { balance: { increment: -amount } },
          }),
          db.account.update({
            where: { id: toAccountId },
            data: { balance: { increment: amount } },
          }),
        ]);
      } catch (e) {
        counts.errors.push(`Transfer row ${i}: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import budgets
  const budgetsRows = sections['BUDGETS'];
  if (budgetsRows && budgetsRows.length > 1) {
    const headers = budgetsRows[0];
    for (let i = 1; i < budgetsRows.length; i++) {
      const row = budgetsRows[i];
      try {
        const getValue = makeGetValue(headers, row);
        const parsedAmount = parseFloat(getValue('Amount'));
        if (isNaN(parsedAmount) || parsedAmount <= 0) continue;
        const amount = Math.round(parsedAmount * 100);

        const month = parseInt(getValue('Month'));
        const year = parseInt(getValue('Year'));
        const categoryName = getValue('Category');

        if (isNaN(month) || isNaN(year) || month < 1 || month > 12) continue;

        const categoryId = categoryName ? await findOrCreateCategoryByName(categoryName, 'EXPENSE', existingCategories) : null;
        if (!categoryId) continue;

        const existingBudget = await db.budget.findUnique({
          where: { month_year_categoryId: { month, year, categoryId } },
        });

        if (existingBudget) {
          await db.budget.update({
            where: { id: existingBudget.id },
            data: { amount },
          });
        } else {
          await db.budget.create({
            data: { amount, month, year, categoryId },
          });
        }
        counts.budgets++;
      } catch (e) {
        counts.errors.push(`Budget row ${i}: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import goals
  const goalsRows = sections['GOALS'];
  if (goalsRows && goalsRows.length > 1) {
    const headers = goalsRows[0];
    for (let i = 1; i < goalsRows.length; i++) {
      const row = goalsRows[i];
      try {
        const getValue = makeGetValue(headers, row);
        const parsedTarget = parseFloat(getValue('Target Amount'));
        if (isNaN(parsedTarget) || parsedTarget <= 0) continue;
        const targetAmount = Math.round(parsedTarget * 100);

        const parsedCurrent = parseFloat(getValue('Current Amount')) || 0;
        const currentAmount = Math.round(parsedCurrent * 100);

        const deadline = getValue('Deadline');

        await db.goal.create({
          data: {
            name: getValue('Name') || 'Unnamed Goal',
            targetAmount,
            currentAmount,
            deadline: deadline ? new Date(deadline) : null,
            color: getValue('Color') || '#10b981',
            icon: getValue('Icon') || 'target',
          },
        });
        counts.goals++;
      } catch (e) {
        counts.errors.push(`Goal row ${i}: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }

  // Import recurring transactions
  const recurringRows = sections['RECURRING TRANSACTIONS'];
  if (recurringRows && recurringRows.length > 1) {
    const headers = recurringRows[0];
    for (let i = 1; i < recurringRows.length; i++) {
      const row = recurringRows[i];
      try {
        const getValue = makeGetValue(headers, row);
        const parsedAmount = parseFloat(getValue('Amount'));
        if (isNaN(parsedAmount) || parsedAmount <= 0) continue;
        const amount = Math.round(parsedAmount * 100);

        const accountName = getValue('Account');
        const categoryName = getValue('Category');
        const rType = getValue('Type') || 'EXPENSE';

        const accountId = accountName ? await findOrCreateAccountByName(accountName, 'BANK', existingAccounts) : null;
        const categoryId = categoryName ? await findOrCreateCategoryByName(categoryName, rType, existingCategories) : null;

        if (!accountId || !categoryId) continue;

        await db.recurringTransaction.create({
          data: {
            amount,
            type: rType,
            description: getValue('Description') || '',
            frequency: getValue('Frequency') || 'MONTHLY',
            startDate: new Date(getValue('Start Date') || new Date()),
            endDate: getValue('End Date') ? new Date(getValue('End Date')) : null,
            lastRunAt: getValue('Last Run') ? new Date(getValue('Last Run')) : null,
            nextRunAt: getValue('Next Run') ? new Date(getValue('Next Run')) : null,
            isActive: getValue('Active') !== 'No',
            accountId,
            categoryId,
          },
        });
        counts.recurring++;
      } catch (e) {
        counts.errors.push(`Recurring row ${i}: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }
    }
  }
}
