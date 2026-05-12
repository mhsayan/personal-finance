'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useAppStore } from '@/components/finance/store';
import { api } from '@/components/finance/api';
import { ViewType } from '@/components/finance/types';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  LayoutDashboard,
  Receipt,
  Landmark,
  ArrowRightLeft,
  Target,
  PiggyBank,
  Menu,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Tag,
  FileText,
  MoreHorizontal,
  Moon,
  Sun,
  Sparkles,
  Calendar,
  Repeat,
  Loader2,
  Settings,
  RotateCcw,
  Bell,
  AlertTriangle,
  CreditCard,
  TrendingUp,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { format, addMonths, subMonths } from 'date-fns';
import { useTheme } from 'next-themes';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CURRENCY_MAP, CurrencyCode } from '@/components/finance/store';
import { Budget, Account, Goal, RecurringTransaction } from '@/components/finance/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDistanceToNow } from 'date-fns';
import { formatCurrency as formatCurrencyUtil } from '@/components/finance/utils';

// Notification types
interface Notification {
  id: string;
  type: 'alert' | 'reminder' | 'milestone';
  icon: typeof Bell;
  iconColor: string;
  iconBg: string;
  title: string;
  description: string;
  timestamp: string;
  navigateTo: ViewType;
  read: boolean;
}

function formatCurrency(amount: number): string {
  const { currency, currencySymbol } = useAppStore.getState();
  return formatCurrencyUtil(amount, currency, currencySymbol);
}

// Dynamic imports to reduce initial bundle size and prevent OOM during compilation
const DashboardView = dynamic(() => import('@/components/finance/dashboard').then(m => ({ default: m.DashboardView })), { ssr: false, loading: () => <ViewLoader /> });
const TransactionsView = dynamic(() => import('@/components/finance/transactions').then(m => ({ default: m.TransactionsView })), { ssr: false, loading: () => <ViewLoader /> });
const AccountsView = dynamic(() => import('@/components/finance/accounts').then(m => ({ default: m.AccountsView })), { ssr: false, loading: () => <ViewLoader /> });
const TransfersView = dynamic(() => import('@/components/finance/transfers').then(m => ({ default: m.TransfersView })), { ssr: false, loading: () => <ViewLoader /> });
const BudgetsView = dynamic(() => import('@/components/finance/budgets').then(m => ({ default: m.BudgetsView })), { ssr: false, loading: () => <ViewLoader /> });
const GoalsView = dynamic(() => import('@/components/finance/goals').then(m => ({ default: m.GoalsView })), { ssr: false, loading: () => <ViewLoader /> });
const CategoriesView = dynamic(() => import('@/components/finance/categories').then(m => ({ default: m.CategoriesView })), { ssr: false, loading: () => <ViewLoader /> });
const SummaryView = dynamic(() => import('@/components/finance/summary').then(m => ({ default: m.SummaryView })), { ssr: false, loading: () => <ViewLoader /> });
const RecurringView = dynamic(() => import('@/components/finance/recurring').then(m => ({ default: m.RecurringView })), { ssr: false, loading: () => <ViewLoader /> });

function ViewLoader() {
  return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
    </div>
  );
}

const navItems: { id: ViewType; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: Receipt },
  { id: 'accounts', label: 'Accounts', icon: Landmark },
  { id: 'transfers', label: 'Transfers', icon: ArrowRightLeft },
  { id: 'budgets', label: 'Budgets', icon: Target },
  { id: 'goals', label: 'Goals', icon: PiggyBank },
  { id: 'recurring', label: 'Recurring', icon: Repeat },
  { id: 'categories', label: 'Categories', icon: Tag },
  { id: 'summary', label: 'Summary', icon: FileText },
];

function formatMonthYear(month: number, year: number): string {
  return format(new Date(year, month - 1), 'MMMM yyyy');
}

interface SidebarContentProps {
  activeView: ViewType;
  onViewChange: (view: ViewType) => void;
  selectedMonth: number;
  selectedYear: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  mobile?: boolean;
  badges?: Record<string, 'amber' | 'red' | null>;
}

