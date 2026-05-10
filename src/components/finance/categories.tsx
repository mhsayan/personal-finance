'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { api } from './api';
import { Category, CategoryType } from './types';
import {
  Plus,
  Trash2,
  Tag,
  ArrowUpRight,
  ArrowDownRight,
  FolderOpen,
  AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const categoryColors = [
  '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e',
  '#14b8a6', '#06b6d4', '#0ea5e9', '#6366f1', '#8b5cf6',
  '#d946ef', '#ec4899', '#f43f5e', '#6b7280',
];

interface CategoryWithCount extends Category {
  _count?: { transactions: number; budgets: number };
}

export function CategoriesView() {
  const { toast } = useToast();
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    icon: 'tag',
    color: categoryColors[0],
    type: 'EXPENSE' as CategoryType,
  });

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getCategories();
      setCategories(data as CategoryWithCount[]);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Validation Error', description: 'Please enter a category name', variant: 'destructive' });
      return;
    }
    try {
      await api.createCategory(form);
      setDialogOpen(false);
      setForm({ name: '', icon: 'tag', color: categoryColors[0], type: 'EXPENSE' });
      toast({ title: 'Category created', description: `"${form.name}" has been added.` });
      fetchCategories();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to create category', variant: 'destructive' });
    }
  };

  const handleDelete = async (cat: CategoryWithCount) => {
    const txCount = cat._count?.transactions || 0;
    if (txCount > 0) {
      toast({
        title: 'Cannot Delete',
        description: `"${cat.name}" has ${txCount} transaction(s). Delete or reassign them first.`,
        variant: 'destructive',
      });
      return;
    }
    try {
      await api.deleteCategory(cat.id);
      toast({ title: 'Category deleted', description: `"${cat.name}" has been removed.` });
      fetchCategories();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete category';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    }
  };

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE');
  const incomeCategories = categories.filter((c) => c.type === 'INCOME');

  const renderCategoryItem = (cat: CategoryWithCount) => {
    const txCount = cat._count?.transactions || 0;
    return (
      <div
        key={cat.id}
        className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-all border border-transparent hover:border-border/50 group"
      >
        <div
          className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${cat.color}15`, color: cat.color }}
        >
          <Tag className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium truncate block">{cat.name}</span>
          {txCount > 0 && (
            <span className="text-xs text-muted-foreground">{txCount} transaction{txCount !== 1 ? 's' : ''}</span>
          )}
        </div>
        <div className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
        <Button
          variant="ghost"
          size="icon"
          className={`h-7 w-7 text-muted-foreground hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity ${txCount > 0 ? 'cursor-not-allowed' : ''}`}
          onClick={() => handleDelete(cat)}
          title={txCount > 0 ? 'Cannot delete: has transactions' : 'Delete category'}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Categories</h2>
          <p className="text-sm text-muted-foreground">Manage income and expense categories</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 press-effect">
              <Plus className="h-4 w-4 mr-1" /> Add Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Category</DialogTitle>
              <DialogDescription className="sr-only">Fill in the form below to create a new category.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Category Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Select
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v as CategoryType })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Category Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXPENSE">Expense</SelectItem>
                  <SelectItem value="INCOME">Income</SelectItem>
                </SelectContent>
              </Select>
              <div>
                <p className="text-sm font-medium mb-2">Color</p>
                <div className="flex gap-2 flex-wrap">
                  {categoryColors.map((color) => (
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
                Create Category
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-0 bg-gradient-to-br from-rose-50/80 to-rose-50/30 dark:from-rose-950/40 dark:to-rose-950/10 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center">
                <ArrowDownRight className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Expense Categories</p>
                <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{expenseCategories.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur hover-lift">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Income Categories</p>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{incomeCategories.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Info banner */}
      <Card className="border-0 bg-gradient-to-r from-amber-50/80 to-orange-50/30 dark:from-amber-950/40 dark:to-orange-950/10 backdrop-blur">
        <CardContent className="p-3 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Categories with existing transactions cannot be deleted. Remove or reassign transactions first.
          </p>
        </CardContent>
      </Card>

      {/* Expense Categories */}
      <Card className="border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ArrowDownRight className="h-4 w-4 text-rose-500 dark:text-rose-400" />
            Expense Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {expenseCategories.map(renderCategoryItem)}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Income Categories */}
      <Card className="border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
            Income Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {incomeCategories.map(renderCategoryItem)}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
