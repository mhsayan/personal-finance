'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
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
  Pencil,
  ChevronDown,
  ChevronRight,
  Clock,
  TrendingUp,
  CalendarDays,
  ArrowRight,
} from 'lucide-react';
import { format, addDays, differenceInDays, isToday, isTomorrow, formatDistanceToNowStrict } from 'date-fns';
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

function getFrequencyOrder(freq: string): number {
  switch (freq) {
    case 'DAILY': return 0;
    case 'WEEKLY': return 1;
    case 'MONTHLY': return 2;
    case 'YEARLY': return 3;
    default: return 4;
  }
}

// Calculate the next execution date for a recurring transaction
function getNextExecutionDate(item: RecurringTransaction): Date | null {
  if (!item.isActive) return null;

  const now = new Date();
  const startDate = new Date(item.startDate);
  const endDate = item.endDate ? new Date(item.endDate) : null;

  // If not started yet
  if (startDate > now) return startDate;

  // If ended
  if (endDate && endDate < now) return null;

  // If we have nextRunAt, use it
  if (item.nextRunAt) {
    const nextRun = new Date(item.nextRunAt);
    if (nextRun >= now) return nextRun;
  }

  // Calculate next run based on frequency
  switch (item.frequency) {
    case 'DAILY': {
      // Next day from now
      const next = new Date(now);
      next.setDate(next.getDate() + 1);
      next.setHours(0, 0, 0, 0);
      return endDate && next > endDate ? null : next;
    }
    case 'WEEKLY': {
      // Find the next occurrence based on start date's day of week
      const startDay = startDate.getDay();
      const currentDay = now.getDay();
      let daysUntil = startDay - currentDay;
      if (daysUntil <= 0) daysUntil += 7;
      const next = addDays(now, daysUntil);
      next.setHours(0, 0, 0, 0);
      return endDate && next > endDate ? null : next;
    }
    case 'MONTHLY': {
      // Same day of month as start date, next month
      const next = new Date(now.getFullYear(), now.getMonth() + 1, startDate.getDate());
      if (next <= now) {
        next.setMonth(next.getMonth() + 1);
      }
      return endDate && next > endDate ? null : next;
    }
    case 'YEARLY': {
      // Same month/day as start date, next year
      const next = new Date(now.getFullYear() + 1, startDate.getMonth(), startDate.getDate());
      if (next <= now) {
        next.setFullYear(next.getFullYear() + 1);
      }
      return endDate && next > endDate ? null : next;
    }
    default:
      return null;
  }
}

