'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { api } from './api';
import { RecurringTransaction, Account, Category, TransactionType } from './types';
import {
  Plus,
  Trash2,
  Repeat,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Zap,
  Pause,
  Play,
} from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useAppStore } from './store';
import { formatCurrency as formatCurrencyUtil } from './utils';

function formatCurrency(amount: number): string {
  const { currency, currencySymbol } = useAppStore.getState();
  return formatCurrencyUtil(amount, currency, currencySymbol);
}

function getFrequencyLabel(freq: string): string {
  switch (freq) {
    case 'DAILY': return 'Daily';
    case 'WEEKLY': return 'Weekly';
    case 'MONTHLY': return 'Monthly';
    case 'YEARLY': return 'Yearly';
    default: return freq;
  }
}

function getFrequencyIcon(freq: string) {
  switch (freq) {
    case 'DAILY': return '📅';
    case 'WEEKLY': return '📆';
    case 'MONTHLY': return '🗓️';
    case 'YEARLY': return '🎊';
    default: return '🔄';
  }
}

interface RecurringFormData {
  amount: string;
  type: TransactionType;
  description: string;
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  startDate: string;
  endDate: string;
  accountId: string;
  categoryId: string;
}

const emptyForm: RecurringFormData = {
  amount: '',
  type: 'EXPENSE',
  description: '',
  frequency: 'MONTHLY',
  startDate: new Date().toISOString().split('T')[0],
  endDate: '',
  accountId: '',
  categoryId: '',
};

export function RecurringView() {
  const { toast } = useToast();
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<RecurringFormData>(emptyForm);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [recData, accs, cats] = await Promise.all([
        api.getRecurringTransactions(),
        api.getAccounts(),
        api.getCategories(),
      ]);
      setRecurring(recData);
      setAccounts(accs);
      setCategories(cats);
    } catch (error) {
      console.error('Failed to fetch recurring transactions:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async () => {
    if (!form.amount || parseFloat(form.amount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid amount', variant: 'destructive' });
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
    try {
      await api.createRecurringTransaction({
        amount: parseFloat(form.amount),
        type: form.type,
        description: form.description,
        frequency: form.frequency,
        startDate: form.startDate,
        endDate: form.endDate || null,
        accountId: form.accountId,
        categoryId: form.categoryId,
      });
      setDialogOpen(false);
      setForm(emptyForm);
      toast({ title: 'Recurring transaction created', description: 'Your scheduled transaction has been saved.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to create recurring transaction', variant: 'destructive' });
    }
  };

  const handleToggle = async (item: RecurringTransaction) => {
    try {
      await api.updateRecurringTransaction({
        id: item.id,
        isActive: !item.isActive,
      });
      toast({ title: item.isActive ? 'Paused' : 'Resumed', description: `"${item.description || item.category.name}" has been ${item.isActive ? 'paused' : 'resumed'}.` });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteRecurringTransaction(id);
      toast({ title: 'Deleted', description: 'Recurring transaction has been removed.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete', variant: 'destructive' });
    }
  };

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE');
  const incomeCategories = categories.filter((c) => c.type === 'INCOME');

  const activeCount = recurring.filter((r) => r.isActive).length;
  const pausedCount = recurring.filter((r) => !r.isActive).length;
  const totalMonthlyAmount = recurring
    .filter((r) => r.isActive)
    .reduce((sum, r) => {
      const monthlyAmount = r.frequency === 'MONTHLY' ? r.amount :
        r.frequency === 'WEEKLY' ? r.amount * 4.33 :
        r.frequency === 'DAILY' ? r.amount * 30 :
        r.amount / 12;
      return sum + (r.type === 'EXPENSE' ? monthlyAmount : -monthlyAmount);
    }, 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Repeat className="h-5 w-5 text-emerald-500" />
            Recurring Transactions
          </h2>
          <p className="text-sm text-muted-foreground">Manage your scheduled transactions</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 press-effect">
              <Plus className="h-4 w-4 mr-1" /> New
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Recurring Transaction</DialogTitle>
              <DialogDescription className="sr-only">Set up a new recurring transaction schedule.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm({ ...form, type: v as TransactionType, categoryId: '' })}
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
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <Input
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
              <Select
                value={form.frequency}
                onValueChange={(v) => setForm({ ...form, frequency: v as RecurringFormData['frequency'] })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DAILY">📅 Daily</SelectItem>
                  <SelectItem value="WEEKLY">📆 Weekly</SelectItem>
                  <SelectItem value="MONTHLY">🗓️ Monthly</SelectItem>
                  <SelectItem value="YEARLY">🎊 Yearly</SelectItem>
                </SelectContent>
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Start Date</p>
                  <Input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">End Date (optional)</p>
                  <Input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  />
                </div>
              </div>
              <Select
                value={form.accountId}
                onValueChange={(v) => setForm({ ...form, accountId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={form.categoryId}
                onValueChange={(v) => setForm({ ...form, categoryId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  {form.type === 'EXPENSE'
                    ? expenseCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))
                    : incomeCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))
                  }
                </SelectContent>
              </Select>
              <Button onClick={handleCreate} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect"
                disabled={!form.amount || parseFloat(form.amount) <= 0 || !form.accountId || !form.categoryId}>
                Create Recurring Transaction
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Active</p>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{activeCount}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-amber-50/80 to-amber-50/30 dark:from-amber-950/40 dark:to-amber-950/10 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Paused</p>
            <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{pausedCount}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:from-rose-950/40 dark:to-rose-950/10 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Est. Monthly</p>
            <p className={`text-lg font-bold ${totalMonthlyAmount >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {formatCurrency(Math.abs(totalMonthlyAmount))}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recurring List */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : recurring.length === 0 ? (
        <Card className="border-0">
          <CardContent className="py-12 text-center">
            <Repeat className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No recurring transactions</p>
            <p className="text-sm text-muted-foreground mt-1">Set up recurring bills, subscriptions, or income</p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="max-h-[calc(100vh-350px)]">
          <div className="space-y-2">
            {recurring.map((item) => (
              <Card key={item.id} className={`border-0 shadow-sm hover-lift bg-card/80 backdrop-blur border-l-2 ${item.isActive ? 'border-l-emerald-500' : 'border-l-muted-foreground/30'}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div
                      className="h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${item.category.color}15`, color: item.category.color }}
                    >
                      <span className="text-lg">{getFrequencyIcon(item.frequency)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium truncate">{item.description || item.category.name}</p>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 flex-shrink-0">
                          {item.category.name}
                        </Badge>
                        {!item.isActive && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 flex-shrink-0 text-muted-foreground">
                            Paused
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Zap className="h-3 w-3" />
                          {getFrequencyLabel(item.frequency)}
                        </span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          From {format(new Date(item.startDate), 'MMM d, yyyy')}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {item.account.name}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-sm font-semibold ${item.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {item.type === 'INCOME' ? '+' : '-'}{formatCurrency(item.amount)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleToggle(item)}
                        title={item.isActive ? 'Pause' : 'Resume'}
                      >
                        {item.isActive ? (
                          <Pause className="h-3.5 w-3.5 text-amber-500" />
                        ) : (
                          <Play className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-rose-500 hover:text-rose-700"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
