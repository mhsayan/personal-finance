'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { api } from './api';
import { Account, Transfer } from './types';
import {
  Plus,
  ArrowRight,
  Trash2,
  Pencil,
  ArrowRightLeft,
  Landmark,
  Banknote,
  CreditCard,
  Wallet,
} from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useAppStore } from './store';
import { formatCurrency as formatCurrencyUtil } from './utils';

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

interface TransferFormData {
  amount: string;
  description: string;
  date: string;
  fromAccountId: string;
  toAccountId: string;
}

const emptyForm: TransferFormData = {
  amount: '',
  description: '',
  date: new Date().toISOString().split('T')[0],
  fromAccountId: '',
  toAccountId: '',
};

export function TransfersView() {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ fromAccountId: '', toAccountId: '', amount: '' });
  const [form, setForm] = useState<TransferFormData>(emptyForm);
  const [editForm, setEditForm] = useState<TransferFormData & { id: string }>({ ...emptyForm, id: '' });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [accs, txns] = await Promise.all([
        api.getAccounts(),
        api.getTransfers(),
      ]);
      setAccounts(accs);
      setTransfers(txns);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async () => {
    if (!form.amount || parseFloat(form.amount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid amount greater than 0', variant: 'destructive' });
      return;
    }
    if (!form.date) {
      toast({ title: 'Validation Error', description: 'Please select a date', variant: 'destructive' });
      return;
    }
    if (!form.fromAccountId) {
      toast({ title: 'Validation Error', description: 'Please select a source account', variant: 'destructive' });
      return;
    }
    if (!form.toAccountId) {
      toast({ title: 'Validation Error', description: 'Please select a destination account', variant: 'destructive' });
      return;
    }
    if (form.fromAccountId === form.toAccountId) {
      toast({ title: 'Validation Error', description: 'Source and destination accounts must be different', variant: 'destructive' });
      return;
    }
    try {
      await api.createTransfer({
        amount: parseFloat(form.amount),
        description: form.description,
        date: form.date,
        fromAccountId: form.fromAccountId,
        toAccountId: form.toAccountId,
      });
      setDialogOpen(false);
      setForm(emptyForm);
      toast({ title: 'Transfer completed', description: 'The transfer has been processed.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to create transfer', variant: 'destructive' });
    }
  };

  const handleEdit = async () => {
    if (!editForm.amount || parseFloat(editForm.amount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid amount greater than 0', variant: 'destructive' });
      return;
    }
    if (!editForm.date) {
      toast({ title: 'Validation Error', description: 'Please select a date', variant: 'destructive' });
      return;
    }
    if (!editForm.fromAccountId) {
      toast({ title: 'Validation Error', description: 'Please select a source account', variant: 'destructive' });
      return;
    }
    if (!editForm.toAccountId) {
      toast({ title: 'Validation Error', description: 'Please select a destination account', variant: 'destructive' });
      return;
    }
    if (editForm.fromAccountId === editForm.toAccountId) {
      toast({ title: 'Validation Error', description: 'Source and destination accounts must be different', variant: 'destructive' });
      return;
    }
    try {
      await api.updateTransfer({
        id: editForm.id,
        amount: parseFloat(editForm.amount),
        description: editForm.description,
        date: editForm.date,
        fromAccountId: editForm.fromAccountId,
        toAccountId: editForm.toAccountId,
      });
      setEditDialogOpen(false);
      toast({ title: 'Transfer updated', description: 'The transfer has been updated.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update transfer', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteTransfer(id);
      toast({ title: 'Transfer deleted', description: 'The transfer has been reversed.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete transfer', variant: 'destructive' });
    }
  };

  // Quick transfer options for credit card payments
  const bankAccounts = accounts.filter((a) => a.type === 'BANK');
  const cashAccounts = accounts.filter((a) => a.type === 'CASH');
  const creditCardAccounts = accounts.filter((a) => a.type === 'CREDIT_CARD');

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Transfers</h2>
          <p className="text-sm text-muted-foreground">Move money between accounts</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 press-effect">
              <Plus className="h-4 w-4 mr-1" /> New Transfer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Transfer</DialogTitle>
              <DialogDescription className="sr-only">Fill in the form below to create a new transfer between accounts.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {/* Step 1: Amount */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-emerald-600 dark:bg-emerald-700 text-white flex items-center justify-center text-xs font-bold">1</div>
                  <span className="text-sm font-medium">Amount & Details</span>
                </div>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Amount"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
                <Input
                  placeholder="Description (optional)"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>

              {/* Step connector */}
              <div className="flex justify-center">
                <div className="w-px h-6 bg-border" />
              </div>

              {/* Step 2: From Account */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-emerald-600 dark:bg-emerald-700 text-white flex items-center justify-center text-xs font-bold">2</div>
                  <span className="text-sm font-medium">From Account</span>
                </div>
                <Select
                  value={form.fromAccountId}
                  onValueChange={(v) => setForm({ ...form, fromAccountId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="From Account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name} ({formatCurrency(acc.balance)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Flow connector */}
              <div className="flex justify-center">
                <div className="h-8 w-8 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-200 dark:border-emerald-800 flex items-center justify-center">
                  <ArrowDown className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
              </div>

              {/* Step 3: To Account */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-emerald-600 dark:bg-emerald-700 text-white flex items-center justify-center text-xs font-bold">3</div>
                  <span className="text-sm font-medium">To Account</span>
                </div>
                <Select
                  value={form.toAccountId}
                  onValueChange={(v) => setForm({ ...form, toAccountId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="To Account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.name} ({formatCurrency(acc.balance)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={handleCreate} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect" disabled={!form.amount || parseFloat(form.amount) <= 0 || !form.date || !form.fromAccountId || !form.toAccountId || form.fromAccountId === form.toAccountId}>
                Complete Transfer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Quick Credit Card Payment */}
      {creditCardAccounts.length > 0 && (bankAccounts.length > 0 || cashAccounts.length > 0) && (
        <Card className="border-0 bg-gradient-to-r from-amber-50/80 via-orange-50/50 to-amber-50/30 dark:from-amber-950/40 dark:via-orange-950/20 dark:to-amber-950/10 backdrop-blur">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              Quick Credit Card Payment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              Pay your credit card bill directly from a bank account or cash
            </p>
            <div className="space-y-3">
              {creditCardAccounts.map((cc) => (
                <div key={cc.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${cc.color}15`, color: cc.color }}
                  >
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{cc.name}</p>
                    <p className="text-xs text-rose-500 dark:text-rose-400 font-medium">
                      Balance: {formatCurrency(cc.balance)}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {bankAccounts.map((bank) => (
                      <Button
                        key={`bank-${bank.id}`}
                        variant="outline"
                        size="sm"
                        className="text-xs h-7 press-effect"
                        onClick={() => {
                          setPaymentForm({ fromAccountId: bank.id, toAccountId: cc.id, amount: Math.abs(cc.balance).toString() });
                          setPaymentDialogOpen(true);
                        }}
                      >
                        <Landmark className="h-3 w-3 mr-1" />
                        {bank.name}
                      </Button>
                    ))}
                    {cashAccounts.map((cash) => (
                      <Button
                        key={`cash-${cash.id}`}
                        variant="outline"
                        size="sm"
                        className="text-xs h-7 press-effect"
                        onClick={() => {
                          setPaymentForm({ fromAccountId: cash.id, toAccountId: cc.id, amount: Math.abs(cc.balance).toString() });
                          setPaymentDialogOpen(true);
                        }}
                      >
                        <Banknote className="h-3 w-3 mr-1" />
                        {cash.name}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Transfer History */}
      <Card className="shadow-sm border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Transfer History</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : transfers.length === 0 ? (
            <div className="py-8 text-center">
              <ArrowRightLeft className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground text-sm">No transfers yet</p>
            </div>
          ) : (
            <ScrollArea className="max-h-[calc(100vh-450px)]">
              <div className="space-y-2">
                {transfers.map((transfer) => {
                  const FromIcon = getAccountIcon(transfer.fromAccount.type);
                  const ToIcon = getAccountIcon(transfer.toAccount.type);
                  return (
                    <div key={transfer.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                      <div
                        className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${transfer.fromAccount.color}15`, color: transfer.fromAccount.color }}
                      >
                        <FromIcon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1 text-sm">
                          <span className="font-medium truncate">{transfer.fromAccount.name}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                          <span className="font-medium truncate">{transfer.toAccount.name}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          {transfer.description && (
                            <span className="text-xs text-muted-foreground truncate">{transfer.description}</span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(transfer.date), 'MMM d, yyyy')}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-sm font-semibold">{formatCurrency(transfer.amount)}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            setEditForm({
                              id: transfer.id,
                              amount: transfer.amount.toString(),
                              description: transfer.description,
                              date: new Date(transfer.date).toISOString().split('T')[0],
                              fromAccountId: transfer.fromAccountId,
                              toAccountId: transfer.toAccountId,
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
                          onClick={() => handleDelete(transfer.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
      {/* Edit Transfer Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Transfer</DialogTitle>
            <DialogDescription className="sr-only">Edit the details of this transfer.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              type="number"
              step="0.01"
              placeholder="Amount"
              value={editForm.amount}
              onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
            />
            <Input
              placeholder="Description (optional)"
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            />
            <Input
              type="date"
              value={editForm.date}
              onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
            />
            <Select
              value={editForm.fromAccountId}
              onValueChange={(v) => setEditForm({ ...editForm, fromAccountId: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="From Account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name} ({formatCurrency(acc.balance)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={editForm.toAccountId}
              onValueChange={(v) => setEditForm({ ...editForm, toAccountId: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="To Account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name} ({formatCurrency(acc.balance)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={handleEdit}
              className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect"
              disabled={!editForm.amount || parseFloat(editForm.amount) <= 0 || !editForm.date || !editForm.fromAccountId || !editForm.toAccountId || editForm.fromAccountId === editForm.toAccountId}
            >
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Credit Card Payment</DialogTitle>
            <DialogDescription className="sr-only">Enter payment details for credit card bill.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-1">Amount</p>
              <Input
                type="number"
                step="0.01"
                placeholder="Payment amount"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Paying from {accounts.find(a => a.id === paymentForm.fromAccountId)?.name || 'account'} to {accounts.find(a => a.id === paymentForm.toAccountId)?.name || 'credit card'}
            </p>
            <Button
              onClick={async () => {
                if (!paymentForm.amount || parseFloat(paymentForm.amount) <= 0) return;
                try {
                  await api.createTransfer({
                    amount: parseFloat(paymentForm.amount),
                    description: `Credit card payment`,
                    date: new Date().toISOString().split('T')[0],
                    fromAccountId: paymentForm.fromAccountId,
                    toAccountId: paymentForm.toAccountId,
                  });
                  setPaymentDialogOpen(false);
                  toast({ title: 'Payment completed', description: `${formatCurrency(parseFloat(paymentForm.amount))} paid` });
                  fetchData();
                } catch (error) {
                  toast({ title: 'Error', description: 'Payment failed', variant: 'destructive' });
                }
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect"
              disabled={!paymentForm.amount || parseFloat(paymentForm.amount) <= 0}
            >
              Complete Payment
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ArrowDown({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M19 12l-7 7-7-7" />
    </svg>
  );
}
