'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useAppStore } from '@/components/finance/store';
import { DashboardView } from '@/components/finance/dashboard';
import { TransactionsView } from '@/components/finance/transactions';
import { AccountsView } from '@/components/finance/accounts';
import { TransfersView } from '@/components/finance/transfers';
import { BudgetsView } from '@/components/finance/budgets';
import { GoalsView } from '@/components/finance/goals';
import { CategoriesView } from '@/components/finance/categories';
import { SummaryView } from '@/components/finance/summary';
import { RecurringView } from '@/components/finance/recurring';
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
} from 'lucide-react';
import { format, addMonths, subMonths } from 'date-fns';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';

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
}

function SidebarContent({
  activeView,
  onViewChange,
  selectedMonth,
  selectedYear,
  onPrevMonth,
  onNextMonth,
  mobile = false,
}: SidebarContentProps) {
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

      <Separator />

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-0.5">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative press-effect ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-100 to-teal-50 text-emerald-700 dark:from-emerald-900/40 dark:to-teal-900/20 dark:text-emerald-300 shadow-sm'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-emerald-500" />
              )}
              <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
              {mobile && <span className="truncate">{item.label}</span>}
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
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md" onClick={onPrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-medium flex-1 text-center">
              {formatMonthYear(selectedMonth, selectedYear)}
            </span>
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md" onClick={onNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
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
  } = useAppStore();
  const { theme, setTheme } = useTheme();
  const seededRef = useRef(false);

  // Seed database on first load
  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    api.seedDatabase().catch(() => {
      // May already be seeded
    });
  }, []);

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
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 border-r bg-card/50 backdrop-blur-sm dot-grid-bg">
          <SidebarContent {...sidebarProps} mobile />
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-lg supports-[backdrop-filter]:bg-background/60">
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

              {/* Theme Toggle + Month Navigator - Mobile */}
              <div className="flex items-center gap-1 lg:hidden">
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
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handlePrevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-xs font-medium min-w-[80px] text-center">
                  {format(new Date(selectedYear, selectedMonth - 1), 'MMM yyyy')}
                </span>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {/* Theme Toggle + Month Navigator - Desktop */}
              <div className="hidden lg:flex items-center gap-2">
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
            <AnimatePresence mode="wait">
              <motion.div
                key={activeView}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
              >
                {renderView()}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden border-t bg-card/80 backdrop-blur-lg" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex items-center justify-around px-1 py-1">
          {navItems.slice(0, 4).map((item) => {
            const isActive = activeView === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all min-w-[52px] press-effect ${
                  isActive ? 'bg-emerald-50 dark:bg-emerald-900/30' : ''
                }`}
              >
                <Icon className={`h-5 w-5 transition-colors ${isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`} />
                <span className={`text-[10px] ${isActive ? 'font-semibold text-emerald-600 dark:text-emerald-400' : 'font-medium text-muted-foreground'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
          {/* More menu for remaining items */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all min-w-[52px] press-effect ${
                  ['budgets', 'goals', 'recurring', 'categories', 'summary'].includes(activeView) ? 'bg-emerald-50 dark:bg-emerald-900/30' : ''
                }`}
              >
                <MoreHorizontal className={`h-5 w-5 ${['budgets', 'goals', 'recurring', 'categories', 'summary'].includes(activeView) ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`} />
                <span className={`text-[10px] ${['budgets', 'goals', 'recurring', 'categories', 'summary'].includes(activeView) ? 'font-semibold text-emerald-600 dark:text-emerald-400' : 'font-medium text-muted-foreground'}`}>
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
