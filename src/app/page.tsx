'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useAppStore } from '@/components/finance/store';
import { DashboardView } from '@/components/finance/dashboard';
import { TransactionsView } from '@/components/finance/transactions';
import { AccountsView } from '@/components/finance/accounts';
import { TransfersView } from '@/components/finance/transfers';
import { BudgetsView } from '@/components/finance/budgets';
import { GoalsView } from '@/components/finance/goals';
import { api } from '@/components/finance/api';
import { ViewType } from '@/components/finance/types';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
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
} from 'lucide-react';
import { format, addMonths, subMonths } from 'date-fns';

const navItems: { id: ViewType; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: Receipt },
  { id: 'accounts', label: 'Accounts', icon: Landmark },
  { id: 'transfers', label: 'Transfers', icon: ArrowRightLeft },
  { id: 'budgets', label: 'Budgets', icon: Target },
  { id: 'goals', label: 'Goals', icon: PiggyBank },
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
  sidebarCollapsed?: boolean;
  mobile?: boolean;
}

function SidebarContent({
  activeView,
  onViewChange,
  selectedMonth,
  selectedYear,
  onPrevMonth,
  onNextMonth,
  sidebarCollapsed = false,
  mobile = false,
}: SidebarContentProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-4 flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-emerald-600 flex items-center justify-center flex-shrink-0">
          <Wallet className="h-5 w-5 text-white" />
        </div>
        {(!sidebarCollapsed || mobile) && (
          <div className="min-w-0">
            <h1 className="font-bold text-base truncate">FinanceTrack</h1>
            <p className="text-xs text-muted-foreground truncate">Personal Finance</p>
          </div>
        )}
      </div>

      <Separator />

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-1">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {(!sidebarCollapsed || mobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <Separator />

      {/* Month Selector */}
      {(!sidebarCollapsed || mobile) && (
        <div className="p-3">
          <p className="text-xs font-medium text-muted-foreground mb-2 px-1">Period</p>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onPrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-medium flex-1 text-center">
              {formatMonthYear(selectedMonth, selectedYear)}
            </span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onNextMonth}>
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
        <aside className="hidden lg:flex flex-col border-r bg-card w-64 flex-shrink-0 transition-all duration-300">
          <SidebarContent {...sidebarProps} />
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                {/* Mobile Menu */}
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="lg:hidden">
                      <Menu className="h-5 w-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-64 p-0">
                    <SheetHeader className="sr-only">
                      <SheetTitle>Navigation Menu</SheetTitle>
                    </SheetHeader>
                    <SidebarContent {...sidebarProps} mobile />
                  </SheetContent>
                </Sheet>

                {/* Mobile Logo */}
                <div className="flex items-center gap-2 lg:hidden">
                  <div className="h-8 w-8 rounded-lg bg-emerald-600 flex items-center justify-center">
                    <Wallet className="h-4 w-4 text-white" />
                  </div>
                  <span className="font-bold text-sm">FinanceTrack</span>
                </div>

                {/* View Title - Desktop */}
                <h2 className="hidden lg:block font-semibold text-lg">
                  {navItems.find((item) => item.id === activeView)?.label}
                </h2>
              </div>

              {/* Month Navigator - Mobile */}
              <div className="flex items-center gap-1 lg:hidden">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handlePrevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-xs font-medium">
                  {format(new Date(selectedYear, selectedMonth - 1), 'MMM yyyy')}
                </span>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {/* Month Navigator - Desktop */}
              <div className="hidden lg:flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handlePrevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-medium min-w-[130px] text-center">
                  {formatMonthYear(selectedMonth, selectedYear)}
                </span>
                <Button variant="outline" size="sm" onClick={handleNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </header>

          {/* Content Area */}
          <div className="flex-1 p-4 lg:p-6">
            {renderView()}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden border-t bg-card safe-area-bottom">
        <div className="flex items-center justify-around px-2 py-1">
          {navItems.slice(0, 5).map((item) => {
            const isActive = activeView === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg transition-all min-w-[56px] ${
                  isActive ? 'text-emerald-600' : 'text-muted-foreground'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-emerald-600' : ''}`} />
                <span className={`text-[10px] font-medium ${isActive ? 'text-emerald-600' : ''}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
          {/* Goals button */}
          <button
            onClick={() => setActiveView('goals')}
            className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg transition-all min-w-[56px] ${
              activeView === 'goals' ? 'text-emerald-600' : 'text-muted-foreground'
            }`}
          >
            <PiggyBank className={`h-5 w-5 ${activeView === 'goals' ? 'text-emerald-600' : ''}`} />
            <span className={`text-[10px] font-medium ${activeView === 'goals' ? 'text-emerald-600' : ''}`}>
              Goals
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
