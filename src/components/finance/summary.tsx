'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tooltip as TooltipUI, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { api } from './api';
import { DashboardData, Transaction, ImportResult } from './types';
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
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  FileText,
  Download,
  Upload,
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
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, formatISO, getDay, isToday as isTodayFn, getDate } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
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
    <Card className="border-0 rounded-2xl bg-card/80 backdrop-blur hover-lift">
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
              className="text-center text-xs font-semibold text-muted-foreground py-1"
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
          <span className="text-xs text-muted-foreground">Less</span>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded-sm bg-muted/40 dark:bg-muted/20" title="No spending" />
            <div className="h-3 w-3 rounded-sm bg-emerald-200 dark:bg-emerald-800/50" title="Low" />
            <div className="h-3 w-3 rounded-sm bg-emerald-400/70 dark:bg-emerald-600/50" title="Moderate" />
            <div className="h-3 w-3 rounded-sm bg-amber-300/80 dark:bg-amber-600/50" title="Medium" />
            <div className="h-3 w-3 rounded-sm bg-rose-400/80 dark:bg-rose-600/50" title="High" />
          </div>
          <span className="text-xs text-muted-foreground">More</span>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          <div className="text-center p-2 rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground">Max Day</p>
            <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
              {maxSpending > 0 ? formatCurrency(maxSpending) : '-'}
            </p>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground">Avg Day</p>
            <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
              {avgSpending > 0 ? formatCurrency(avgSpending) : '-'}
            </p>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground">Active Days</p>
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
  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('json');
  const [importData, setImportData] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleImport = async () => {
    if (!importData.trim()) {
      toast({ title: 'Validation Error', description: 'Please provide data to import', variant: 'destructive' });
      return;
    }
    try {
      setImporting(true);
      const result = await api.importData(importData, importFormat);
      setImportResult(result);
      if (result.errors.length === 0) {
        toast({ title: 'Import Complete', description: 'All data imported successfully!' });
      } else {
        toast({ title: 'Import Completed with Errors', description: `${result.errors.length} error(s) occurred`, variant: 'destructive' });
      }
      fetchData();
    } catch (error) {
      toast({ title: 'Import Failed', description: 'Failed to import data. Please check the format.', variant: 'destructive' });
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setImportData(text);
      if (file.name.endsWith('.csv')) {
        setImportFormat('csv');
      } else if (file.name.endsWith('.json')) {
        setImportFormat('json');
      }
    };
    reader.readAsText(file);
  };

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
    <div className="space-y-5 lg:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
            Financial Summary
          </h2>
          <p className="text-sm text-muted-foreground">{monthName}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={handlePrint} className="press-effect">
            <Printer className="h-4 w-4 mr-1" /> Print
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="press-effect"
            onClick={() => {
              setImportDialogOpen(true);
              setImportResult(null);
              setImportData('');
            }}
          >
            <Upload className="h-4 w-4 mr-1" />
            Import Data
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
        <Card className="border-0 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:bg-card/80 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-200 to-emerald-100 dark:from-emerald-800 dark:to-emerald-900 flex items-center justify-center">
                <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Balance</p>
                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(data.totalBalance)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:bg-card/80 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-200 to-emerald-100 dark:from-emerald-800 dark:to-emerald-900 flex items-center justify-center">
                <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Income</p>
                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(data.totalIncome)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-2xl bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:bg-card/80 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-rose-200 to-rose-100 dark:from-rose-800 dark:to-rose-900 flex items-center justify-center">
                <ArrowDownRight className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Expenses</p>
                <p className="text-base font-bold text-rose-600 dark:text-rose-400">{formatCurrency(data.totalExpenses)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 rounded-2xl bg-gradient-to-br from-amber-50/80 to-amber-50/30 dark:bg-card/80 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-200 to-amber-100 dark:from-amber-800 dark:to-amber-900 flex items-center justify-center">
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
        <Card className="border-0 rounded-2xl bg-card/80 backdrop-blur hover-lift">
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

        <Card className="lg:col-span-2 border-0 rounded-2xl bg-card/80 backdrop-blur hover-lift">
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
      <Card className="border-0 rounded-2xl bg-card/80 backdrop-blur hover-lift">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Calendar className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
            Daily Spending Breakdown
          </CardTitle>
          <CardDescription className="text-xs">{monthName}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ChartContainer
              config={{
                amount: { label: "Spending", color: "#ef4444" },
              }}
              className="w-full h-full"
            >
              <BarChart data={dailyData} barGap={0}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 9 }}
                  stroke="var(--muted-foreground)"
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) => formatCurrency(value as number)}
                    />
                  }
                />
                <Bar dataKey="amount" fill="var(--color-amount)" radius={[2, 2, 0, 0]} name="Spending" />
              </BarChart>
            </ChartContainer>
          </div>
        </CardContent>
      </Card>

      {/* 6-Month Trend */}
      <Card className="border-0 rounded-2xl bg-card/80 backdrop-blur hover-lift">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
            6-Month Income vs Savings Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ChartContainer
              config={{
                income: { label: "Income", color: "hsl(var(--chart-1, 142.1 76.2% 36.3%))" },
                expense: { label: "Expenses", color: "hsl(var(--chart-2, 346.8 77.2% 49.8%))" },
              }}
              className="w-full h-full"
            >
              <LineChart data={data.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) => formatCurrency(value as number)}
                    />
                  }
                />
                <Line type="monotone" dataKey="income" stroke="var(--color-income)" strokeWidth={2} dot={{ fill: 'var(--color-income)', r: 4 }} name="Income" />
                <Line type="monotone" dataKey="expense" stroke="var(--color-expense)" strokeWidth={2} dot={{ fill: 'var(--color-expense)', r: 4 }} name="Expenses" />
              </LineChart>
            </ChartContainer>
          </div>
        </CardContent>
      </Card>

      {/* Import Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
              Import Data
            </DialogTitle>
            <DialogDescription>Import your financial data from CSV or JSON files.</DialogDescription>
          </DialogHeader>

          {importResult ? (
            <div className="space-y-4">
              <Card className="border-0 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:bg-card/80 backdrop-blur">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-semibold">Import Summary</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex justify-between p-2 rounded-lg bg-muted/30">
                      <span className="text-muted-foreground">Accounts</span>
                      <span className="font-semibold">{importResult.accounts}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded-lg bg-muted/30">
                      <span className="text-muted-foreground">Transactions</span>
                      <span className="font-semibold">{importResult.transactions}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded-lg bg-muted/30">
                      <span className="text-muted-foreground">Categories</span>
                      <span className="font-semibold">{importResult.categories}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded-lg bg-muted/30">
                      <span className="text-muted-foreground">Budgets</span>
                      <span className="font-semibold">{importResult.budgets}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded-lg bg-muted/30">
                      <span className="text-muted-foreground">Goals</span>
                      <span className="font-semibold">{importResult.goals}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded-lg bg-muted/30">
                      <span className="text-muted-foreground">Recurring</span>
                      <span className="font-semibold">{importResult.recurring}</span>
                    </div>
                  </div>
                  {importResult.errors.length > 0 && (
                    <div className="mt-3">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                        <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">{importResult.errors.length} Error(s)</span>
                      </div>
                      <ScrollArea className="max-h-32">
                        <div className="space-y-1">
                          {importResult.errors.map((err, idx) => (
                            <p key={idx} className="text-xs text-muted-foreground">{err}</p>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </CardContent>
              </Card>
              <Button
                onClick={() => {
                  setImportDialogOpen(false);
                  setImportResult(null);
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect"
              >
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Format</label>
                <Select value={importFormat} onValueChange={(v) => setImportFormat(v as 'csv' | 'json')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="json">JSON</SelectItem>
                    <SelectItem value="csv">CSV</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Upload File</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json"
                  onChange={handleFileUpload}
                  className="w-full text-sm text-muted-foreground file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-emerald-50 file:text-emerald-700 dark:file:bg-emerald-950/40 dark:file:text-emerald-400 hover:file:bg-emerald-100 dark:hover:file:bg-emerald-950/60 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Or Paste Data</label>
                <textarea
                  className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none font-mono text-xs"
                  placeholder={importFormat === 'json' ? '{"accounts": [...], "transactions": [...]}' : 'ACCOUNTS\nID,Name,Type,...\n1,My Account,BANK,...'}
                  value={importData}
                  onChange={(e) => setImportData(e.target.value)}
                  rows={6}
                />
              </div>

              <Button
                onClick={handleImport}
                className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect"
                disabled={importing || !importData.trim()}
              >
                {importing ? (
                  <>
                    <span className="animate-spin mr-2">⏳</span> Importing...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-1" /> Import
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Account Summary */}
      <Card className="border-0 rounded-2xl">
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
