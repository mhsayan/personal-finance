'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tooltip as TooltipUI, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { api } from './api';
import { DashboardData, Transaction } from './types';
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
  LineChart,
  Line,
} from 'recharts';
import {
  FileText,
  Download,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  PieChart as PieChartIcon,
  Wallet,
  Printer,
  Flame,
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, formatISO, getDay, isToday as isTodayFn, getDate } from 'date-fns';
import { formatCurrency as formatCurrencyUtil } from './utils';

const CHART_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#14b8a6', '#6366f1', '#d946ef', '#6b7280'];

function formatCurrency(amount: number): string {
  const { currency, currencySymbol } = useAppStore.getState();
  return formatCurrencyUtil(amount, currency, currencySymbol);
}

// Spending Calendar Heatmap Component
function SpendingCalendarHeatmap({
  dailySpending,
  selectedMonth,
  selectedYear,
}: {
  dailySpending: Record<string, number>;
  selectedMonth: number;
  selectedYear: number;
}) {
  const monthStart = startOfMonth(new Date(selectedYear, selectedMonth - 1));
  const monthEnd = endOfMonth(new Date(selectedYear, selectedMonth - 1));
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Calculate spending thresholds
  const spendingValues = Object.values(dailySpending).filter((v) => v > 0);
  const maxSpending = spendingValues.length > 0 ? Math.max(...spendingValues) : 0;
  const avgSpending = spendingValues.length > 0
    ? spendingValues.reduce((a, b) => a + b, 0) / spendingValues.length
    : 0;

  // Get the day of week for the 1st of the month (0=Sun, 6=Sat)
  const firstDayOfWeek = getDay(monthStart);
  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  // Get cell color based on spending amount
  const getCellColor = (amount: number): string => {
    if (amount === 0) return 'bg-muted/40 dark:bg-muted/20';
    if (amount <= avgSpending * 0.5) return 'bg-emerald-200 dark:bg-emerald-800/50';
    if (amount <= avgSpending) return 'bg-emerald-400/70 dark:bg-emerald-600/50';
    if (amount <= avgSpending * 1.5) return 'bg-amber-300/80 dark:bg-amber-600/50';
    return 'bg-rose-400/80 dark:bg-rose-600/50';
  };

  // Get text color based on spending amount
  const getTextColor = (amount: number): string => {
    if (amount === 0) return 'text-muted-foreground/50';
    if (amount <= avgSpending * 0.5) return 'text-emerald-700 dark:text-emerald-300';
    if (amount <= avgSpending) return 'text-white';
    if (amount <= avgSpending * 1.5) return 'text-amber-900 dark:text-amber-100';
    return 'text-white';
  };

  // Build calendar grid with leading empty cells
  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    calendarCells.push(null);
  }
  daysInMonth.forEach((day) => {
    calendarCells.push(getDate(day));
  });

  // Check if a date is today
  const today = new Date();
  const isCurrentMonth = selectedMonth === today.getMonth() + 1 && selectedYear === today.getFullYear();

  return (
    <Card className="border-0 bg-card/80 backdrop-blur hover-lift">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Flame className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
          Spending Calendar
        </CardTitle>
        <CardDescription className="text-xs">
          Daily spending intensity for {format(monthStart, 'MMMM yyyy')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Day-of-week headers */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {dayLabels.map((label, i) => (
            <div
              key={`header-${i}`}
              className="text-center text-[10px] font-semibold text-muted-foreground py-1"
            >
              {label}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((dayNum, idx) => {
            if (dayNum === null) {
              return <div key={`empty-${idx}`} className="aspect-square" />;
            }

            const dayStr = dayNum.toString();
            const amount = dailySpending[dayStr] || 0;
            const dayDate = new Date(selectedYear, selectedMonth - 1, dayNum);
            const isTodayCell = isCurrentMonth && isTodayFn(dayDate);

            return (
              <TooltipUI key={`day-${dayNum}`}>
                <TooltipTrigger asChild>
                  <div
                    className={`
                      aspect-square rounded-md flex items-center justify-center text-xs font-medium
                      cursor-default transition-all duration-150
                      ${getCellColor(amount)}
                      ${getTextColor(amount)}
                      ${isTodayCell ? 'ring-2 ring-emerald-500 ring-offset-1 ring-offset-background dark:ring-offset-background' : ''}
                      hover:scale-110 hover:z-10
                    `}
                  >
                    {dayNum}
                  </div>
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  className="text-xs bg-card border border-border shadow-lg rounded-lg px-3 py-2"
                >
                  <p className="font-semibold">{format(dayDate, 'EEE, MMM d')}</p>
                  <p className={amount > 0 ? 'text-rose-500 dark:text-rose-400' : 'text-muted-foreground'}>
                    {amount > 0 ? formatCurrency(amount) : 'No spending'}
                  </p>
                </TooltipContent>
              </TooltipUI>
            );
          })}
        </div>

        {/* Color legend */}
        <div className="flex items-center justify-center gap-3 mt-3 pt-3 border-t border-border/50">
          <span className="text-[10px] text-muted-foreground">Less</span>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded-sm bg-muted/40 dark:bg-muted/20" title="No spending" />
            <div className="h-3 w-3 rounded-sm bg-emerald-200 dark:bg-emerald-800/50" title="Low" />
            <div className="h-3 w-3 rounded-sm bg-emerald-400/70 dark:bg-emerald-600/50" title="Moderate" />
            <div className="h-3 w-3 rounded-sm bg-amber-300/80 dark:bg-amber-600/50" title="Medium" />
            <div className="h-3 w-3 rounded-sm bg-rose-400/80 dark:bg-rose-600/50" title="High" />
          </div>
          <span className="text-[10px] text-muted-foreground">More</span>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          <div className="text-center p-2 rounded-lg bg-muted/30">
            <p className="text-[10px] text-muted-foreground">Max Day</p>
            <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
              {maxSpending > 0 ? formatCurrency(maxSpending) : '-'}
            </p>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/30">
            <p className="text-[10px] text-muted-foreground">Avg Day</p>
            <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
              {avgSpending > 0 ? formatCurrency(avgSpending) : '-'}
            </p>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/30">
            <p className="text-[10px] text-muted-foreground">Active Days</p>
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {spendingValues.length}/{daysInMonth.length}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function SummaryView() {
  const { selectedMonth, selectedYear } = useAppStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [dashboardData, txnData] = await Promise.all([
        api.getDashboard({
          month: selectedMonth.toString(),
          year: selectedYear.toString(),
        }),
        api.getTransactions({
          month: selectedMonth.toString(),
          year: selectedYear.toString(),
        }),
      ]);
      setData(dashboardData);
      setTransactions(txnData);
    } catch (error) {
      console.error('Failed to fetch summary:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const [exporting, setExporting] = useState<'csv' | 'json' | null>(null);

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      setExporting(format);
      await api.exportData(format);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setExporting(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-10 skeleton-shimmer rounded-xl w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 stagger-children">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 skeleton-shimmer rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 stagger-children">
          <div className="h-40 skeleton-shimmer rounded-xl" />
          <div className="h-40 skeleton-shimmer rounded-xl" />
          <div className="h-40 skeleton-shimmer rounded-xl" />
        </div>
        <div className="h-72 skeleton-shimmer rounded-xl" />
      </div>
    );
  }

  const monthName = format(new Date(selectedYear, selectedMonth - 1), 'MMMM yyyy');
  const savingsRate = data.totalIncome > 0
    ? Math.round((data.netSavings / data.totalIncome) * 100)
    : 0;

  // Top spending categories sorted
  const topCategories = [...data.expensesByCategory]
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  // Daily breakdown for the full month
  const monthStart = startOfMonth(new Date(selectedYear, selectedMonth - 1));
  const monthEnd = endOfMonth(new Date(selectedYear, selectedMonth - 1));
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const dailyData = daysInMonth.map((day) => {
    const dayStr = format(day, 'd');
    const spent = data.dailySpending[dayStr] || 0;
    return {
      day: format(day, 'MMM d'),
      amount: Math.round(spent * 100) / 100,
      date: day,
    };
  });

  // Average daily spending
  const daysWithData = Object.keys(data.dailySpending).length;
  const avgDailySpending = daysWithData > 0
    ? data.totalExpenses / daysWithData
    : 0;

  // Highest spending day
  const highestDay = dailyData.reduce((max, d) => d.amount > max.amount ? d : max, { day: '', amount: 0, date: new Date() });

  // Transaction count by type
  const incomeCount = transactions.filter((t) => t.type === 'INCOME').length;
  const expenseCount = transactions.filter((t) => t.type === 'EXPENSE').length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
            Financial Summary
          </h2>
          <p className="text-sm text-muted-foreground">{monthName}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint} className="press-effect">
            <Printer className="h-4 w-4 mr-1" /> Print
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="press-effect"
            onClick={() => handleExport('csv')}
            disabled={exporting !== null}
          >
            <Download className="h-4 w-4 mr-1" />
            {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
          </Button>
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 press-effect"
            onClick={() => handleExport('json')}
            disabled={exporting !== null}
          >
            <Download className="h-4 w-4 mr-1" />
            {exporting === 'json' ? 'Exporting...' : 'Export JSON'}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-0 bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-200 to-emerald-100 dark:from-emerald-800 dark:to-emerald-900 flex items-center justify-center">
                <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Balance</p>
                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(data.totalBalance)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-teal-50/80 to-teal-50/30 dark:from-teal-950/40 dark:to-teal-950/10 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-teal-200 to-teal-100 dark:from-teal-800 dark:to-teal-900 flex items-center justify-center">
                <ArrowUpRight className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Income</p>
                <p className="text-base font-bold text-teal-600 dark:text-teal-400">{formatCurrency(data.totalIncome)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:from-rose-950/40 dark:to-rose-950/10 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-rose-200 to-rose-100 dark:from-rose-800 dark:to-rose-900 flex items-center justify-center">
                <ArrowDownRight className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Expenses</p>
                <p className="text-base font-bold text-rose-600 dark:text-rose-400">{formatCurrency(data.totalExpenses)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-amber-50/80 to-amber-50/30 dark:from-amber-950/40 dark:to-amber-950/10 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-200 to-amber-100 dark:from-amber-800 dark:to-amber-900 flex items-center justify-center">
                <DollarSign className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Savings Rate</p>
                <p className="text-base font-bold text-amber-600 dark:text-amber-400">{savingsRate}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Insights Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <Card className="border-0 bg-card/80 backdrop-blur hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
              Spending Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Avg. Daily Spending</span>
              <span className="font-semibold">{formatCurrency(avgDailySpending)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Highest Spending Day</span>
              <span className="font-semibold text-rose-600 dark:text-rose-400">
                {highestDay.day ? `${highestDay.day} (${formatCurrency(highestDay.amount)})` : 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Income Transactions</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{incomeCount}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Expense Transactions</span>
              <span className="font-semibold text-rose-600 dark:text-rose-400">{expenseCount}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 border-0 bg-card/80 backdrop-blur hover-lift">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
              Top Spending Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topCategories.length > 0 ? (
              <div className="space-y-2.5">
                {topCategories.map((cat, idx) => {
                  const percentage = data.totalExpenses > 0
                    ? Math.round((cat.total / data.totalExpenses) * 100)
                    : 0;
                  return (
                    <div key={cat.categoryId} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div
                            className="h-3 w-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: cat.categoryColor }}
                          />
                          <span className="text-sm font-medium truncate">{cat.categoryName}</span>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                          <span className="text-sm font-semibold">{formatCurrency(cat.total)}</span>
                          <Badge variant="secondary" className="text-xs px-1.5 py-0">
                            {percentage}%
                          </Badge>
                        </div>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor: cat.categoryColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No expense data</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Spending Calendar Heatmap */}
      <SpendingCalendarHeatmap
        dailySpending={data.dailySpending}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
      />

      {/* Full Month Daily Chart */}
      <Card className="border-0 bg-card/80 backdrop-blur hover-lift">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Calendar className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
            Daily Spending Breakdown
          </CardTitle>
          <CardDescription className="text-xs">{monthName}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} barGap={0}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 9 }}
                  stroke="var(--muted-foreground)"
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    padding: '10px 14px',
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Bar dataKey="amount" fill="#ef4444" radius={[2, 2, 0, 0]} name="Spending" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* 6-Month Trend */}
      <Card className="border-0 bg-card/80 backdrop-blur hover-lift">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
            6-Month Income vs Savings Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    padding: '10px 14px',
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 4 }} name="Income" />
                <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444', r: 4 }} name="Expenses" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Account Summary */}
      <Card className="border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Wallet className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
            Account Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-2 text-muted-foreground font-medium">Account</th>
                  <th className="text-left py-2 px-2 text-muted-foreground font-medium">Type</th>
                  <th className="text-right py-2 px-2 text-muted-foreground font-medium">Balance</th>
                </tr>
              </thead>
              <tbody>
                {data.accountBreakdown.map((account) => (
                  <tr key={account.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                    <td className="py-2.5 px-2 font-medium">{account.name}</td>
                    <td className="py-2.5 px-2">
                      <Badge variant="secondary" className="text-xs">
                        {account.type.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className={`py-2.5 px-2 text-right font-semibold ${account.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {formatCurrency(account.balance)}
                    </td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="py-2.5 px-2" colSpan={2}>Total</td>
                  <td className={`py-2.5 px-2 text-right ${data.totalBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {formatCurrency(data.totalBalance)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
