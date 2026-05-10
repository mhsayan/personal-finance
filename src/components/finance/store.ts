import { create } from 'zustand';
import { ViewType } from './types';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'BDT';

export const CURRENCY_MAP: Record<CurrencyCode, { symbol: string; label: string; locale: string }> = {
  USD: { symbol: '$', label: 'US Dollar', locale: 'en-US' },
  EUR: { symbol: '€', label: 'Euro', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'British Pound', locale: 'en-GB' },
  JPY: { symbol: '¥', label: 'Japanese Yen', locale: 'ja-JP' },
  BDT: { symbol: '৳', label: 'Bangladeshi Taka', locale: 'bn-BD' },
};

interface AppState {
  activeView: ViewType;
  setActiveView: (view: ViewType) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  selectedMonth: number;
  selectedYear: number;
  setSelectedMonth: (month: number) => void;
  setSelectedYear: (year: number) => void;
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  currencySymbol: string;
  setCurrencySymbol: (symbol: string) => void;
}

const now = new Date();

export const useAppStore = create<AppState>((set) => ({
  activeView: 'dashboard',
  setActiveView: (view) => set({ activeView: view }),
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  selectedMonth: now.getMonth() + 1,
  selectedYear: now.getFullYear(),
  setSelectedMonth: (month) => set({ selectedMonth: month }),
  setSelectedYear: (year) => set({ selectedYear: year }),
  currency: 'USD',
  setCurrency: (currency) => set({ currency, currencySymbol: CURRENCY_MAP[currency].symbol }),
  currencySymbol: '$',
  setCurrencySymbol: (symbol) => set({ currencySymbol: symbol }),
}));
