'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { api } from './api';
import { Account, AccountType, Transaction } from './types';
import {
  Plus,
  Landmark,
  Banknote,
  CreditCard,
  Wallet,
  Trash2,
  Pencil,
  ArrowRightLeft,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Shield,
  Minus,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAppStore } from './store';
import { formatCurrency as formatCurrencyUtil, getRelativeTime as getRelativeTimeUtil } from './utils';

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

function getAccountTypeLabel(type: string) {
  switch (type) {
    case 'BANK': return 'Bank';
    case 'CASH': return 'Cash';
    case 'CREDIT_CARD': return 'Credit Card';
    default: return type;
  }
}

function getAccountGradient(type: string) {
  switch (type) {
    case 'BANK': return 'bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur';
    case 'CASH': return 'bg-gradient-to-br from-amber-50/80 to-amber-50/30 dark:from-amber-950/40 dark:to-amber-950/10 backdrop-blur';
    case 'CREDIT_CARD': return 'bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:from-rose-950/40 dark:to-rose-950/10 backdrop-blur';
    default: return '';
  }
}

function getRelativeTime(dateString: string): string {
  return getRelativeTimeUtil(dateString);
}

const accountColors = [
  '#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#84cc16', '#14b8a6',
];

const TYPE_COLORS: Record<string, string> = {
  BANK: '#10b981',
  CASH: '#f59e0b',
  CREDIT_CARD: '#ef4444',
};

interface AccountFormData {
  name: string;
  type: AccountType;
  balance: string;
  color: string;
}

const emptyForm: AccountFormData = {
  name: '',
  type: 'BANK',
  balance: '0',
  color: accountColors[0],
};

