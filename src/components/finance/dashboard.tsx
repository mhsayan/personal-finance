'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from './api';
import { DashboardData, Goal, Account, Transaction } from './types';
import { useAppStore } from './store';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Wallet,
  CreditCard,
  Banknote,
  Landmark,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  Target,
  Calendar,
  Activity,
  Receipt,
  Heart,
  ArrowRight,
  Shield,
  ArrowRightLeft,
  AlertTriangle,
  AlertCircle,
  Zap,
  BarChart3,
} from 'lucide-react';
import { format, formatDistanceToNow, isToday, isYesterday, subDays } from 'date-fns';
import { formatCurrency as formatCurrencyUtil, getRelativeTime as getRelativeTimeUtil } from './utils';

const CHART_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#14b8a6', '#6366f1', '#d946ef', '#6b7280'];

function formatCurrency(amount: number): string {
  const { currency, currencySymbol } = useAppStore.getState();
  return formatCurrencyUtil(amount, currency, currencySymbol);
}

function getAccountIcon(type: string) {
  switch (type) {
    case 'BANK': return Landmark;
    case 'CASH': return Banknote;
    case 'CREDIT_CARD': return CreditCard;
    default: return Wallet;
  }
}

function getRelativeTime(dateString: string): string {
  return getRelativeTimeUtil(dateString);
}

function ChangeIndicator({ value, label }: { value: number; label: string }) {
  if (value === 0) return <span className="text-xs text-muted-foreground">No change vs last month</span>;
  const isPositive = value > 0;
  const Icon = isPositive ? TrendingUp : TrendingDown;
  const color = label === 'expenses' ? (isPositive ? 'text-rose-600' : 'text-emerald-600') : (isPositive ? 'text-emerald-600' : 'text-rose-600');
  return (
    <div className={`flex items-center gap-1 ${color}`}>
      <Icon className="h-3 w-3" />
      <span className="text-xs font-medium">{isPositive ? '+' : ''}{value}%</span>
      <span className="text-xs text-muted-foreground">vs last month</span>
    </div>
  );
}