// Get human-readable countdown
function getCountdownText(date: Date): string {
  if (isToday(date)) return 'today';
  if (isTomorrow(date)) return 'tomorrow';
  const days = differenceInDays(date, new Date());
  if (days <= 7) return `in ${days} days`;
  if (days <= 30) return `in ${Math.ceil(days / 7)} weeks`;
  return formatDistanceToNowStrict(date, { addSuffix: false });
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
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RecurringTransaction | null>(null);
  const [form, setForm] = useState<RecurringFormData>(emptyForm);
  const [editForm, setEditForm] = useState<RecurringFormData>(emptyForm);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    DAILY: true,
    WEEKLY: true,
    MONTHLY: true,
    YEARLY: true,
  });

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

  const handleEdit = async () => {
    if (!editingItem) return;
    if (!editForm.amount || parseFloat(editForm.amount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid amount', variant: 'destructive' });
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
      await api.updateRecurringTransaction({
        id: editingItem.id,
        amount: parseFloat(editForm.amount),
        type: editForm.type,
        description: editForm.description,
        frequency: editForm.frequency,
        startDate: editForm.startDate,
        endDate: editForm.endDate || null,
        accountId: editForm.accountId,
        categoryId: editForm.categoryId,
      });
      setEditDialogOpen(false);
      setEditingItem(null);
      toast({ title: 'Recurring transaction updated', description: 'Your changes have been saved.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update recurring transaction', variant: 'destructive' });
    }
  };

  const openEditDialog = (item: RecurringTransaction) => {
    setEditingItem(item);
    setEditForm({
      amount: item.amount.toString(),
      type: item.type,
      description: item.description || '',
      frequency: item.frequency,
      startDate: item.startDate ? new Date(item.startDate).toISOString().split('T')[0] : '',
      endDate: item.endDate ? new Date(item.endDate).toISOString().split('T')[0] : '',
      accountId: item.accountId,
      categoryId: item.categoryId,
    });
    setEditDialogOpen(true);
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

  // Monthly cost breakdown calculations
  const monthlyIncome = recurring
    .filter((r) => r.isActive && r.type === 'INCOME')
    .reduce((sum, r) => {
      const monthly = r.frequency === 'MONTHLY' ? r.amount :
        r.frequency === 'WEEKLY' ? r.amount * 4.33 :
        r.frequency === 'DAILY' ? r.amount * 30 :
        r.amount / 12;
      return sum + monthly;
    }, 0);

  const monthlyExpenses = recurring
    .filter((r) => r.isActive && r.type === 'EXPENSE')
    .reduce((sum, r) => {
      const monthly = r.frequency === 'MONTHLY' ? r.amount :
        r.frequency === 'WEEKLY' ? r.amount * 4.33 :
        r.frequency === 'DAILY' ? r.amount * 30 :
        r.amount / 12;
      return sum + monthly;
    }, 0);

  const totalMonthlyAmount = monthlyIncome - monthlyExpenses;

  // Group by frequency
  const groupedRecurring = useMemo(() => {
    const groups: Record<string, RecurringTransaction[]> = {
      DAILY: [],
      WEEKLY: [],
      MONTHLY: [],
      YEARLY: [],
    };
    recurring.forEach((item) => {
      if (groups[item.frequency]) {
        groups[item.frequency].push(item);
      }
    });
    // Sort each group: active first, then by description
    Object.keys(groups).forEach((key) => {
      groups[key].sort((a, b) => {
        if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
        return (a.description || a.category.name).localeCompare(b.description || b.category.name);
      });
    });
    return groups;
  }, [recurring]);

  // Next 30 days preview
  const upcomingEvents = useMemo(() => {
    const events: { date: Date; item: RecurringTransaction }[] = [];
    const now = new Date();
    const thirtyDaysFromNow = addDays(now, 30);

    recurring.filter((r) => r.isActive).forEach((item) => {
      const nextDate = getNextExecutionDate(item);
      if (!nextDate) return;

      // For daily/weekly, we need to add multiple occurrences
      if (item.frequency === 'DAILY') {
        let current = new Date(nextDate);
        while (current <= thirtyDaysFromNow) {
          if (current >= now) {
            events.push({ date: new Date(current), item });
          }
          current = addDays(current, 1);
        }
      } else if (item.frequency === 'WEEKLY') {
        let current = new Date(nextDate);
        while (current <= thirtyDaysFromNow) {
          if (current >= now) {
            events.push({ date: new Date(current), item });
          }
          current = addDays(current, 7);
        }
      } else {
        // Monthly and Yearly - just the next occurrence
        if (nextDate >= now && nextDate <= thirtyDaysFromNow) {
          events.push({ date: nextDate, item });
        }
      }
    });

    // Sort by date
    events.sort((a, b) => a.date.getTime() - b.date.getTime());
    return events;
  }, [recurring]);

  const maxBarValue = Math.max(monthlyIncome, monthlyExpenses, 1);

  const toggleGroup = (freq: string) => {
    setOpenGroups((prev) => ({ ...prev, [freq]: !prev[freq] }));
  };

  // Shared dialog form renderer
  const renderForm = (
    formData: RecurringFormData,
    setFormData: (f: RecurringFormData) => void,
    onSubmit: () => void,
    submitLabel: string,
  ) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Select
          value={formData.type}
          onValueChange={(v) => setFormData({ ...formData, type: v as TransactionType, categoryId: '' })}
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
      <Select
        value={formData.frequency}
        onValueChange={(v) => setFormData({ ...formData, frequency: v as RecurringFormData['frequency'] })}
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
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
          />
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1">End Date (optional)</p>
          <Input
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
          />
        </div>
      </div>
      <Select
        value={formData.accountId}
        onValueChange={(v) => setFormData({ ...formData, accountId: v })}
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
      <Button onClick={onSubmit} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect"
        disabled={!formData.amount || parseFloat(formData.amount) <= 0 || !formData.accountId || !formData.categoryId}>
        {submitLabel}
      </Button>
    </div>
  );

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
            {renderForm(form, setForm, handleCreate, 'Create Recurring Transaction')}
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

      {/* Monthly Cost Breakdown Chart */}
      {recurring.length > 0 && (
        <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-emerald-50/80 via-teal-50/50 to-emerald-50/30 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-emerald-950/10 backdrop-blur">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              Monthly Recurring Breakdown
            </CardTitle>
            <CardDescription className="text-xs">Estimated monthly income vs expenses</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Income bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <ArrowUpRight className="h-3 w-3 text-emerald-500" />
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">Income</span>
                </div>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(monthlyIncome)}</span>
              </div>
              <div className="h-4 rounded-full bg-muted/50 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-1000 ease-out"
                  style={{ width: `${Math.max((monthlyIncome / maxBarValue) * 100, 2)}%` }}
                />
              </div>
            </div>
            {/* Expenses bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <ArrowDownRight className="h-3 w-3 text-rose-500" />
                  <span className="font-medium text-rose-600 dark:text-rose-400">Expenses</span>
                </div>
                <span className="font-semibold text-rose-600 dark:text-rose-400">{formatCurrency(monthlyExpenses)}</span>
              </div>
              <div className="h-4 rounded-full bg-muted/50 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-400 to-rose-500 transition-all duration-1000 ease-out"
                  style={{ width: `${Math.max((monthlyExpenses / maxBarValue) * 100, 2)}%` }}
                />
              </div>
            </div>
            {/* Net */}
            <div className="pt-2 border-t border-border/50">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-medium">Net Monthly</span>
                <span className={`text-sm font-bold ${totalMonthlyAmount >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {totalMonthlyAmount >= 0 ? '+' : ''}{formatCurrency(totalMonthlyAmount)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Next 30 Days Preview */}
      {upcomingEvents.length > 0 && (
        <Card className="border-0 shadow-sm hover-lift bg-card/80 backdrop-blur">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-emerald-500" />
              Next 30 Days
            </CardTitle>
            <CardDescription className="text-xs">
              {upcomingEvents.length} upcoming occurrence{upcomingEvents.length !== 1 ? 's' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="max-h-60">
              <div className="space-y-1.5">
                {upcomingEvents.map((event, idx) => {
                  const nextDate = getNextExecutionDate(event.item);
                  const countdown = nextDate ? getCountdownText(nextDate) : '';
                  return (
                    <div key={`${event.item.id}-${idx}`} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors group">
                      {/* Timeline dot */}
                      <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
                        <div className={`h-2.5 w-2.5 rounded-full ${event.item.type === 'INCOME' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                        {idx < upcomingEvents.length - 1 && (
                          <div className="w-px h-4 bg-border/50" />
                        )}
                      </div>
                      {/* Date badge */}
                      <div className="flex-shrink-0 w-14">
                        <p className="text-[11px] font-semibold text-muted-foreground">{format(event.date, 'MMM d')}</p>
                        <p className="text-[10px] text-muted-foreground/70">{format(event.date, 'EEE')}</p>
                      </div>
                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <div
                            className="h-5 w-5 rounded flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: `${event.item.category.color}15`, color: event.item.category.color }}
                          >
                            <span className="text-[10px]">{getFrequencyIcon(event.item.frequency)}</span>
                          </div>
                          <p className="text-xs font-medium truncate">{event.item.description || event.item.category.name}</p>
                        </div>
                      </div>
                      {/* Amount */}
                      <span className={`text-xs font-semibold flex-shrink-0 ${event.item.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {event.item.type === 'INCOME' ? '+' : '-'}{formatCurrency(event.item.amount)}
                      </span>
                      {/* Countdown */}
                      {countdown && (
                        <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 border-0 flex-shrink-0 ${
                          countdown === 'today' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' :
                          countdown === 'tomorrow' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
                          'bg-muted/60 text-muted-foreground'
                        }`}>
                          <Clock className="h-2.5 w-2.5 mr-0.5" />
                          {countdown}
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Grouped Recurring List */}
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
        <div className="space-y-3">
          {['MONTHLY', 'WEEKLY', 'DAILY', 'YEARLY']
            .filter((freq) => groupedRecurring[freq].length > 0)
            .sort((a, b) => getFrequencyOrder(a) - getFrequencyOrder(b))
            .map((freq) => {
              const items = groupedRecurring[freq];
              const groupIncome = items.filter((r) => r.type === 'INCOME').reduce((s, r) => s + r.amount, 0);
              const groupExpense = items.filter((r) => r.type === 'EXPENSE').reduce((s, r) => s + r.amount, 0);
              return (
                <Collapsible
                  key={freq}
                  open={openGroups[freq]}
                  onOpenChange={() => toggleGroup(freq)}
                >
                  <Card className="border-0 shadow-sm bg-card/80 backdrop-blur">
                    <CollapsibleTrigger asChild>
                      <CardHeader className="pb-2 cursor-pointer hover:bg-muted/30 transition-colors rounded-t-xl">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm font-semibold flex items-center gap-2">
                            <span className="text-base">{getFrequencyIcon(freq)}</span>
                            {getFrequencyLabel(freq)}
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 border-0">
                              {items.length}
                            </Badge>
                          </CardTitle>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2 text-[11px]">
                              {groupIncome > 0 && (
                                <span className="text-emerald-600 dark:text-emerald-400 font-medium">+{formatCurrency(groupIncome)}</span>
                              )}
                              {groupExpense > 0 && (
                                <span className="text-rose-600 dark:text-rose-400 font-medium">-{formatCurrency(groupExpense)}</span>
                              )}
                            </div>
                            {openGroups[freq] ? (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                        </div>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent className="pt-0 pb-3">
                        <div className="space-y-2">
                          {items.map((item) => {
                            const nextDate = getNextExecutionDate(item);
                            const countdown = nextDate ? getCountdownText(nextDate) : null;
                            return (
                              <Card key={item.id} className={`border-0 shadow-none bg-muted/30 hover:bg-muted/50 transition-colors border-l-2 ${item.isActive ? 'border-l-emerald-500' : 'border-l-muted-foreground/30'}`}>
                                <CardContent className="p-3">
                                  <div className="flex items-start gap-2.5">
                                    <div
                                      className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0"
                                      style={{ backgroundColor: `${item.category.color}15`, color: item.category.color }}
                                    >
                                      <span className="text-sm">{getFrequencyIcon(item.frequency)}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-1.5 mb-0.5">
                                        <p className="text-sm font-medium truncate">{item.description || item.category.name}</p>
                                        <Badge variant="secondary" className="text-[10px] px-1 py-0 flex-shrink-0">
                                          {item.category.name}
                                        </Badge>
                                        {!item.isActive && (
                                          <Badge variant="outline" className="text-[10px] px-1 py-0 flex-shrink-0 text-muted-foreground">
                                            Paused
                                          </Badge>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2 mt-1 flex-wrap">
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
                                        {nextDate && item.isActive && (
                                          <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 border-0 ${
                                            countdown === 'today' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' :
                                            countdown === 'tomorrow' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
                                            'bg-muted/80 text-muted-foreground'
                                          }`}>
                                            <Clock className="h-2.5 w-2.5 mr-0.5" />
                                            {countdown}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 flex-shrink-0">
                                      <span className={`text-sm font-semibold ${item.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                        {item.type === 'INCOME' ? '+' : '-'}{formatCurrency(item.amount)}
                                      </span>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() => openEditDialog(item)}
                                        title="Edit"
                                      >
                                        <Pencil className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                                      </Button>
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
                            );
                          })}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
              );
            })}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Recurring Transaction</DialogTitle>
            <DialogDescription className="sr-only">Update the details of your recurring transaction.</DialogDescription>
          </DialogHeader>
          {renderForm(editForm, setEditForm, handleEdit, 'Save Changes')}
        </DialogContent>
      </Dialog>
    </div>
  );
}