export function AccountsView() {
  const { setActiveView } = useAppStore();
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Record<string, Transaction[]>>({});
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [form, setForm] = useState<AccountFormData>(emptyForm);
  const [editForm, setEditForm] = useState<AccountFormData & { id: string }>({ ...emptyForm, id: '' });

  const fetchAccounts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getAccounts();
      setAccounts(data);

      // Fetch recent transactions for each account (last 2 per account)
      const txnPromises = data.map(async (acc) => {
        try {
          const txns = await api.getTransactions({ accountId: acc.id });
          return { accountId: acc.id, txns: txns.slice(0, 2) };
        } catch {
          return { accountId: acc.id, txns: [] as Transaction[] };
        }
      });
      const txnResults = await Promise.all(txnPromises);
      const txnMap: Record<string, Transaction[]> = {};
      txnResults.forEach((result) => {
        txnMap[result.accountId] = result.txns;
      });
      setRecentTransactions(txnMap);
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Validation Error', description: 'Please enter an account name', variant: 'destructive' });
      return;
    }
    try {
      await api.createAccount({
        name: form.name,
        type: form.type,
        balance: parseFloat(form.balance) || 0,
        color: form.color,
      });
      setDialogOpen(false);
      setForm(emptyForm);
      toast({ title: 'Account created', description: `${form.name} has been added.` });
      fetchAccounts();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to create account', variant: 'destructive' });
    }
  };

  const handleEdit = async () => {
    if (!editForm.name.trim()) {
      toast({ title: 'Validation Error', description: 'Please enter an account name', variant: 'destructive' });
      return;
    }
    try {
      await api.updateAccount({
        id: editForm.id,
        name: editForm.name,
        type: editForm.type,
        balance: parseFloat(editForm.balance) || 0,
        color: editForm.color,
      });
      setEditDialogOpen(false);
      toast({ title: 'Account updated', description: `${editForm.name} has been updated.` });
      fetchAccounts();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update account', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteAccount(id);
      toast({ title: 'Account deleted', description: 'The account has been removed.' });
      fetchAccounts();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete account', variant: 'destructive' });
    }
  };

  const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
  const bankTotal = accounts.filter((a) => a.type === 'BANK').reduce((sum, a) => sum + a.balance, 0);
  const cashTotal = accounts.filter((a) => a.type === 'CASH').reduce((sum, a) => sum + a.balance, 0);
  const creditTotal = accounts.filter((a) => a.type === 'CREDIT_CARD').reduce((sum, a) => sum + a.balance, 0);

  // Quick stats calculations
  const totalAssets = bankTotal + cashTotal;
  const totalLiabilities = Math.abs(creditTotal);
  const netWorth = totalAssets - totalLiabilities;
  const netWorthPositive = netWorth >= 0;

  // Account type breakdown percentages (based on absolute balance)
  const absTotalBalance = accounts.reduce((sum, acc) => sum + Math.abs(acc.balance), 0);
  const typeBreakdown = [
    { type: 'BANK', label: 'Bank', total: bankTotal, color: TYPE_COLORS.BANK, icon: Landmark },
    { type: 'CASH', label: 'Cash', total: cashTotal, color: TYPE_COLORS.CASH, icon: Banknote },
    { type: 'CREDIT_CARD', label: 'Credit Card', total: creditTotal, color: TYPE_COLORS.CREDIT_CARD, icon: CreditCard },
  ].filter(t => accounts.some(a => a.type === t.type));

  return (
    <div className="space-y-4">
      {/* Net Worth Indicator */}
      <Card className="bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-emerald-50/30 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-emerald-950/10 backdrop-blur">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Total Net Worth</p>
            <p className={`text-2xl font-bold ${totalBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {formatCurrency(totalBalance)}
            </p>
          </div>
          <div className="h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
            <TrendingUp className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="h-6 w-6 rounded-md bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                <Landmark className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-xs text-muted-foreground">Total Assets</p>
            </div>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totalAssets)}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Bank + Cash</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:from-rose-950/40 dark:to-rose-950/10">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="h-6 w-6 rounded-md bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center">
                <CreditCard className="h-3 w-3 text-rose-600 dark:text-rose-400" />
              </div>
              <p className="text-xs text-muted-foreground">Liabilities</p>
            </div>
            <p className={`text-lg font-bold ${totalLiabilities > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {formatCurrency(totalLiabilities)}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Credit Cards</p>
          </CardContent>
        </Card>
        <Card className={`border-0 shadow-sm ${netWorthPositive ? 'bg-gradient-to-br from-teal-50/80 to-teal-50/30 dark:from-teal-950/40 dark:to-teal-950/10' : 'bg-gradient-to-br from-orange-50/80 to-orange-50/30 dark:from-orange-950/40 dark:to-orange-950/10'}`}>
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <div className={`h-6 w-6 rounded-md flex items-center justify-center ${netWorthPositive ? 'bg-teal-100 dark:bg-teal-900/40' : 'bg-orange-100 dark:bg-orange-900/40'}`}>
                <Shield className={`h-3 w-3 ${netWorthPositive ? 'text-teal-600 dark:text-teal-400' : 'text-orange-600 dark:text-orange-400'}`} />
              </div>
              <p className="text-xs text-muted-foreground">Net Worth</p>
            </div>
            <div className="flex items-center gap-1.5">
              <p className={`text-lg font-bold ${netWorthPositive ? 'text-teal-600 dark:text-teal-400' : 'text-orange-600 dark:text-orange-400'}`}>
                {formatCurrency(netWorth)}
              </p>
              <div className={`flex items-center ${netWorthPositive ? 'text-emerald-500' : 'text-orange-500'}`}>
                {netWorthPositive ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">Assets − Liabilities</p>
          </CardContent>
        </Card>
      </div>

      {/* Summary + Account Type Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Total Balance</p>
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totalBalance)}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Bank Accounts</p>
              <p className="text-lg font-bold text-teal-600 dark:text-teal-400">{formatCurrency(bankTotal)}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Cash</p>
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{formatCurrency(cashTotal)}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Credit Cards</p>
              <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{formatCurrency(creditTotal)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Account Type Breakdown */}
        <Card className="border-0 shadow-sm bg-card/80 backdrop-blur">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm font-semibold">Balance Distribution</CardTitle>
          </CardHeader>
          <CardContent className="pb-3 px-4">
            <div className="space-y-2.5">
              {typeBreakdown.map((tb) => {
                const pct = absTotalBalance > 0 ? Math.round((Math.abs(tb.total) / absTotalBalance) * 100) : 0;
                const Icon = tb.icon;
                return (
                  <div key={tb.type} className="flex items-center gap-3">
                    <div
                      className="h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${tb.color}15`, color: tb.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium">{tb.label}</span>
                        <span className="text-xs text-muted-foreground">{formatCurrency(tb.total)} ({pct}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted/50 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-out"
                          style={{
                            width: `${Math.max(pct, 2)}%`,
                            backgroundColor: tb.color,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Accounts</h2>
          <p className="text-sm text-muted-foreground">{accounts.length} accounts</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveView('transfers')}
          >
            <ArrowRightLeft className="h-4 w-4 mr-1" /> Transfer
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 press-effect">
                <Plus className="h-4 w-4 mr-1" /> Add
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Account</DialogTitle>
                <DialogDescription className="sr-only">Fill in the form below to add a new account.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Account Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as AccountType })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Account Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BANK">Bank</SelectItem>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="CREDIT_CARD">Credit Card</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Initial Balance"
                  value={form.balance}
                  onChange={(e) => setForm({ ...form, balance: e.target.value })}
                />
                <div>
                  <p className="text-sm font-medium mb-2">Color</p>
                  <div className="flex gap-2 flex-wrap">
                    {accountColors.map((color) => (
                      <button
                        key={color}
                        className={`h-8 w-8 rounded-full border-2 transition-all ${
                          form.color === color ? 'border-foreground scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => setForm({ ...form, color })}
                      />
                    ))}
                  </div>
                </div>
                <Button onClick={handleCreate} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect" disabled={!form.name.trim()}>
                  Create Account
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Account Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Wallet className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No accounts yet</p>
            <p className="text-sm text-muted-foreground mt-1">Add your first account to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {accounts.map((account) => {
            const Icon = getAccountIcon(account.type);
            const accountTxns = recentTransactions[account.id] || [];
            return (
              <Card key={account.id} className={`hover-lift group border-b-2 ${getAccountGradient(account.type)}`} style={{ borderBottomColor: account.color }}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-11 w-11 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${account.color}15`, color: account.color }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{account.name}</p>
                        <Badge variant="secondary" className="text-xs mt-0.5">
                          {getAccountTypeLabel(account.type)}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditForm({
                            id: account.id,
                            name: account.name,
                            type: account.type as AccountType,
                            balance: account.balance.toString(),
                            color: account.color,
                          });
                          setEditDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-rose-500 hover:text-rose-700"
                        onClick={() => handleDelete(account.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2">
                    <p className="text-xs text-muted-foreground">Balance</p>
                    <p className={`text-xl font-bold ${account.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {formatCurrency(account.balance)}
                    </p>
                  </div>

                  {/* Recent Activity */}
                  {accountTxns.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border/50">
                      <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-2">Recent Activity</p>
                      <div className="space-y-1.5">
                        {accountTxns.map((txn) => (
                          <div key={txn.id} className="flex items-center gap-2">
                            <div
                              className="h-5 w-5 rounded flex items-center justify-center flex-shrink-0"
                              style={{ backgroundColor: `${txn.category.color}15`, color: txn.category.color }}
                            >
                              {txn.type === 'INCOME' ? (
                                <ArrowUpRight className="h-3 w-3" />
                              ) : (
                                <ArrowDownRight className="h-3 w-3" />
                              )}
                            </div>
                            <span className="text-xs truncate flex-1 min-w-0">
                              {txn.description || txn.category.name}
                            </span>
                            <span className={`text-xs font-medium flex-shrink-0 ${txn.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                              {txn.type === 'INCOME' ? '+' : '-'}{formatCurrency(txn.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Account</DialogTitle>
            <DialogDescription className="sr-only">Edit the details of this account.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Account Name"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            />
            <Select value={editForm.type} onValueChange={(v) => setEditForm({ ...editForm, type: v as AccountType })}>
              <SelectTrigger>
                <SelectValue placeholder="Account Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BANK">Bank</SelectItem>
                <SelectItem value="CASH">Cash</SelectItem>
                <SelectItem value="CREDIT_CARD">Credit Card</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="number"
              step="0.01"
              placeholder="Balance"
              value={editForm.balance}
              onChange={(e) => setEditForm({ ...editForm, balance: e.target.value })}
            />
            <div>
              <p className="text-sm font-medium mb-2">Color</p>
              <div className="flex gap-2 flex-wrap">
                {accountColors.map((color) => (
                  <button
                    key={color}
                    className={`h-8 w-8 rounded-full border-2 transition-all ${
                      editForm.color === color ? 'border-foreground scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setEditForm({ ...editForm, color })}
                  />
                ))}
              </div>
            </div>
            <Button onClick={handleEdit} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect" disabled={!editForm.name.trim()}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