function HealthScoreGauge({ score }: { score: number }) {
  const getScoreColor = (s: number) => {
    if (s >= 75) return { stroke: '#10b981', label: 'Excellent', textColor: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/30' };
    if (s >= 50) return { stroke: '#f59e0b', label: 'Good', textColor: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30' };
    if (s >= 25) return { stroke: '#f97316', label: 'Fair', textColor: 'text-orange-600', bg: 'bg-orange-50 dark:bg-orange-950/30' };
    return { stroke: '#ef4444', label: 'Needs Work', textColor: 'text-rose-600', bg: 'bg-rose-50 dark:bg-rose-950/30' };
  };
  const { stroke, label, textColor, bg } = getScoreColor(score);
  
  return (
    <Card className={`shadow-sm hover-lift border-0 ${bg}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="7" className="text-muted/30" />
              <circle
                cx="50" cy="50" r="38" fill="none"
                stroke={stroke}
                strokeWidth="7"
                strokeDasharray={`${score * 2.39} 239`}
                strokeLinecap="round"
                style={{ transition: 'stroke-dasharray 1s ease-in-out' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-lg font-bold ${textColor}`}>{score}</span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <Heart className={`h-4 w-4 ${textColor}`} />
              <span className="text-sm font-semibold">Financial Health</span>
            </div>
            <Badge variant="secondary" className={`text-xs ${textColor} border-0 ${bg}`}>
              {label}
            </Badge>
            <p className="text-xs text-muted-foreground mt-1.5">
              Based on savings rate, budget adherence & goal progress
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardView() {
  const { selectedMonth, selectedYear } = useAppStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { setActiveView } = useAppStore();

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const [dashboardResult, txnResult] = await Promise.all([
        api.getDashboard({
          month: selectedMonth.toString(),
          year: selectedYear.toString(),
        }),
        api.getTransactions({
          month: selectedMonth.toString(),
          year: selectedYear.toString(),
        }),
      ]);
      setData(dashboardResult);
      setTransactions(txnResult);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-muted rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-72 bg-muted rounded-2xl" />
          <div className="h-72 bg-muted rounded-2xl" />
        </div>
      </div>
    );
  }

  const monthName = format(new Date(data.targetYear, data.targetMonth - 1), 'MMMM yyyy');
  const dailyData = Object.entries(data.dailySpending).map(([day, amount]) => ({
    day: `Day ${day}`,
    amount: Math.round(amount * 100) / 100,
  }));

  const expenseCategoryData = data.expensesByCategory.map((cat, i) => ({
    name: cat.categoryName,
    value: Math.round(cat.total * 100) / 100,
    color: cat.categoryColor || CHART_COLORS[i % CHART_COLORS.length],
  }));

  const savingsRate = data.totalIncome > 0
    ? Math.round((data.netSavings / data.totalIncome) * 100)
    : 0;

  // Compute financial alerts
  const overBudgetCategories = data.budgetProgress.filter(b => b.percentage >= 80);
  const creditCardDebt = data.accountBreakdown
    .filter(a => a.type === 'CREDIT_CARD')
    .reduce((sum, a) => sum + Math.abs(a.balance), 0);
  const lowSavingsRate = savingsRate < 20;

  const hasAlerts = overBudgetCategories.length > 0 || creditCardDebt > 0 || lowSavingsRate;

  // Top 3 spending categories for insights
  const top3Categories = expenseCategoryData.slice(0, 3);
  const top3Total = top3Categories.reduce((sum, c) => sum + c.value, 0);

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Summary Cards with Month-over-Month */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground truncate">Total Balance</p>
                <p className="text-lg lg:text-2xl font-bold text-emerald-600 dark:text-emerald-400 truncate">{formatCurrency(data.totalBalance)}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-200 to-emerald-100 dark:from-emerald-800 dark:to-emerald-700 flex items-center justify-center flex-shrink-0 ml-2">
                <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-teal-50/80 to-teal-50/30 dark:from-teal-950/40 dark:to-teal-950/10 backdrop-blur">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground truncate">Income</p>
                <p className="text-lg lg:text-2xl font-bold text-teal-600 dark:text-teal-400 truncate">{formatCurrency(data.totalIncome)}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal-200 to-teal-100 dark:from-teal-800 dark:to-teal-700 flex items-center justify-center flex-shrink-0 ml-2">
                <ArrowUpRight className="h-5 w-5 text-teal-600 dark:text-teal-300" />
              </div>
            </div>
            {data.incomeChange !== undefined && <div className="mt-1"><ChangeIndicator value={data.incomeChange} label="income" /></div>}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:from-rose-950/40 dark:to-rose-950/10 backdrop-blur">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground truncate">Expenses</p>
                <p className="text-lg lg:text-2xl font-bold text-rose-600 dark:text-rose-400 truncate">{formatCurrency(data.totalExpenses)}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-rose-200 to-rose-100 dark:from-rose-800 dark:to-rose-700 flex items-center justify-center flex-shrink-0 ml-2">
                <ArrowDownRight className="h-5 w-5 text-rose-600 dark:text-rose-300" />
              </div>
            </div>
            {data.expenseChange !== undefined && <div className="mt-1"><ChangeIndicator value={data.expenseChange} label="expenses" /></div>}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-amber-50/80 to-amber-50/30 dark:from-amber-950/40 dark:to-amber-950/10 backdrop-blur">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground truncate">Net Savings</p>
                <p className={`text-lg lg:text-2xl font-bold truncate ${data.netSavings >= 0 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {formatCurrency(data.netSavings)}
                </p>
              </div>
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 ml-2 ${data.netSavings >= 0 ? 'bg-gradient-to-br from-amber-200 to-amber-100 dark:from-amber-800 dark:to-amber-700' : 'bg-gradient-to-br from-rose-200 to-rose-100 dark:from-rose-800 dark:to-rose-700'}`}>
                {data.netSavings >= 0 ? (
                  <TrendingUp className="h-5 w-5 text-amber-600 dark:text-amber-300" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-rose-600 dark:text-rose-300" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-3">
        <Button
          className="h-12 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-md shadow-emerald-500/20 press-effect transition-all duration-200"
          onClick={() => setActiveView('transactions')}
        >
          <ArrowDownRight className="h-4 w-4 mr-2" />
          <span className="text-sm font-medium">Add Expense</span>
        </Button>
        <Button
          className="h-12 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white shadow-md shadow-teal-500/20 press-effect transition-all duration-200"
          onClick={() => setActiveView('transactions')}
        >
          <ArrowUpRight className="h-4 w-4 mr-2" />
          <span className="text-sm font-medium">Add Income</span>
        </Button>
        <Button
          className="h-12 bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 text-white shadow-md shadow-emerald-400/20 press-effect transition-all duration-200"
          onClick={() => setActiveView('transfers')}
        >
          <ArrowRightLeft className="h-4 w-4 mr-2" />
          <span className="text-sm font-medium">Transfer</span>
        </Button>
      </div>

      {/* Financial Alerts */}
      {hasAlerts && (
        <div className="space-y-2">
          {overBudgetCategories.map((budget) => (
            <Card key={budget.id} className="border-0 shadow-sm bg-gradient-to-r from-amber-50/90 to-amber-50/40 dark:from-amber-950/40 dark:to-amber-950/10">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-300">Budget Alert: {budget.category.name}</p>
                  <p className="text-xs text-amber-600/80 dark:text-amber-400/80">
                    {budget.percentage}% of budget used ({formatCurrency(budget.spent)} / {formatCurrency(budget.amount)})
                  </p>
                </div>
                <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300 border-0 text-xs">
                  {budget.percentage >= 100 ? 'Over!' : 'Warning'}
                </Badge>
              </CardContent>
            </Card>
          ))}
          {creditCardDebt > 0 && (
            <Card className="border-0 shadow-sm bg-gradient-to-r from-rose-50/90 to-rose-50/40 dark:from-rose-950/40 dark:to-rose-950/10">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center flex-shrink-0">
                  <CreditCard className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-rose-700 dark:text-rose-300">Credit Card Balance</p>
                  <p className="text-xs text-rose-600/80 dark:text-rose-400/80">
                    Outstanding balance of {formatCurrency(creditCardDebt)} across credit cards
                  </p>
                </div>
                <Badge className="bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300 border-0 text-xs">
                  Debt
                </Badge>
              </CardContent>
            </Card>
          )}
          {lowSavingsRate && (
            <Card className="border-0 shadow-sm bg-gradient-to-r from-orange-50/90 to-orange-50/40 dark:from-orange-950/40 dark:to-orange-950/10">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-orange-100 dark:bg-orange-900/40 flex items-center justify-center flex-shrink-0">
                  <PiggyBank className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-orange-700 dark:text-orange-300">Low Savings Rate</p>
                  <p className="text-xs text-orange-600/80 dark:text-orange-400/80">
                    Your savings rate is {savingsRate}% — aim for at least 20%
                  </p>
                </div>
                <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900/60 dark:text-orange-300 border-0 text-xs">
                  Low
                </Badge>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Financial Health Score + Savings Rate + Account Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Health Score */}
        {data.healthScore !== undefined && <HealthScoreGauge score={data.healthScore} />}

        {/* Gradient Separator - visual connector between health score and savings rate */}
        <div className="hidden lg:block relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 w-1 h-24 rounded-full bg-gradient-to-b from-emerald-400/60 via-teal-400/40 to-transparent" />
        </div>

        {/* Savings Rate */}
        <Card className="shadow-sm hover-lift border-0 bg-card/80 backdrop-blur">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-500" />
              Savings Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="text-center">
              <div className="relative inline-flex items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/30" />
                  <circle
                    cx="50" cy="50" r="40" fill="none"
                    stroke={savingsRate >= 0 ? '#10b981' : '#ef4444'}
                    strokeWidth="8"
                    strokeDasharray={`${Math.abs(savingsRate) * 2.51} 251`}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dasharray 1s ease-in-out, stroke 0.5s ease-in-out' }}
                  />
                </svg>
                <span className="absolute text-xl font-bold">{savingsRate}%</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">{monthName}</p>
              <div className="mt-3 mx-auto max-w-[120px]">
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'linear-gradient(to right, #ef4444, #f59e0b, #10b981)' }}>
                  <div className="h-full bg-white/80 dark:bg-black/40 rounded-full" style={{ marginLeft: `${Math.min(Math.max(savingsRate, 0), 100)}%`, width: `${100 - Math.min(Math.max(savingsRate, 0), 100)}%` }} />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[10px] text-muted-foreground">0%</span>
                  <span className="text-[10px] text-muted-foreground">100%</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account Overview */}
        <Card className="lg:col-span-1 shadow-sm hover-lift border-0 bg-card/80 backdrop-blur">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Landmark className="h-4 w-4 text-emerald-500" />
              Account Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {data.accountBreakdown.map((account) => {
                const Icon = getAccountIcon(account.type);
                return (
                  <div key={account.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-muted/50 transition-colors duration-200 relative pl-4 group cursor-pointer"
                    onClick={() => setActiveView('accounts')}
                  >
                    <div
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 rounded-full"
                      style={{ backgroundColor: account.color }}
                    />
                    <div
                      className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110"
                      style={{ backgroundColor: `${account.color}15`, color: account.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{account.name}</p>
                      <p className="text-xs text-muted-foreground">{account.type.replace('_', ' ')}</p>
                    </div>
                    <span className={`text-sm font-semibold ${account.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {formatCurrency(account.balance)}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Spending Insights + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Spending Insights */}
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-500" />
              Spending Insights
            </CardTitle>
            <CardDescription className="text-xs">Top 3 categories by spending</CardDescription>
          </CardHeader>
          <CardContent>
            {top3Categories.length > 0 ? (
              <div className="space-y-4">
                {top3Categories.map((cat, idx) => {
                  const percentage = data.totalExpenses > 0
                    ? Math.round((cat.value / data.totalExpenses) * 100)
                    : 0;
                  return (
                    <div key={cat.name} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="h-3 w-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="text-sm font-medium truncate">{cat.name}</span>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-sm font-semibold">{formatCurrency(cat.value)}</span>
                          <Badge variant="secondary" className="text-xs h-5 px-1.5" style={{ backgroundColor: `${cat.color}15`, color: cat.color, border: 0 }}>
                            {percentage}%
                          </Badge>
                        </div>
                      </div>
                      <div className="h-3 rounded-full bg-muted/50 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-1000 ease-out"
                          style={{
                            width: `${Math.max(percentage, 2)}%`,
                            background: `linear-gradient(to right, ${cat.color}, ${cat.color}cc)`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
                {data.totalExpenses > 0 && (
                  <div className="pt-2 border-t border-border/50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Top 3 total</span>
                      <span className="text-xs font-medium">
                        {formatCurrency(top3Total)} ({data.totalExpenses > 0 ? Math.round((top3Total / data.totalExpenses) * 100) : 0}% of all expenses)
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-muted-foreground text-sm">
                No expense data yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur animated-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Receipt className="h-4 w-4 text-emerald-500" />
                Recent Transactions
              </CardTitle>
              <Button variant="ghost" size="sm" className="text-xs text-emerald-600 dark:text-emerald-400 h-7 press-effect" onClick={() => setActiveView('transactions')}>
                View All <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {transactions.length > 0 ? (
              <div className="space-y-0.5">
                {transactions.slice(0, 5).map((txn) => (
                  <div key={txn.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors group">
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform" style={{ backgroundColor: `${txn.category.color}15`, color: txn.category.color }}>
                      {txn.type === 'INCOME' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{txn.description || txn.category.name}</p>
                      <p className="text-xs text-muted-foreground">{txn.account.name} · {getRelativeTime(txn.date)}</p>
                    </div>
                    <span className={`text-sm font-semibold flex-shrink-0 ${txn.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {txn.type === 'INCOME' ? '+' : '-'}{formatCurrency(txn.amount)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-24 flex items-center justify-center text-muted-foreground text-sm">
                No transactions this month
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly Trend */}
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              Income vs Expenses Trend
            </CardTitle>
            <CardDescription className="text-xs">Last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyTrend} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
                      padding: '10px 14px',
                    }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Bar dataKey="income" fill="#10b981" radius={[6, 6, 0, 0]} name="Income" />
                  <Bar dataKey="expense" fill="#ef4444" radius={[6, 6, 0, 0]} name="Expenses" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Expense Breakdown */}
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-500" />
              Expense Breakdown
            </CardTitle>
            <CardDescription className="text-xs">{monthName}</CardDescription>
          </CardHeader>
          <CardContent>
            {expenseCategoryData.length > 0 ? (
              <div className="flex items-center gap-4">
                <div className="h-48 w-48 flex-shrink-0 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseCategoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {expenseCategoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--card)',
                          border: '1px solid var(--border)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
                          padding: '10px 14px',
                        }}
                        formatter={(value: number) => formatCurrency(value)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] text-muted-foreground">Total</span>
                    <span className="text-sm font-bold">{formatCurrency(data.totalExpenses)}</span>
                  </div>
                </div>
                <div className="flex-1 space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {expenseCategoryData.slice(0, 6).map((cat) => (
                    <div key={cat.name} className="flex items-center gap-2 group">
                      <div className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="text-xs truncate flex-1">{cat.name}</span>
                      <span className="text-xs font-medium">{formatCurrency(cat.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                No expense data yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Daily Spending Trend */}
      <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Calendar className="h-4 w-4 text-emerald-500" />
            Daily Spending
          </CardTitle>
          <CardDescription className="text-xs">{monthName}</CardDescription>
        </CardHeader>
        <CardContent>
          {dailyData.length > 0 ? (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                  <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
                      padding: '10px 14px',
                    }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <defs>
                    <linearGradient id="colorSpending" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="amount" stroke="#ef4444" fill="url(#colorSpending)" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#ef4444', strokeWidth: 2, fill: 'white' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              No spending data for this month
            </div>
          )}
        </CardContent>
      </Card>

      {/* Budget Progress + Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Budget Progress */}
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Target className="h-4 w-4 text-emerald-500" />
              Budget Progress
            </CardTitle>
            <CardDescription className="text-xs">{monthName}</CardDescription>
          </CardHeader>
          <CardContent>
            {data.budgetProgress.length > 0 ? (
              <div className="space-y-0 max-h-64 overflow-y-auto">
                {data.budgetProgress.map((budget, idx) => (
                  <div
                    key={budget.id}
                    className={`space-y-1 pl-3 border-l-2 ${
                      budget.percentage > 90 ? 'border-l-rose-500' :
                      budget.percentage > 70 ? 'border-l-amber-500' :
                      'border-l-emerald-500'
                    } ${idx > 0 ? 'pt-3' : ''}`}
                  >
                    {idx > 0 && <div className="-ml-3 mb-2 border-t border-border/50" />}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div
                          className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: budget.category.color }}
                        />
                        <span className="text-xs font-medium truncate">{budget.category.name}</span>
                      </div>
                      <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">
                        {formatCurrency(budget.spent)} / {formatCurrency(budget.amount)}
                      </span>
                    </div>
                    <Progress
                      value={Math.min(budget.percentage, 100)}
                      className="h-2"
                      indicatorClassName={
                        budget.percentage > 90 ? 'bg-rose-500' :
                        budget.percentage > 70 ? 'bg-amber-500' :
                        'bg-emerald-500'
                      }
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-muted-foreground text-sm">
                No budgets set for this month
              </div>
            )}
          </CardContent>
        </Card>

        {/* Goals */}
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <PiggyBank className="h-4 w-4 text-emerald-500" />
              Savings Goals
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.goals.length > 0 ? (
              <div className="space-y-0 max-h-64 overflow-y-auto">
                {data.goals.map((goal, idx) => {
                  const progress = goal.targetAmount > 0
                    ? Math.round((goal.currentAmount / goal.targetAmount) * 100)
                    : 0;
                  const goalBorderColor = progress >= 100 ? 'border-l-emerald-500' : progress >= 50 ? 'border-l-amber-500' : 'border-l-rose-500';
                  return (
                    <div
                      key={goal.id}
                      className={`space-y-1 pl-3 border-l-2 ${goalBorderColor} ${idx > 0 ? 'pt-3' : ''}`}
                    >
                      {idx > 0 && <div className="-ml-3 mb-2 border-t border-border/50" />}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium truncate">{goal.name}</span>
                        <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">{progress}%</span>
                      </div>
                      <Progress value={Math.min(progress, 100)} className="h-2" indicatorClassName="bg-emerald-500" />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {formatCurrency(goal.currentAmount)}
                        </span>
                        <span className="text-xs font-medium">
                          {formatCurrency(goal.targetAmount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-muted-foreground text-sm">
                No savings goals yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
