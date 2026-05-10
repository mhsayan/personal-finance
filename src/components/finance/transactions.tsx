'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { api } from './api';
import { Transaction, Account, Category, TransactionType } from './types';
import { useAppStore } from './store';
import {
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  Search,
  Filter,
  Receipt,
  Calendar,
  Pencil,
} from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

interface TransactionFormData {
  amount: string;
  type: TransactionType;
  description: string;
  date: string;
  accountId: string;
  categoryId: string;
}

const emptyForm: TransactionFormData = {
  amount: '',
  type: 'EXPENSE',
  description: '',
  date: new Date().toISOString().split('T')[0],
  accountId: '',
  categoryId: '',
};

export function TransactionsView() {
  const { selectedMonth, selectedYear } = useAppStore();
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [form, setForm] = useState<TransactionFormData>(emptyForm);
  const [editForm, setEditForm] = useState<TransactionFormData & { id: string }>({ ...emptyForm, id: '' });
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterAccount, setFilterAccount] = useState<string>('all');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [txns, accs, cats] = await Promise.all([
        api.getTransactions({
          month: selectedMonth.toString(),
          year: selectedYear.toString(),
        }),
        api.getAccounts(),
        api.getCategories(),
      ]);
      setTransactions(txns);
      setAccounts(accs);
      setCategories(cats);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async () => {
    try {
      await api.createTransaction({
        amount: parseFloat(form.amount),
        type: form.type,
        description: form.description,
        date: form.date,
        accountId: form.accountId,
        categoryId: form.categoryId,
      });
      setDialogOpen(false);
      setForm(emptyForm);
      toast({ title: 'Transaction added', description: 'Your transaction has been recorded.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to create transaction', variant: 'destructive' });
    }
  };

  const handleEdit = async () => {
    try {
      await api.updateTransaction({
        id: editForm.id,
        amount: parseFloat(editForm.amount),
        type: editForm.type,
        description: editForm.description,
        date: editForm.date,
        accountId: editForm.accountId,
        categoryId: editForm.categoryId,
      });
      setEditDialogOpen(false);
      toast({ title: 'Transaction updated', description: 'Your transaction has been updated.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update transaction', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteTransaction(id);
      toast({ title: 'Transaction deleted', description: 'The transaction has been removed.' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete transaction', variant: 'destructive' });
    }
  };

  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch = t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.category.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || t.type === filterType;
    const matchesAccount = filterAccount === 'all' || t.accountId === filterAccount;
    return matchesSearch && matchesType && matchesAccount;
  });

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE');
  const incomeCategories = categories.filter((c) => c.type === 'INCOME');

  const TransactionForm = ({ formData, setFormData, onSubmit, submitLabel }: {
    formData: TransactionFormData;
    setFormData: (data: TransactionFormData) => void;
    onSubmit: () => void;
    submitLabel: string;
  }) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Select
          value={formData.type}
          onValueChange={(v) => {
            setFormData({ ...formData, type: v as TransactionType, categoryId: '' });
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="EXPENSE">Expense</SelectItem>
            <SelectItem value="INCOME">Income</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="number"
          step="0.01"
          placeholder="Amount"
          value={formData.amount}
          onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
        />
      </div>
      <Input
        placeholder="Description"
        value={formData.description}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
      />
      <Input
        type="date"
        value={formData.date}
        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
      />
      <Select
        value={formData.accountId}
        onValueChange={(v) => setFormData({ ...formData, accountId: v })}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select Account" />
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
        value={formData.categoryId}
        onValueChange={(v) => setFormData({ ...formData, categoryId: v })}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select Category" />
        </SelectTrigger>
        <SelectContent>
          {formData.type === 'EXPENSE'
            ? expenseCategories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))
            : incomeCategories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))
          }
        </SelectContent>
      </Select>
      <Button onClick={onSubmit} className="w-full bg-emerald-600 hover:bg-emerald-700">
        {submitLabel}
      </Button>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header with Add button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Transactions</h2>
          <p className="text-sm text-muted-foreground">{filteredTransactions.length} records</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700">
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Transaction</DialogTitle>
            </DialogHeader>
            <TransactionForm
              formData={form}
              setFormData={setForm}
              onSubmit={handleCreate}
              submitLabel="Add Transaction"
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[120px] h-9">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="EXPENSE">Expenses</SelectItem>
            <SelectItem value="INCOME">Income</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterAccount} onValueChange={setFilterAccount}>
          <SelectTrigger className="w-[150px] h-9">
            <SelectValue placeholder="Account" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Accounts</SelectItem>
            {accounts.map((acc) => (
              <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Transaction List */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filteredTransactions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Receipt className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No transactions found</p>
            <p className="text-sm text-muted-foreground mt-1">Add your first transaction to get started</p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="max-h-[calc(100vh-300px)]">
          <div className="space-y-2">
            {filteredTransactions.map((txn) => (
              <Card key={txn.id} className="shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${txn.category.color}15`, color: txn.category.color }}
                    >
                      {txn.type === 'INCOME' ? (
                        <ArrowUpRight className="h-5 w-5" />
                      ) : (
                        <ArrowDownRight className="h-5 w-5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{txn.description || txn.category.name}</p>
                        <Badge variant="secondary" className="text-xs px-1.5 py-0 flex-shrink-0">
                          {txn.category.name}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground">{txn.account.name}</span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(txn.date), 'MMM d, yyyy')}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-sm font-semibold ${txn.type === 'INCOME' ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {txn.type === 'INCOME' ? '+' : '-'}{formatCurrency(txn.amount)}
                      </span>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            setEditForm({
                              id: txn.id,
                              amount: txn.amount.toString(),
                              type: txn.type,
                              description: txn.description,
                              date: new Date(txn.date).toISOString().split('T')[0],
                              accountId: txn.accountId,
                              categoryId: txn.categoryId,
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
                          onClick={() => handleDelete(txn.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
          </DialogHeader>
          <TransactionForm
            formData={editForm}
            setFormData={(data) => setEditForm(data as typeof editForm)}
            onSubmit={handleEdit}
            submitLabel="Save Changes"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
