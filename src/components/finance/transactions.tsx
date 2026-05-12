'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { api } from './api';
import { Transaction, Account, Category, TransactionType } from './types';
import { useAppStore } from './store';
import {
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  Search,
  Filter,
  Receipt,
  Calendar,
  Pencil,
  ChevronDown,
  ChevronUp,
  StickyNote,
  AlertTriangle,
  Landmark,
  Banknote,
  CreditCard,
  Wallet,
} from 'lucide-react';
import { format, isToday, isYesterday, isSameDay, differenceInDays, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency as formatCurrencyUtil } from './utils';

function formatCurrency(amount: number): string {
  const { currency, currencySymbol } = useAppStore.getState();
  return formatCurrencyUtil(amount, currency, currencySymbol);
}

function getDateLabel(date: Date): string {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'EEEE, MMMM d');
}

interface TransactionFormData {
  amount: string;
  type: TransactionType;
  description: string;
  notes: string;
  date: string;
  accountId: string;
  categoryId: string;
}

const emptyForm: TransactionFormData = {
  amount: '',
  type: 'EXPENSE',
  description: '',
  notes: '',
  date: new Date().toISOString().split('T')[0],
  accountId: '',
  categoryId: '',
};

export function TransactionsView() {
  const { selectedMonth, selectedYear } = useAppStore();
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [form, setForm] = useState<TransactionFormData>(emptyForm);
  const [editForm, setEditForm] = useState<TransactionFormData & { id: string }>({ ...emptyForm, id: '' });
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterAccount, setFilterAccount] = useState<string>('all');
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [duplicateWarningOpen, setDuplicateWarningOpen] = useState(false);
  const [duplicateMatch, setDuplicateMatch] = useState<Transaction | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [txns, accs, cats] = await Promise.all([
        api.getTransactions({
          month: selectedMonth.toString(),
          year: selectedYear.toString(),
        }),
        api.getAccounts(),
        api.getCategories(),
      ]);
      setTransactions(txns);
      setAccounts(accs);
      setCategories(cats);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const checkDuplicate = (formData: TransactionFormData): Transaction | null => {
    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0 || !formData.categoryId || !formData.date) return null;

    const formDate = parseISO(formData.date);
    return transactions.find((t) => {
      if (t.amount !== amount) return false;
      if (t.categoryId !== formData.categoryId) return false;
      const txnDate = parseISO(t.date);
      const dayDiff = Math.abs(differenceInDays(formDate, txnDate));
      return dayDiff <= 1;
    }) || null;
  };

  const handleCreate = async () => {
    if (!form.amount || parseFloat(form.amount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid amount greater than 0', variant: 'destructive' });
      return;
    }
    if (!form.date) {
      toast({ title: 'Validation Error', description: 'Please select a date', variant: 'destructive' });
      return;
    }
    if (!form.accountId) {
      toast({ title: 'Validation Error', description: 'Please select an account', variant: 'destructive' });
      return;
    }
    if (!form.categoryId) {
      toast({ title: 'Validation Error', description: 'Please select a category', variant: 'destructive' });
      return;
    }

    // Check for duplicates
    const duplicate = checkDuplicate(form);
    if (duplicate) {
      setDuplicateMatch(duplicate);
      setDuplicateWarningOpen(true);
      return;
    }

    await createTransaction();
  };

  const createTransaction = async () => {
    try {
      await api.createTransaction({
        amount: parseFloat(form.amount),
        type: form.type,
        description: form.description,
        notes: form.notes || undefined,
        date: form.date,
        accountId: form.accountId,
        categoryId: form.categoryId,
      });
      setDialogOpen(false);
      setForm(emptyForm);
      setDuplicateWarningOpen(false);
      setDuplicateMatch(null);
      toast({ title: 'Transaction added', description: 'Your transaction has been recorded.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to create transaction', variant: 'destructive' });
    }
  };

  const handleEdit = async () => {
    if (!editForm.amount || parseFloat(editForm.amount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid amount greater than 0', variant: 'destructive' });
      return;
    }
    if (!editForm.date) {
      toast({ title: 'Validation Error', description: 'Please select a date', variant: 'destructive' });
      return;
    }
    if (!editForm.accountId) {
      toast({ title: 'Validation Error', description: 'Please select an account', variant: 'destructive' });
      return;
    }
    if (!editForm.categoryId) {
      toast({ title: 'Validation Error', description: 'Please select a category', variant: 'destructive' });
      return;
    }
    try {
      await api.updateTransaction({
        id: editForm.id,
        amount: parseFloat(editForm.amount),
        type: editForm.type,
        description: editForm.description,
        notes: editForm.notes || undefined,
        date: editForm.date,
        accountId: editForm.accountId,
        categoryId: editForm.categoryId,
      });
      setEditDialogOpen(false);
      toast({ title: 'Transaction updated', description: 'Your transaction has been updated.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update transaction', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteTransaction(id);
      toast({ title: 'Transaction deleted', description: 'The transaction has been removed.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete transaction', variant: 'destructive' });
    }
  };

  const toggleGroup = (dateKey: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(dateKey)) next.delete(dateKey);
      else next.add(dateKey);
      return next;
    });
  };

  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch = t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.category.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || t.type === filterType;
    const matchesAccount = filterAccount === 'all' || t.accountId === filterAccount;
    return matchesSearch && matchesType && matchesAccount;
  });

  // Group transactions by date
  const groupedTransactions = filteredTransactions.reduce<Record<string, Transaction[]>>((groups, txn) => {
    const dateKey = format(new Date(txn.date), 'yyyy-MM-dd');
    if (!groups[dateKey]) groups[dateKey] = [];
    groups[dateKey].push(txn);
    return groups;
  }, {});

  const sortedDateKeys = Object.keys(groupedTransactions).sort((a, b) => b.localeCompare(a));

  const totalExpenses = filteredTransactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = filteredTransactions
    .filter((t) => t.type === 'INCOME')
    .reduce((sum, t) => sum + t.amount, 0);

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE');
  const incomeCategories = categories.filter((c) => c.type === 'INCOME');

  const TransactionForm = ({ formData, setFormData, onSubmit, submitLabel, disabled }: {
    formData: TransactionFormData;
    setFormData: (data: TransactionFormData) => void;
    onSubmit: () => void;
    submitLabel: string;
    disabled?: boolean;
  }) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Select
          value={formData.type}
          onValueChange={(v) => {
            setFormData({ ...formData, type: v as TransactionType, categoryId: '' });
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="EXPENSE">Expense</SelectItem>
            <SelectItem value="INCOME">Income</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="number"
          step="0.01"
          placeholder="Amount"
          value={formData.amount}
          onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
        />
      </div>
      <Input
        placeholder="Description"
        value={formData.description}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
      />
      <textarea
        className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
        placeholder="Notes (optional)"
        value={formData.notes}
        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
        rows={2}
      />
      <Input
        type="date"
        value={formData.date}
        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
      />
      <Select
        value={formData.accountId}
        onValueChange={(v) => setFormData({ ...formData, accountId: v })}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select Account" />
        </SelectTrigger>
        <SelectContent>
          {accounts.map((acc) => (
            <SelectItem key={acc.id} value={acc.id}>
              {acc.name} ({formatCurrency(acc.balance)})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={formData.categoryId}
        onValueChange={(v) => setFormData({ ...formData, categoryId: v })}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select Category" />
        </SelectTrigger>
        <SelectContent>
          {formData.type === 'EXPENSE'
            ? expenseCategories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))
            : incomeCategories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))
          }
        </SelectContent>
      </Select>
      <Button onClick={onSubmit} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect" disabled={disabled}>
        {submitLabel}
      </Button>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header with Add button */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Transactions</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 press-effect">
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Transaction</DialogTitle>
              <DialogDescription className="sr-only">Fill in the form below to add a new transaction.</DialogDescription>
            </DialogHeader>
            <TransactionForm
              formData={form}
              setFormData={setForm}
              onSubmit={handleCreate}
              submitLabel="Add Transaction"
              disabled={!form.amount || !form.date || !form.accountId || !form.categoryId}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-slate-50/80 to-slate-50/30 dark:from-slate-900/40 dark:to-slate-900/10 backdrop-blur hover-lift rounded-2xl relative overflow-hidden">
          <div className="absolute inset-0 opacity-[0.03] dot-grid-bg" />
          <CardContent className="p-4 relative">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Transactions</p>
            <p className="text-2xl lg:text-3xl font-bold shimmer-text mt-1">{filteredTransactions.length}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:from-rose-950/40 dark:to-rose-950/10 backdrop-blur hover-lift rounded-2xl relative overflow-hidden">
          <div className="absolute inset-0 opacity-[0.03] dot-grid-bg" />
          <CardContent className="p-4 relative">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Expenses</p>
            <p className="text-xl lg:text-2xl font-bold text-rose-600 dark:text-rose-400 shimmer-text mt-1 truncate">{formatCurrency(totalExpenses)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur hover-lift rounded-2xl relative overflow-hidden">
          <div className="absolute inset-0 opacity-[0.03] dot-grid-bg" />
          <CardContent className="p-4 relative">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Income</p>
            <p className="text-xl lg:text-2xl font-bold text-emerald-600 dark:text-emerald-400 shimmer-text mt-1 truncate">{formatCurrency(totalIncome)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-xl backdrop-blur">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm bg-background/50"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[110px] h-8 text-sm bg-background/50">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="EXPENSE">Expenses</SelectItem>
              <SelectItem value="INCOME">Income</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterAccount} onValueChange={setFilterAccount}>
            <SelectTrigger className="w-[130px] h-8 text-sm bg-background/50">
              <SelectValue placeholder="Account" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Accounts</SelectItem>
              {accounts.map((acc) => (
                <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Transaction List - Grouped by Date */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredTransactions.length === 0 ? (
        <Card className="border-0 rounded-2xl">
          <CardContent className="py-16 text-center">
            <div className="relative mx-auto mb-4 w-24 h-24">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-50 dark:from-emerald-900/40 dark:to-teal-900/20" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative">
                  <Receipt className="h-12 w-12 text-emerald-400 dark:text-emerald-500" />
                  <StickyNote className="h-5 w-5 text-teal-500 dark:text-teal-400 absolute -top-1 -right-2" />
                </div>
              </div>
            </div>
            <p className="text-base font-semibold text-foreground">No transactions found</p>
            <p className="text-sm text-muted-foreground mt-1.5 max-w-[280px] mx-auto">Start tracking your finances by adding your first transaction</p>
            <Button
              className="mt-4 bg-emerald-600 hover:bg-emerald-700 press-effect transition-all duration-200"
              onClick={() => setDialogOpen(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Transaction
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="max-h-[calc(100vh-300px)]">
          <div className="space-y-3">
            {sortedDateKeys.map((dateKey) => {
              const dateTxns = groupedTransactions[dateKey];
              const dateObj = new Date(dateKey);
              const dayTotal = dateTxns.reduce((sum, t) => sum + (t.type === 'EXPENSE' ? -t.amount : t.amount), 0);
              const isCollapsed = collapsedGroups.has(dateKey);
              
              return (
                <div key={dateKey}>
                  {/* Visual Date Separator */}
                  <div className="flex items-center gap-3 py-2">
                    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
                  </div>

                  {/* Date Header */}
                  <button
                    onClick={() => toggleGroup(dateKey)}
                    className="w-full flex items-center justify-between py-2 px-1 group transition-all duration-200"
                  >
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {getDateLabel(dateObj)}
                      </span>
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        {dateTxns.length}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${dayTotal >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {dayTotal >= 0 ? '+' : ''}{formatCurrency(dayTotal)}
                      </span>
                      {isCollapsed ? (
                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                      )}
                    </div>
                  </button>

                  {/* Transactions for this date */}
                  {!isCollapsed && (
                    <div className="space-y-1.5">
                      {dateTxns.map((txn) => {
                        const AccountIcon = txn.account.type === 'BANK' ? Landmark : txn.account.type === 'CASH' ? Banknote : txn.account.type === 'CREDIT_CARD' ? CreditCard : Wallet;
                        return (
                          <Card key={txn.id} className="shadow-sm hover-lift border-0 border-l-2 rounded-xl" style={{ borderLeftColor: txn.category.color }}>
                            <CardContent className="p-3 bg-card/80 backdrop-blur">
                              <div className="flex items-center gap-3">
                                <div
                                  className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200"
                                  style={{ backgroundColor: `${txn.category.color}15`, color: txn.category.color }}
                                >
                                  {txn.type === 'INCOME' ? (
                                    <ArrowUpRight className="h-5 w-5" />
                                  ) : (
                                    <ArrowDownRight className="h-5 w-5" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium truncate">{txn.description || txn.category.name}</p>
                                    <Badge variant="secondary" className="text-xs px-1.5 py-0 flex-shrink-0 border-0" style={{ backgroundColor: `${txn.category.color}15`, color: txn.category.color }}>
                                      {txn.category.name}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <AccountIcon className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground truncate">{txn.account.name}</span>
                                    {txn.notes && (
                                      <span className="flex items-center gap-1 text-xs text-muted-foreground/70">
                                        <StickyNote className="h-3 w-3" />
                                        <span className="truncate max-w-[120px]">{txn.notes}</span>
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <span className={`text-sm font-semibold ${txn.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                    {txn.type === 'INCOME' ? '+' : '-'}{formatCurrency(txn.amount)}
                                  </span>
                                  <div className="flex gap-1">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 transition-all duration-200"
                                      onClick={() => {
                                        setEditForm({
                                          id: txn.id,
                                          amount: txn.amount.toString(),
                                          type: txn.type,
                                          description: txn.description,
                                          notes: txn.notes || '',
                                          date: new Date(txn.date).toISOString().split('T')[0],
                                          accountId: txn.accountId,
                                          categoryId: txn.categoryId,
                                        });
                                        setEditDialogOpen(true);
                                      }}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 text-rose-500 hover:text-rose-700 transition-all duration-200"
                                      onClick={() => handleDelete(txn.id)}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}

      {/* Duplicate Warning Dialog */}
      <Dialog open={duplicateWarningOpen} onOpenChange={(open) => {
        if (!open) {
          setDuplicateWarningOpen(false);
          setDuplicateMatch(null);
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500 dark:text-amber-400" />
              Duplicate Transaction Detected
            </DialogTitle>
            <DialogDescription>
              A similar transaction was found. Would you like to create it anyway?
            </DialogDescription>
          </DialogHeader>
          {duplicateMatch && (
            <Card className="border-0 bg-gradient-to-br from-amber-50/80 to-amber-50/30 dark:from-amber-950/40 dark:to-amber-950/10 backdrop-blur">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Description</span>
                  <span className="font-medium">{duplicateMatch.description || duplicateMatch.category.name}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Amount</span>
                  <span className={`font-semibold ${duplicateMatch.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {duplicateMatch.type === 'INCOME' ? '+' : '-'}{formatCurrency(duplicateMatch.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium">{format(new Date(duplicateMatch.date), 'MMM d, yyyy')}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Category</span>
                  <span className="font-medium">{duplicateMatch.category.name}</span>
                </div>
              </CardContent>
            </Card>
          )}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setDuplicateWarningOpen(false);
                setDuplicateMatch(null);
              }}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 press-effect"
              onClick={createTransaction}
            >
              Create Anyway
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
            <DialogDescription className="sr-only">Edit the details of this transaction.</DialogDescription>
          </DialogHeader>
          <TransactionForm
            formData={editForm}
            setFormData={(data) => setEditForm(data as typeof editForm)}
            onSubmit={handleEdit}
            submitLabel="Save Changes"
            disabled={!editForm.amount || !editForm.date || !editForm.accountId || !editForm.categoryId}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