function SidebarContent({
  activeView,
  onViewChange,
  selectedMonth,
  selectedYear,
  onPrevMonth,
  onNextMonth,
  mobile = false,
  badges = {},
}: SidebarContentProps) {
  // Defer greeting to client-only to avoid hydration mismatch
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMounted(true); }, []);

  const getGreeting = () => {
    if (!mounted) return ''; // Prevent server/client mismatch
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  // Current month spending summary for sidebar
  const monthLabel = format(new Date(selectedYear, selectedMonth - 1), 'MMMM');

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/20">
          <Wallet className="h-5 w-5 text-white" />
        </div>
        {mobile && (
          <div className="min-w-0">
            <h1 className="font-bold text-base truncate">FinanceTrack</h1>
            <p className="text-xs text-muted-foreground truncate">Personal Finance</p>
          </div>
        )}
      </div>

      {/* Personalized Greeting */}
      <div className="px-4 pb-3">
        <div className="rounded-xl bg-gradient-to-r from-emerald-50/80 to-teal-50/50 dark:from-emerald-950/40 dark:to-teal-950/20 p-3.5">
          <p className="text-sm font-semibold text-gradient-emerald">Hi there 👋</p>
          <p className="text-xs text-muted-foreground mt-0.5" suppressHydrationWarning>{getGreeting()}{mounted ? ' · ' : ''}{monthLabel} spending</p>
        </div>
      </div>

      <Separator />

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-0.5">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          const Icon = item.icon;
          const badge = badges[item.id];
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative press-effect ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-100 to-teal-50 text-emerald-700 dark:from-emerald-900/40 dark:to-teal-900/20 dark:text-emerald-300 shadow-sm tracking-wide'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 rounded-r-full bg-emerald-500" />
              )}
              <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
              {mobile && <span className="truncate">{item.label}</span>}
              {badge && (
                <div
                  className={`ml-auto h-2.5 w-2.5 rounded-full flex-shrink-0 ${
                    badge === 'amber' ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  title={badge === 'amber' ? 'Budget alert: >80% used' : 'Credit card balance > 0'}
                />
              )}
            </button>
          );
        })}
      </nav>

      <Separator />

      {/* Month Selector */}
      {mobile && (
        <div className="p-3">
          <p className="text-xs font-medium text-muted-foreground mb-2 px-1 flex items-center gap-1">
            <Calendar className="h-3 w-3" /> Period
          </p>
          <div className="flex items-center gap-1 bg-muted/30 rounded-lg p-1">
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md press-effect" onClick={onPrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-medium flex-1 text-center">
              {formatMonthYear(selectedMonth, selectedYear)}
            </span>
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md press-effect" onClick={onNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="p-4 border-t border-border/50">
        <p className="text-xs opacity-60 text-muted-foreground text-center">
          FinanceTrack v1.0 • Built with ❤️
        </p>
      </div>
    </div>
  );
}

interface SettingsDialogContentProps {
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  resetting: boolean;
  onResetData: () => void;
}

function SettingsDialogContent({ currency, setCurrency, resetting, onResetData }: SettingsDialogContentProps) {
  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-emerald-500" />
          Settings
        </DialogTitle>
        <DialogDescription>
          Manage your app preferences and data.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-6 py-2">
        {/* Currency Selector */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Currency</label>
          <Select value={currency} onValueChange={(val) => setCurrency(val as CurrencyCode)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select currency" />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(CURRENCY_MAP) as CurrencyCode[]).map((code) => (
                <SelectItem key={code} value={code}>
                  {CURRENCY_MAP[code].symbol} {code} — {CURRENCY_MAP[code].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Currency symbol: <span className="font-semibold">{CURRENCY_MAP[currency].symbol}</span>
          </p>
        </div>

        <Separator />

        {/* Reset Data */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Data Management</label>
          <p className="text-xs text-muted-foreground">
            Reset all data to demo values. This will replace your current data.
          </p>
          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            onClick={onResetData}
            disabled={resetting}
          >
            {resetting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RotateCcw className="h-4 w-4 mr-2" />
            )}
            {resetting ? 'Resetting...' : 'Reset Data'}
          </Button>
        </div>

        <Separator />

        {/* Version Info */}
        <div className="text-center text-xs text-muted-foreground space-y-0.5">
          <p className="font-medium">FinanceTrack v1.0.0</p>
          <p>Built with Next.js 16 &amp; shadcn/ui</p>
        </div>
      </div>
    </DialogContent>
  );
}

interface NotificationDropdownContentProps {
  notifications: Notification[];
  onNotificationClick: (notification: Notification) => void;
  onMarkAllRead: () => void;
  unreadCount: number;
}

function NotificationDropdownContent({ notifications, onNotificationClick, onMarkAllRead, unreadCount }: NotificationDropdownContentProps) {
  const alertNotifs = notifications.filter((n) => n.type === 'alert');
  const reminderNotifs = notifications.filter((n) => n.type === 'reminder');
  const milestoneNotifs = notifications.filter((n) => n.type === 'milestone');

  const formatTimestamp = (ts: string) => {
    try {
      return formatDistanceToNow(new Date(ts), { addSuffix: true });
    } catch {
      return '';
    }
  };

  const renderGroup = (label: string, Icon: typeof Bell, items: Notification[]) => {
    if (items.length === 0) return null;
    return (
      <>
        <DropdownMenuLabel className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 py-2">
          <Icon className="h-3.5 w-3.5" />
          {label}
          <span className="ml-auto bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 text-[10px] font-medium">{items.length}</span>
        </DropdownMenuLabel>
        {items.map((n) => {
          const NIcon = n.icon;
          return (
            <DropdownMenuItem
              key={n.id}
              className={`flex items-start gap-3 px-3 py-2.5 cursor-pointer transition-colors ${!n.read ? 'bg-muted/50' : ''}`}
              onClick={() => onNotificationClick(n)}
            >
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${n.iconBg}`}>
                <NIcon className={`h-4 w-4 ${n.iconColor}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{n.title}</p>
                  {!n.read && (
                    <div className="h-2 w-2 rounded-full bg-emerald-500 flex-shrink-0" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{n.description}</p>
                <p className="text-[10px] text-muted-foreground/60 mt-1">{formatTimestamp(n.timestamp)}</p>
              </div>
            </DropdownMenuItem>
          );
        })}
      </>
    );
  };

  return (
    <ScrollArea className="max-h-[400px]">
      <div className="flex items-center justify-between px-3 py-2.5 border-b">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-emerald-500" />
          <span className="text-sm font-semibold">Notifications</span>
          {unreadCount > 0 && (
            <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 rounded-full px-1.5 py-0.5 text-[10px] font-semibold">{unreadCount} new</span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={(e) => { e.stopPropagation(); onMarkAllRead(); }}
            className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors press-effect"
          >
            Mark all read
          </button>
        )}
      </div>
      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 px-4">
          <div className="h-12 w-12 rounded-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center mb-3">
            <Bell className="h-6 w-6 text-emerald-500" />
          </div>
          <p className="text-sm font-medium">All caught up!</p>
          <p className="text-xs text-muted-foreground mt-1">No new notifications right now</p>
        </div>
      ) : (
        <>
          {renderGroup('Alerts', AlertTriangle, alertNotifs)}
          {alertNotifs.length > 0 && (reminderNotifs.length > 0 || milestoneNotifs.length > 0) && <DropdownMenuSeparator />}
          {renderGroup('Reminders', Clock, reminderNotifs)}
          {reminderNotifs.length > 0 && milestoneNotifs.length > 0 && <DropdownMenuSeparator />}
          {renderGroup('Milestones', CheckCircle2, milestoneNotifs)}
        </>
      )}
    </ScrollArea>
  );
}

export default function FinanceTracker() {
  const {
    activeView,
    setActiveView,
    selectedMonth,
    selectedYear,
    setSelectedMonth,
    setSelectedYear,
    currency,
    setCurrency,
  } = useAppStore();
  const { theme, setTheme } = useTheme();
  const seededRef = useRef(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [budgets, setBudgets] = useState<(Budget & { spent?: number; percentage?: number })[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
  const [notificationsRead, setNotificationsRead] = useState<Set<string>>(new Set());

  // Seed database on first load
  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    api.seedDatabase().catch(() => {
      // May already be seeded
    });
  }, []);

  // Fetch budgets, accounts, goals, and recurring for notifications
  useEffect(() => {
    const fetchBadgeData = async () => {
      try {
        const [budgetsData, accountsData, goalsData, recurringData] = await Promise.all([
          api.getBudgets({ month: String(selectedMonth), year: String(selectedYear) }),
          api.getAccounts(),
          api.getGoals(),
          api.getRecurringTransactions(),
        ]);
        setBudgets(budgetsData);
        setAccounts(accountsData);
        setGoals(goalsData);
        setRecurring(recurringData);
      } catch {
        // Silently fail for notifications
      }
    };
    fetchBadgeData();
  }, [selectedMonth, selectedYear]);

  // Compute notifications from all financial data
  const notifications = useMemo<Notification[]>(() => {
    const now = new Date();
    const result: Notification[] = [];

    // Budget alerts (categories > 80% used)
    budgets.forEach((b) => {
      if ((b.percentage ?? 0) >= 80) {
        result.push({
          id: `budget-${b.id}`,
          type: 'alert',
          icon: AlertTriangle,
          iconColor: (b.percentage ?? 0) >= 100 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400',
          iconBg: (b.percentage ?? 0) >= 100 ? 'bg-rose-100 dark:bg-rose-900/40' : 'bg-amber-100 dark:bg-amber-900/40',
          title: (b.percentage ?? 0) >= 100 ? 'Budget Exceeded!' : 'Budget Warning',
          description: `${b.category.name}: ${b.percentage}% used (${formatCurrency(b.spent ?? 0)} / ${formatCurrency(b.amount)})`,
          timestamp: now.toISOString(),
          navigateTo: 'budgets',
          read: notificationsRead.has(`budget-${b.id}`),
        });
      }
    });

    // Credit card debt alerts
    accounts.filter((a) => a.type === 'CREDIT_CARD' && a.balance > 0).forEach((a) => {
      result.push({
        id: `credit-${a.id}`,
        type: 'alert',
        icon: CreditCard,
        iconColor: 'text-rose-600 dark:text-rose-400',
        iconBg: 'bg-rose-100 dark:bg-rose-900/40',
        title: 'Credit Card Balance',
        description: `${a.name} has an outstanding balance of ${formatCurrency(a.balance)}`,
        timestamp: now.toISOString(),
        navigateTo: 'accounts',
        read: notificationsRead.has(`credit-${a.id}`),
      });
    });

    // Low savings rate alert
    const totalIncome = accounts.reduce((sum, a) => sum + (a.type !== 'CREDIT_CARD' ? a.balance : 0), 0);
    const totalExpenses = budgets.reduce((sum, b) => sum + (b.spent ?? 0), 0);
    const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : 0;
    if (savingsRate < 20 && totalIncome > 0) {
      result.push({
        id: 'savings-rate-low',
        type: 'alert',
        icon: TrendingUp,
        iconColor: 'text-orange-600 dark:text-orange-400',
        iconBg: 'bg-orange-100 dark:bg-orange-900/40',
        title: 'Low Savings Rate',
        description: `Your savings rate is ${savingsRate}% — aim for at least 20%`,
        timestamp: now.toISOString(),
        navigateTo: 'dashboard',
        read: notificationsRead.has('savings-rate-low'),
      });
    }

    // Recurring transaction reminders
    recurring.filter((r) => r.isActive).forEach((r) => {
      const nextRun = r.nextRunAt ? new Date(r.nextRunAt) : null;
      if (nextRun) {
        const daysUntil = Math.ceil((nextRun.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (daysUntil <= 7 && daysUntil >= 0) {
          result.push({
            id: `recurring-${r.id}`,
            type: 'reminder',
            icon: Clock,
            iconColor: 'text-teal-600 dark:text-teal-400',
            iconBg: 'bg-teal-100 dark:bg-teal-900/40',
            title: 'Upcoming Transaction',
            description: `${r.description || r.category.name}: ${formatCurrency(r.amount)} ${r.type === 'INCOME' ? 'income' : 'expense'} ${daysUntil === 0 ? 'today' : `in ${daysUntil} day${daysUntil > 1 ? 's' : ''}`}`,
            timestamp: nextRun.toISOString(),
            navigateTo: 'recurring',
            read: notificationsRead.has(`recurring-${r.id}`),
          });
        }
      }
    });

    // Goal completion notifications
    goals.forEach((g) => {
      const progress = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
      if (progress >= 100) {
        result.push({
          id: `goal-complete-${g.id}`,
          type: 'milestone',
          icon: CheckCircle2,
          iconColor: 'text-emerald-600 dark:text-emerald-400',
          iconBg: 'bg-emerald-100 dark:bg-emerald-900/40',
          title: 'Goal Achieved! 🎉',
          description: `Congratulations! You've reached your "${g.name}" goal of ${formatCurrency(g.targetAmount)}`,
          timestamp: g.updatedAt,
          navigateTo: 'goals',
          read: notificationsRead.has(`goal-complete-${g.id}`),
        });
      } else if (progress >= 75) {
        result.push({
          id: `goal-near-${g.id}`,
          type: 'milestone',
          icon: Target,
          iconColor: 'text-teal-600 dark:text-teal-400',
          iconBg: 'bg-teal-100 dark:bg-teal-900/40',
          title: 'Almost There!',
          description: `${g.name} is ${progress}% complete — ${formatCurrency(g.targetAmount - g.currentAmount)} to go`,
          timestamp: g.updatedAt,
          navigateTo: 'goals',
          read: notificationsRead.has(`goal-near-${g.id}`),
        });
      }
    });

    // Sort: alerts first, then reminders, then milestones
    const typeOrder = { alert: 0, reminder: 1, milestone: 2 };
    result.sort((a, b) => typeOrder[a.type] - typeOrder[b.type]);

    return result;
  }, [budgets, accounts, goals, recurring, notificationsRead]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    setNotificationsRead(new Set(notifications.map((n) => n.id)));
  };

  const handleNotificationClick = (notification: Notification) => {
    setNotificationsRead((prev) => new Set([...prev, notification.id]));
    setActiveView(notification.navigateTo);
  };

  // Compute sidebar badges from notifications
  const badges = useMemo<Record<string, 'amber' | 'red' | null>>(() => {
    const result: Record<string, 'amber' | 'red' | null> = {};
    const hasOverBudget = budgets.some((b) => (b.percentage ?? 0) > 80);
    if (hasOverBudget) result.budgets = 'amber';
    const hasCreditCardDebt = accounts.some((a) => a.type === 'CREDIT_CARD' && a.balance > 0);
    if (hasCreditCardDebt) result.accounts = 'red';
    return result;
  }, [budgets, accounts]);

  const handlePrevMonth = () => {
    const d = subMonths(new Date(selectedYear, selectedMonth - 1), 1);
    setSelectedMonth(d.getMonth() + 1);
    setSelectedYear(d.getFullYear());
  };

  const handleNextMonth = () => {
    const d = addMonths(new Date(selectedYear, selectedMonth - 1), 1);
    setSelectedMonth(d.getMonth() + 1);
    setSelectedYear(d.getFullYear());
  };

  const handleResetData = async () => {
    setResetting(true);
    try {
      await api.seedDatabase();
      setSettingsOpen(false);
      window.location.reload();
    } catch {
      // Ignore errors
    } finally {
      setResetting(false);
    }
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard': return <DashboardView />;
      case 'transactions': return <TransactionsView />;
      case 'accounts': return <AccountsView />;
      case 'transfers': return <TransfersView />;
      case 'budgets': return <BudgetsView />;
      case 'goals': return <GoalsView />;
      case 'categories': return <CategoriesView />;
      case 'summary': return <SummaryView />;
      case 'recurring': return <RecurringView />;
      default: return <DashboardView />;
    }
  };

  const sidebarProps = {
    activeView,
    onViewChange: setActiveView,
    selectedMonth,
    selectedYear,
    onPrevMonth: handlePrevMonth,
    onNextMonth: handleNextMonth,
    badges,
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 border-r bg-card/50 backdrop-blur-sm dot-grid-bg sticky top-0 h-screen overflow-y-auto">
          <SidebarContent {...sidebarProps} mobile />
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-lg supports-[backdrop-filter]:bg-background/60 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                {/* Mobile Menu */}
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="lg:hidden press-effect">
                      <Menu className="h-5 w-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-64 p-0 shadow-2xl">
                    <SheetHeader className="sr-only">
                      <SheetTitle>Navigation Menu</SheetTitle>
                    </SheetHeader>
                    <SidebarContent {...sidebarProps} mobile />
                  </SheetContent>
                </Sheet>

                {/* Mobile Logo */}
                <div className="flex items-center gap-2 lg:hidden">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-500/20">
                    <Wallet className="h-4 w-4 text-white" />
                  </div>
                  <span className="font-bold text-sm">FinanceTrack</span>
                </div>

                {/* View Title - Desktop */}
                <h2 className="hidden lg:flex items-center gap-2 font-semibold text-lg">
                  <Sparkles className="h-4 w-4 text-emerald-500" />
                  {navItems.find((item) => item.id === activeView)?.label}
                </h2>
              </div>

              {/* Notifications + Theme Toggle + Month Navigator - Mobile */}
              <div className="flex items-center gap-1 lg:hidden">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 press-effect relative">
                      <Bell className="h-4 w-4" />
                      {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-rose-500 shadow-sm text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-background">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                      <span className="sr-only">Notifications</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-80 p-0">
                    <NotificationDropdownContent
                      notifications={notifications}
                      onNotificationClick={handleNotificationClick}
                      onMarkAllRead={handleMarkAllRead}
                      unreadCount={unreadCount}
                    />
                  </DropdownMenuContent>
                </DropdownMenu>
                <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 press-effect">
                      <Settings className="h-4 w-4" />
                      <span className="sr-only">Settings</span>
                    </Button>
                  </DialogTrigger>
                  <SettingsDialogContent
                    currency={currency}
                    setCurrency={setCurrency}
                    resetting={resetting}
                    onResetData={handleResetData}
                  />
                </Dialog>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 press-effect"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                >
                  <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                  <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                  <span className="sr-only">Toggle theme</span>
                </Button>
                <Separator orientation="vertical" className="h-5" />
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handlePrevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-xs font-medium min-w-[80px] text-center">
                  {format(new Date(selectedYear, selectedMonth - 1), 'MMM yyyy')}
                </span>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {/* Notifications + Theme Toggle + Month Navigator - Desktop */}
              <div className="hidden lg:flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 press-effect relative">
                      <Bell className="h-4 w-4" />
                      {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-rose-500 shadow-sm text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-background">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                      <span className="sr-only">Notifications</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-96 p-0">
                    <NotificationDropdownContent
                      notifications={notifications}
                      onNotificationClick={handleNotificationClick}
                      onMarkAllRead={handleMarkAllRead}
                      unreadCount={unreadCount}
                    />
                  </DropdownMenuContent>
                </DropdownMenu>
                <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 press-effect">
                      <Settings className="h-4 w-4" />
                      <span className="sr-only">Settings</span>
                    </Button>
                  </DialogTrigger>
                  <SettingsDialogContent
                    currency={currency}
                    setCurrency={setCurrency}
                    resetting={resetting}
                    onResetData={handleResetData}
                  />
                </Dialog>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 press-effect"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                >
                  <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                  <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                  <span className="sr-only">Toggle theme</span>
                </Button>
                <Separator orientation="vertical" className="h-5 mr-1" />
                <Button variant="outline" size="sm" className="rounded-full press-effect" onClick={handlePrevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-medium min-w-[130px] text-center">
                  {formatMonthYear(selectedMonth, selectedYear)}
                </span>
                <Button variant="outline" size="sm" className="rounded-full press-effect" onClick={handleNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </header>

          {/* Content Area */}
          <div className="flex-1 p-4 lg:p-6 dot-grid-bg overflow-hidden">
            <div key={activeView} className="animate-fadeIn">
              {renderView()}
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden border-t bg-card/90 backdrop-blur-xl supports-[backdrop-filter]:bg-card/80" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="grid grid-cols-5 items-center px-2 py-1.5">
          {navItems.slice(0, 4).map((item) => {
            const isActive = activeView === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-all press-effect ${
                  isActive ? 'tab-bounce' : ''
                } ${isActive ? 'bg-emerald-50 dark:bg-emerald-900/30' : ''}`}
              >
                <div className="relative flex items-center justify-center h-6 w-6">
                  <Icon className={`h-[22px] w-[22px] transition-colors ${isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`} />
                  {isActive && (
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1 w-4 rounded-full bg-emerald-500 badge-pulse" />
                  )}
                </div>
                <span className={`text-[10px] leading-tight ${isActive ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'font-medium text-muted-foreground'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
          {/* More menu for remaining items */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-all press-effect ${
                  ['budgets', 'goals', 'recurring', 'categories', 'summary'].includes(activeView) ? 'tab-bounce bg-emerald-50 dark:bg-emerald-900/30' : ''
                }`}
              >
                <div className="relative flex items-center justify-center h-6 w-6">
                  <MoreHorizontal className={`h-[22px] w-[22px] ${['budgets', 'goals', 'recurring', 'categories', 'summary'].includes(activeView) ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`} />
                  {['budgets', 'goals', 'recurring', 'categories', 'summary'].includes(activeView) && (
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1 w-4 rounded-full bg-emerald-500 badge-pulse" />
                  )}
                </div>
                <span className={`text-[10px] leading-tight ${['budgets', 'goals', 'recurring', 'categories', 'summary'].includes(activeView) ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'font-medium text-muted-foreground'}`}>
                  More
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {navItems.slice(4).map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <DropdownMenuItem
                    key={item.id}
                    onClick={() => setActiveView(item.id)}
                    className={`cursor-pointer ${isActive ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : ''}`}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {item.label}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </nav>
    </div>
  );
}
