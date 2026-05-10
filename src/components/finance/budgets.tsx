'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { api } from './api';
import { Budget, Category } from './types';
import { useAppStore } from './store';
import {
  Plus,
  Trash2,
  Target,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency as formatCurrencyUtil } from './utils';

function formatCurrency(amount: number): string {
  const { currency, currencySymbol } = useAppStore.getState();
  return formatCurrencyUtil(amount, currency, currencySymbol);
}

interface BudgetFormData {
  amount: string;
  categoryId: string;
}

const emptyForm: BudgetFormData = {
  amount: '',
  categoryId: '',
};

export function BudgetsView() {
  const { selectedMonth, selectedYear } = useAppStore();
  const { toast } = useToast();
  const [budgets, setBudgets] = useState<(Budget & { spent?: number; percentage?: number })[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<BudgetFormData>(emptyForm);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [budgetData, cats] = await Promise.all([
        api.getBudgets({
          month: selectedMonth.toString(),
          year: selectedYear.toString(),
        }),
        api.getCategories(),
      ]);
      setBudgets(budgetData);
      setCategories(cats);
    } catch (error) {
      console.error('Failed to fetch budgets:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async () => {
    if (!form.categoryId) {
      toast({ title: 'Validation Error', description: 'Please select a category', variant: 'destructive' });
      return;
    }
    if (!form.amount || parseFloat(form.amount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid budget amount greater than 0', variant: 'destructive' });
      return;
    }
    try {
      await api.createBudget({
        amount: parseFloat(form.amount),
        month: selectedMonth,
        year: selectedYear,
        categoryId: form.categoryId,
      });
      setDialogOpen(false);
      setForm(emptyForm);
      toast({ title: 'Budget set', description: 'Your budget has been saved.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to set budget', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteBudget(id);
      toast({ title: 'Budget removed', description: 'The budget has been deleted.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete budget', variant: 'destructive' });
    }
  };

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE');
  const usedCategoryIds = budgets.map((b) => b.categoryId);
  const availableCategories = expenseCategories.filter((c) => !usedCategoryIds.includes(c.id));

  const totalBudget = budgets.reduce((sum, b) => sum + b.amount, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + (b.spent || 0), 0);
  const overBudgetCount = budgets.filter((b) => (b.percentage || 0) > 100).length;
  const onTrackCount = budgets.filter((b) => (b.percentage || 0) <= 100).length;

  const monthName = format(new Date(selectedYear, selectedMonth - 1), 'MMMM yyyy');

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-0 bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Total Budget</p>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totalBudget)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:from-rose-950/40 dark:to-rose-950/10 backdrop-blur">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Total Spent</p>
            <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{formatCurrency(totalSpent)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-amber-50/80 to-amber-50/30 dark:from-amber-950/40 dark:to-amber-950/10 backdrop-blur">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Over Budget</p>
            <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{overBudgetCount}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-teal-50/80 to-teal-50/30 dark:from-teal-950/40 dark:to-teal-950/10 backdrop-blur">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">On Track</p>
            <p className="text-lg font-bold text-teal-600 dark:text-teal-400">{onTrackCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Monthly Budgets</h2>
          <p className="text-sm text-muted-foreground">{monthName}</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 press-effect"
              disabled={availableCategories.length === 0}
            >
              <Plus className="h-4 w-4 mr-1" /> Set Budget
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Budget</DialogTitle>
              <DialogDescription className="sr-only">Select a category and set a monthly budget amount.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Select
                value={form.categoryId}
                onValueChange={(v) => setForm({ ...form, categoryId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  {availableCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                step="0.01"
                placeholder="Budget Amount"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Budget for {monthName}
              </p>
              <Button onClick={handleCreate} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect" disabled={!form.categoryId || !form.amount || parseFloat(form.amount) <= 0}>
                Set Budget
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Overall Progress */}
      {budgets.length > 0 && (
        <Card className="border-0 bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Overall Progress</span>
              <span className="text-sm text-muted-foreground">
                {formatCurrency(totalSpent)} / {formatCurrency(totalBudget)}
              </span>
            </div>
            <Progress
              value={totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0}
              className="h-3"
              indicatorClassName={
                totalBudget > 0 && (totalSpent / totalBudget) > 0.9 ? 'bg-rose-500' :
                totalBudget > 0 && (totalSpent / totalBudget) > 0.7 ? 'bg-amber-500' :
                'bg-emerald-500'
              }
            />
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-muted-foreground">
                {totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0}% used
              </span>
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalBudget - totalSpent)} remaining
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Budget Items */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <Card className="border-0">
          <CardContent className="py-12 text-center">
            <Target className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No budgets set for {monthName}</p>
            <p className="text-sm text-muted-foreground mt-1">
              Set budgets by category to track your spending
            </p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="max-h-[calc(100vh-400px)]">
          <div className="space-y-3">
            {budgets.map((budget) => {
              const spent = budget.spent || 0;
              const percentage = budget.percentage || 0;
              const remaining = budget.amount - spent;
              const isOverBudget = percentage > 100;
              const isWarning = percentage > 70 && percentage <= 100;
              const isOnTrack = percentage <= 70;

              return (
                <Card key={budget.id} className={`hover-lift border-l-2 bg-card/80 backdrop-blur ${isOverBudget ? 'border-l-rose-500' : isWarning ? 'border-l-amber-500' : 'border-l-emerald-500'}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: `${budget.category.color}15`, color: budget.category.color }}
                        >
                          {isOverBudget ? (
                            <AlertTriangle className="h-5 w-5" />
                          ) : isOnTrack ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : (
                            <TrendingUp className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{budget.category.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {isOverBudget ? 'Over budget' : isWarning ? 'Getting close' : 'On track'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={isOverBudget ? 'destructive' : 'secondary'}
                          className="text-xs"
                        >
                          {percentage}%
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-rose-500 hover:text-rose-700"
                          onClick={() => handleDelete(budget.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <Progress
                      value={Math.min(percentage, 100)}
                      className="h-2.5 mb-2"
                      indicatorClassName={
                        isOverBudget ? 'bg-rose-500' :
                        isWarning ? 'bg-amber-500' :
                        'bg-emerald-500'
                      }
                    />
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        Spent: <span className="text-rose-500 dark:text-rose-400 font-medium">{formatCurrency(spent)}</span>
                      </span>
                      <span className={remaining >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-rose-600 dark:text-rose-400 font-medium'}>
                        {remaining >= 0 ? `${formatCurrency(remaining)} left` : `${formatCurrency(Math.abs(remaining))} over`}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
