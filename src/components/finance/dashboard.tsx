'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from './api';
import { DashboardData, Goal, Account, Transaction, RecurringTransaction } from './types';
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
  TrendingUpIcon,
  Repeat,
  CircleDollarSign,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Sparkles,
  Sun,
  Moon,
  Coffee,
  Clock,
  Hash,
  Timer,
  CalendarClock,
} from 'lucide-react';
import { format, formatDistanceToNow, isToday, isYesterday, subDays, differenceInDays, endOfMonth, getDay } from 'date-fns';
import { formatCurrency as formatCurrencyUtil, getRelativeTime as getRelativeTimeUtil } from './utils';

const CHART_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#14b8a6', '#6366f1', '#d946ef', '#6b7280'];

function formatCurrency(amount: number): string {
  const { currency, currencySymbol } = useAppStore.getState();
  return formatCurrencyUtil(amount, currency, currencySymbol);
}

// Cash Flow Forecast Widget
function CashFlowForecastWidget({
  data,
  recurring,
  selectedMonth,
  selectedYear,
  onNavigateToRecurring,
}: {
  data: DashboardData;
  recurring: RecurringTransaction[];
  selectedMonth: number;
  selectedYear: number;
  onNavigateToRecurring: () => void;
}) {
  // Calculate projected income and expenses for the rest of the month based on recurring transactions
  const now = new Date();
  const isCurrentMonth = selectedMonth === now.getMonth() + 1 && selectedYear === now.getFullYear();
  const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
  const daysRemaining = isCurrentMonth ? daysInMonth - now.getDate() : daysInMonth;

  // Calculate projected amounts from active recurring transactions
  const projectedIncome = recurring
    .filter((r) => r.isActive && r.type === 'INCOME')
    .reduce((sum, r) => {
      const occurrences = getProjectedOccurrences(r, selectedMonth, selectedYear, isCurrentMonth, now);
      return sum + r.amount * occurrences;
    }, 0);

  const projectedExpenses = recurring
    .filter((r) => r.isActive && r.type === 'EXPENSE')
    .reduce((sum, r) => {
      const occurrences = getProjectedOccurrences(r, selectedMonth, selectedYear, isCurrentMonth, now);
      return sum + r.amount * occurrences;
    }, 0);

  const totalBudget = data.budgetProgress.reduce((sum, b) => sum + b.amount, 0);
  const totalSpent = data.budgetProgress.reduce((sum, b) => sum + b.spent, 0);
  const remainingBudget = Math.max(totalBudget - totalSpent, 0);
  const netCashFlow = projectedIncome - projectedExpenses;

  const chartData = [
    { name: 'Committed Income', value: Math.round(projectedIncome * 100) / 100, fill: '#10b981' },
    { name: 'Committed Expenses', value: Math.round(projectedExpenses * 100) / 100, fill: '#ef4444' },
    { name: 'Remaining Budget', value: Math.round(remainingBudget * 100) / 100, fill: '#f59e0b' },
  ];

  const monthName = format(new Date(selectedYear, selectedMonth - 1), 'MMMM');

  return (
    <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-emerald-50/80 via-teal-50/50 to-emerald-50/30 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-emerald-950/10 backdrop-blur overflow-hidden rounded-2xl">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <div className="h-7 w-7 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-sm">
              <TrendingUp className="h-4 w-4 text-white" />
            </div>
            Cash Flow Forecast
          </CardTitle>
          <Button variant="ghost" size="sm" className="text-xs text-emerald-600 dark:text-emerald-400 h-7 press-effect" onClick={onNavigateToRecurring}>
            <Repeat className="h-3 w-3 mr-1" />
            Manage Recurring
          </Button>
        </div>
        <CardDescription className="text-xs">
          Projected for the rest of {monthName} ({daysRemaining} day{daysRemaining !== 1 ? 's' : ''} remaining)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Bar Chart */}
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barSize={48}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  stroke="var(--muted-foreground)"
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={50}
                />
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
                <Bar dataKey="value" radius={[8, 8, 0, 0]} name="Amount">
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Summary Stats */}
          <div className="flex flex-col justify-center gap-3">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-100/60 dark:bg-emerald-900/30">
              <div className="h-9 w-9 rounded-lg bg-emerald-200 dark:bg-emerald-800 flex items-center justify-center flex-shrink-0">
                <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground">Projected Income</p>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(projectedIncome)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-rose-100/60 dark:bg-rose-900/30">
              <div className="h-9 w-9 rounded-lg bg-rose-200 dark:bg-rose-800 flex items-center justify-center flex-shrink-0">
                <ArrowDownRight className="h-4 w-4 text-rose-600 dark:text-rose-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground">Projected Expenses</p>
                <p className="text-sm font-bold text-rose-600 dark:text-rose-400">{formatCurrency(projectedExpenses)}</p>
              </div>
            </div>
            <div className={`flex items-center gap-3 p-3 rounded-xl ${netCashFlow >= 0 ? 'bg-teal-100/60 dark:bg-teal-900/30' : 'bg-amber-100/60 dark:bg-amber-900/30'}`}>
              <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${netCashFlow >= 0 ? 'bg-teal-200 dark:bg-teal-800' : 'bg-amber-200 dark:bg-amber-800'}`}>
                <CircleDollarSign className={`h-4 w-4 ${netCashFlow >= 0 ? 'text-teal-600 dark:text-teal-300' : 'text-amber-600 dark:text-amber-300'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground">Net Cash Flow</p>
                <p className={`text-sm font-bold ${netCashFlow >= 0 ? 'text-teal-600 dark:text-teal-400' : 'text-amber-600 dark:text-amber-400'}`}>
                  {netCashFlow >= 0 ? '+' : ''}{formatCurrency(netCashFlow)}
                </p>
              </div>
              <Badge className={`text-[10px] border-0 ${netCashFlow >= 0 ? 'bg-teal-200 text-teal-700 dark:bg-teal-800 dark:text-teal-300' : 'bg-amber-200 text-amber-700 dark:bg-amber-800 dark:text-amber-300'}`}>
                {netCashFlow >= 0 ? 'Surplus' : 'Deficit'}
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Calculate projected occurrences for a recurring transaction in the given month
function getProjectedOccurrences(
  recurring: RecurringTransaction,
  month: number,
  year: number,
  isCurrentMonth: boolean,
  now: Date,
): number {
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59);
  const startDate = recurring.startDate ? new Date(recurring.startDate) : monthStart;
  const endDate = recurring.endDate ? new Date(recurring.endDate) : monthEnd;

  // If recurring hasn't started yet or has ended, no occurrences
  if (startDate > monthEnd) return 0;
  if (endDate < monthStart) return 0;

  const effectiveStart = isCurrentMonth ? now : monthStart;
  const effectiveEnd = new Date(Math.min(monthEnd.getTime(), endDate.getTime()));

  if (effectiveStart >= effectiveEnd) return 0;

  switch (recurring.frequency) {
    case 'DAILY': {
      const days = Math.ceil((effectiveEnd.getTime() - effectiveStart.getTime()) / (1000 * 60 * 60 * 24));
      return Math.max(days, 0);
    }
    case 'WEEKLY': {
      const weeks = Math.ceil((effectiveEnd.getTime() - effectiveStart.getTime()) / (1000 * 60 * 60 * 24 * 7));
      return Math.max(weeks, 0);
    }
    case 'MONTHLY':
      return 1; // At most 1 per month
    case 'YEARLY':
      return 1; // At most 1 per year
    default:
      return 0;
  }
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
    <Card className={`shadow-sm hover-lift border-0 rounded-2xl ${bg}`}>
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

// Smart Insights Card
function SmartInsightsCard({ data }: { data: DashboardData }) {
  const savingsRate = data.totalIncome > 0
    ? Math.round((data.netSavings / data.totalIncome) * 100)
    : 0;

  // Spending Trend
  const expenseChange = data.expenseChange ?? 0;
  const spendingMore = expenseChange > 0;
  const spendingTrendText = expenseChange === 0
    ? 'Your spending is about the same as last month'
    : spendingMore
      ? `You're spending ${expenseChange}% more than last month`
      : `You're spending ${Math.abs(expenseChange)}% less than last month`;

  // Biggest Category
  const biggestCategory = data.expensesByCategory.length > 0
    ? data.expensesByCategory.reduce((max, cat) => cat.total > max.total ? cat : max, data.expensesByCategory[0])
    : null;

  // Budget Status
  const onTrackBudgets = data.budgetProgress.filter(b => b.percentage < 80).length;
  const overBudgets = data.budgetProgress.filter(b => b.percentage >= 100).length;
  const warningBudgets = data.budgetProgress.filter(b => b.percentage >= 80 && b.percentage < 100).length;
  const totalBudgets = data.budgetProgress.length;

  // Savings Tip
  const getSavingsTip = () => {
    if (biggestCategory && data.totalExpenses > 0) {
      const percentage = Math.round((biggestCategory.total / data.totalExpenses) * 100);
      if (percentage > 30) {
        return `You spent ${percentage}% of your budget on ${biggestCategory.categoryName}. Consider setting a budget limit for this category.`;
      }
    }
    if (savingsRate < 20) {
      return 'Your savings rate is below 20%. Try the 50/30/20 rule: 50% needs, 30% wants, 20% savings.';
    }
    if (overBudgets > 0) {
      return `${overBudgets} budget${overBudgets > 1 ? 's' : ''} exceeded this month. Review and adjust your spending categories.`;
    }
    if (data.totalIncome > 0 && savingsRate >= 20) {
      return `Great job! You're saving ${savingsRate}% of your income. Consider investing your surplus for long-term growth.`;
    }
    return 'Track your spending consistently to identify areas where you can save more.';
  };

  const insights = [
    {
      icon: spendingMore ? TrendingDown : TrendingUp,
      label: 'Spending Trend',
      value: spendingTrendText,
      color: spendingMore ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400',
      bgColor: spendingMore ? 'bg-rose-100/80 dark:bg-rose-900/30' : 'bg-emerald-100/80 dark:bg-emerald-900/30',
      iconColor: spendingMore ? 'text-rose-500' : 'text-emerald-500',
    },
    {
      icon: BarChart3,
      label: 'Top Category',
      value: biggestCategory
        ? `${biggestCategory.categoryName} — ${formatCurrency(biggestCategory.total)}`
        : 'No expense data yet',
      color: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-100/80 dark:bg-amber-900/30',
      iconColor: 'text-amber-500',
    },
    {
      icon: totalBudgets > 0 ? (overBudgets > 0 ? XCircle : CheckCircle2) : Shield,
      label: 'Budget Status',
      value: totalBudgets > 0
        ? `${onTrackBudgets} on track${warningBudgets > 0 ? `, ${warningBudgets} warning` : ''}${overBudgets > 0 ? `, ${overBudgets} over` : ''}`
        : 'No budgets set',
      color: overBudgets > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400',
      bgColor: overBudgets > 0 ? 'bg-rose-100/80 dark:bg-rose-900/30' : 'bg-emerald-100/80 dark:bg-emerald-900/30',
      iconColor: overBudgets > 0 ? 'text-rose-500' : 'text-emerald-500',
    },
  ];

  return (
    <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-emerald-50/80 via-teal-50/50 to-emerald-50/30 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-emerald-950/10 backdrop-blur overflow-hidden rounded-2xl">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <div className="h-7 w-7 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-sm">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          Smart Insights
        </CardTitle>
        <CardDescription className="text-xs">Personalized analysis of your finances</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {insights.map((insight) => {
          const Icon = insight.icon;
          return (
            <div key={insight.label} className={`flex items-center gap-3 p-2.5 rounded-xl ${insight.bgColor}`}>
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 ${insight.bgColor}`}>
                <Icon className={`h-4 w-4 ${insight.iconColor}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground">{insight.label}</p>
                <p className={`text-xs font-semibold ${insight.color} truncate`}>{insight.value}</p>
              </div>
            </div>
          );
        })}
        {/* Savings Tip */}
        <div className="flex items-start gap-3 p-2.5 rounded-xl bg-teal-100/60 dark:bg-teal-900/30">
          <div className="h-8 w-8 rounded-lg bg-teal-200/80 dark:bg-teal-800/60 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Lightbulb className="h-4 w-4 text-teal-600 dark:text-teal-300" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-medium text-muted-foreground">Savings Tip</p>
            <p className="text-xs text-teal-700 dark:text-teal-300 leading-relaxed">{getSavingsTip()}</p>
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
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { setActiveView } = useAppStore();
  // Hydration-safe mounted state for time-based greeting
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const [dashboardResult, txnResult, recurringResult] = await Promise.all([
        api.getDashboard({
          month: selectedMonth.toString(),
          year: selectedYear.toString(),
        }),
        api.getTransactions({
          month: selectedMonth.toString(),
          year: selectedYear.toString(),
        }),
        api.getRecurringTransactions(),
      ]);
      setData(dashboardResult);
      setTransactions(txnResult);
      setRecurring(recurringResult);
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
      <div className="space-y-6">
        {/* Summary cards skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 stagger-children">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 skeleton-shimmer rounded-2xl" />
          ))}
        </div>
        {/* Quick actions skeleton */}
        <div className="grid grid-cols-3 gap-3 stagger-children">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 skeleton-shimmer rounded-xl" />
          ))}
        </div>
        {/* Health score + Savings rate + Account overview skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 stagger-children">
          <div className="h-36 skeleton-shimmer rounded-2xl" />
          <div className="h-36 skeleton-shimmer rounded-2xl" />
          <div className="h-36 skeleton-shimmer rounded-2xl" />
        </div>
        {/* Cash flow forecast skeleton */}
        <div className="h-64 skeleton-shimmer rounded-2xl" />
        {/* Charts row skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 stagger-children">
          <div className="h-72 skeleton-shimmer rounded-2xl" />
          <div className="h-72 skeleton-shimmer rounded-2xl" />
        </div>
        {/* Budget and Goals skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 stagger-children">
          <div className="h-64 skeleton-shimmer rounded-2xl" />
          <div className="h-64 skeleton-shimmer rounded-2xl" />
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

  // Time-of-day greeting (deferred to client-only to avoid hydration mismatch)
  const getGreeting = () => {
    if (!mounted) return { text: '', icon: Sun, iconColor: 'text-amber-500' };
    const hour = new Date().getHours();
    if (hour < 12) return { text: 'Good Morning', icon: Sun, iconColor: 'text-amber-500' };
    if (hour < 17) return { text: 'Good Afternoon', icon: Coffee, iconColor: 'text-orange-500' };
    return { text: 'Good Evening', icon: Moon, iconColor: 'text-indigo-400' };
  };
  const greeting = getGreeting();
  const GreetingIcon = greeting.icon;

  // Quick Stats calculations
  const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
  const currentDay = new Date().getDate();
  const isCurrentMonthSelected = selectedMonth === new Date().getMonth() + 1 && selectedYear === new Date().getFullYear();
  const daysSoFar = isCurrentMonthSelected ? currentDay : daysInMonth;
  const avgDailySpend = daysSoFar > 0 ? data.totalExpenses / daysSoFar : 0;

  // Days until next recurring payment
  const nextRecurringDate = recurring
    .filter(r => r.isActive && r.nextRunAt)
    .map(r => new Date(r.nextRunAt!))
    .filter(d => d >= new Date())
    .sort((a, b) => a.getTime() - b.getTime())[0];
  const daysUntilNextRecurring = nextRecurringDate
    ? differenceInDays(nextRecurringDate, new Date())
    : null;

  // Savings Rate rating
  const getSavingsRateRating = (rate: number) => {
    if (rate >= 50) return { label: 'Excellent', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/40' };
    if (rate >= 30) return { label: 'Great', color: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-100 dark:bg-teal-900/40' };
    if (rate >= 20) return { label: 'Good', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/40' };
    if (rate >= 10) return { label: 'Fair', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-100 dark:bg-orange-900/40' };
    return { label: 'Low', color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-100 dark:bg-rose-900/40' };
  };
  const savingsRating = getSavingsRateRating(savingsRate);

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Welcome Back Banner */}
      <Card className="border-0 shadow-sm bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-emerald-50/40 dark:from-emerald-950/50 dark:via-teal-950/30 dark:to-emerald-950/10 backdrop-blur overflow-hidden relative rounded-2xl">
        <CardContent className="p-4 lg:p-5">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/20">
              <GreetingIcon className={`h-6 w-6 text-white`} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg lg:text-xl font-bold text-gradient-emerald" suppressHydrationWarning>{mounted ? `${greeting.text}!` : 'Welcome!'}</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {data.netSavings >= 0
                  ? <>You&apos;ve saved <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(data.netSavings)}</span> this month — <span className="font-semibold text-emerald-600 dark:text-emerald-400">{savingsRate}%</span> of your income</>
                  : <>You&apos;ve spent <span className="font-semibold text-rose-600 dark:text-rose-400">{formatCurrency(Math.abs(data.netSavings))}</span> more than earned this month</>
                }
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards with Month-over-Month */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur rounded-2xl">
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

        <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-teal-50/80 to-teal-50/30 dark:from-teal-950/40 dark:to-teal-950/10 backdrop-blur rounded-2xl">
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

        <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:from-rose-950/40 dark:to-rose-950/10 backdrop-blur rounded-2xl">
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

        <Card className="border-0 shadow-sm hover-lift bg-gradient-to-br from-amber-50/80 to-amber-50/30 dark:from-amber-950/40 dark:to-amber-950/10 backdrop-blur rounded-2xl">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground truncate">Savings Rate</p>
                <div className="flex items-center gap-2">
                  <p className="text-lg lg:text-2xl font-bold shimmer-text text-amber-600 dark:text-amber-400">
                    {savingsRate}%
                  </p>
                  <Badge className={`text-[10px] border-0 ${savingsRating.color} ${savingsRating.bg}`}>
                    {savingsRating.label}
                  </Badge>
                </div>
              </div>
              <div className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 ml-2 bg-gradient-to-br from-amber-200 to-amber-100 dark:from-amber-800 dark:to-amber-700">
                <PiggyBank className="h-5 w-5 text-amber-600 dark:text-amber-300" />
              </div>
            </div>
            {/* Mini progress bar */}
            <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: 'linear-gradient(to right, #ef4444, #f59e0b, #10b981)' }}>
              <div className="h-full bg-white/80 dark:bg-black/40 rounded-full transition-all duration-1000" style={{ marginLeft: `${Math.min(Math.max(savingsRate, 0), 100)}%`, width: `${100 - Math.min(Math.max(savingsRate, 0), 100)}%` }} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-0 shadow-sm bg-card/80 backdrop-blur hover-lift rounded-2xl">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
              <Hash className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Transactions</p>
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{data.transactionCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-card/80 backdrop-blur hover-lift rounded-2xl">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center flex-shrink-0">
              <Timer className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Avg Daily Spend</p>
              <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{formatCurrency(avgDailySpend)}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-card/80 backdrop-blur hover-lift rounded-2xl">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-teal-100 dark:bg-teal-900/40 flex items-center justify-center flex-shrink-0">
              <CalendarClock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Next Recurring</p>
              <p className="text-lg font-bold text-teal-600 dark:text-teal-400">
                {daysUntilNextRecurring !== null
                  ? daysUntilNextRecurring === 0 ? 'Today' : `${daysUntilNextRecurring}d`
                  : 'None'}
              </p>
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
            <Card key={budget.id} className="border-0 shadow-sm bg-gradient-to-r from-amber-50/90 to-amber-50/40 dark:from-amber-950/40 dark:to-amber-950/10 rounded-xl">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center flex-shrink-0">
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
            <Card className="border-0 shadow-sm bg-gradient-to-r from-rose-50/90 to-rose-50/40 dark:from-rose-950/40 dark:to-rose-950/10 rounded-xl">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center flex-shrink-0">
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
            <Card className="border-0 shadow-sm bg-gradient-to-r from-orange-50/90 to-orange-50/40 dark:from-orange-950/40 dark:to-orange-950/10 rounded-xl">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-orange-100 dark:bg-orange-900/40 flex items-center justify-center flex-shrink-0">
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
        <Card className="shadow-sm hover-lift border-0 bg-card/80 backdrop-blur rounded-2xl">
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
        <Card className="lg:col-span-1 shadow-sm hover-lift border-0 bg-card/80 backdrop-blur rounded-2xl">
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

      {/* Cash Flow Forecast + Smart Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CashFlowForecastWidget
          data={data}
          recurring={recurring}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          onNavigateToRecurring={() => setActiveView('recurring')}
        />
        <SmartInsightsCard data={data} />
      </div>

      {/* Spending Insights + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Spending Insights */}
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift rounded-2xl">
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
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur animated-border rounded-2xl">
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
              <div className="space-y-1">
                {transactions.slice(0, 5).map((txn, idx) => {
                  const AccountIcon = getAccountIcon(txn.account.type);
                  return (
                    <div key={txn.id} className={`flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-all duration-200 group ${idx < Math.min(transactions.length, 5) - 1 ? 'mb-1' : ''}`}>
                      {/* Category icon */}
                      <div className="h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform" style={{ backgroundColor: `${txn.category.color}18`, color: txn.category.color }}>
                        {txn.type === 'INCOME' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-medium truncate">{txn.description || txn.category.name}</p>
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 flex-shrink-0 border-0" style={{ backgroundColor: `${txn.category.color}15`, color: txn.category.color }}>
                            {txn.category.name}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <AccountIcon className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground truncate">{txn.account.name}</span>
                          <span className="text-xs text-muted-foreground/50">·</span>
                          <span className="text-xs text-muted-foreground">{getRelativeTime(txn.date)}</span>
                        </div>
                      </div>
                      <span className={`text-sm font-semibold flex-shrink-0 ${txn.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {txn.type === 'INCOME' ? '+' : '-'}{formatCurrency(txn.amount)}
                      </span>
                    </div>
                  );
                })}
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
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift rounded-2xl">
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
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift rounded-2xl">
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
      <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift rounded-2xl">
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
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift rounded-2xl">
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
        <Card className="shadow-sm border-0 bg-card/80 backdrop-blur hover-lift rounded-2xl">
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
