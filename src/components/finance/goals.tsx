'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { api } from './api';
import { Goal } from './types';
import {
  Plus,
  Trash2,
  Pencil,
  Target,
  PiggyBank,
  Calendar,
  DollarSign,
  Trophy,
  TrendingUp,
} from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useAppStore } from './store';
import { formatCurrency as formatCurrencyUtil } from './utils';

function formatCurrency(amount: number): string {
  const { currency, currencySymbol } = useAppStore.getState();
  return formatCurrencyUtil(amount, currency, currencySymbol);
}

const goalColors = [
  '#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#84cc16', '#14b8a6',
];

const goalIcons = [
  { value: 'target', label: '🎯 Target' },
  { value: 'piggy-bank', label: '🐖 Piggy Bank' },
  { value: 'home', label: '🏠 Home' },
  { value: 'car', label: '🚗 Car' },
  { value: 'plane', label: '✈️ Travel' },
  { value: 'graduation-cap', label: '🎓 Education' },
  { value: 'laptop', label: '💻 Tech' },
  { value: 'heart', label: '❤️ Health' },
];

interface GoalFormData {
  name: string;
  targetAmount: string;
  currentAmount: string;
  deadline: string;
  color: string;
  icon: string;
}

const emptyForm: GoalFormData = {
  name: '',
  targetAmount: '',
  currentAmount: '0',
  deadline: '',
  color: goalColors[0],
  icon: 'target',
};

export function GoalsView() {
  const { toast } = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [contributeDialogOpen, setContributeDialogOpen] = useState(false);
  const [form, setForm] = useState<GoalFormData>(emptyForm);
  const [editForm, setEditForm] = useState<GoalFormData & { id: string }>({ ...emptyForm, id: '' });
  const [contributeForm, setContributeForm] = useState<{ id: string; amount: string }>({ id: '', amount: '' });

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getGoals();
      setGoals(data);
    } catch (error) {
      console.error('Failed to fetch goals:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Validation Error', description: 'Please enter a goal name', variant: 'destructive' });
      return;
    }
    if (!form.targetAmount || parseFloat(form.targetAmount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid target amount greater than 0', variant: 'destructive' });
      return;
    }
    try {
      await api.createGoal({
        name: form.name,
        targetAmount: parseFloat(form.targetAmount),
        currentAmount: parseFloat(form.currentAmount) || 0,
        deadline: form.deadline || null,
        color: form.color,
        icon: form.icon,
      });
      setDialogOpen(false);
      setForm(emptyForm);
      toast({ title: 'Goal created', description: `"${form.name}" has been added.` });
      fetchGoals();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to create goal', variant: 'destructive' });
    }
  };

  const handleEdit = async () => {
    if (!editForm.name.trim()) {
      toast({ title: 'Validation Error', description: 'Please enter a goal name', variant: 'destructive' });
      return;
    }
    if (!editForm.targetAmount || parseFloat(editForm.targetAmount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid target amount greater than 0', variant: 'destructive' });
      return;
    }
    try {
      await api.updateGoal({
        id: editForm.id,
        name: editForm.name,
        targetAmount: parseFloat(editForm.targetAmount),
        currentAmount: parseFloat(editForm.currentAmount),
        deadline: editForm.deadline || null,
        color: editForm.color,
        icon: editForm.icon,
      });
      setEditDialogOpen(false);
      toast({ title: 'Goal updated', description: `"${editForm.name}" has been updated.` });
      fetchGoals();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update goal', variant: 'destructive' });
    }
  };

  const handleContribute = async () => {
    if (!contributeForm.amount || parseFloat(contributeForm.amount) <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid contribution amount greater than 0', variant: 'destructive' });
      return;
    }
    try {
      const goal = goals.find((g) => g.id === contributeForm.id);
      if (!goal) return;
      const newAmount = goal.currentAmount + parseFloat(contributeForm.amount);
      await api.updateGoal({
        id: contributeForm.id,
        currentAmount: newAmount,
      });
      setContributeDialogOpen(false);
      setContributeForm({ id: '', amount: '' });
      toast({ title: 'Contribution added', description: `${formatCurrency(parseFloat(contributeForm.amount))} added to "${goal.name}"` });
      fetchGoals();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to add contribution', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteGoal(id);
      toast({ title: 'Goal deleted', description: 'The goal has been removed.' });
      fetchGoals();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete goal', variant: 'destructive' });
    }
  };

  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
  const completedGoals = goals.filter((g) => g.currentAmount >= g.targetAmount).length;
  const activeGoals = goals.length - completedGoals;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-0 bg-gradient-to-br from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Total Saved</p>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totalSaved)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-teal-50/80 to-teal-50/30 dark:from-teal-950/40 dark:to-teal-950/10 backdrop-blur">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Total Target</p>
            <p className="text-lg font-bold text-teal-600 dark:text-teal-400">{formatCurrency(totalTarget)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-amber-50/80 to-amber-50/30 dark:from-amber-950/40 dark:to-amber-950/10 backdrop-blur">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Active Goals</p>
            <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{activeGoals}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-purple-50/80 to-purple-50/30 dark:from-purple-950/40 dark:to-purple-950/10 backdrop-blur">
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">Completed</p>
            <p className="text-lg font-bold text-purple-600 dark:text-purple-400">{completedGoals}</p>
          </CardContent>
        </Card>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Savings Goals</h2>
          <p className="text-sm text-muted-foreground">Track your savings progress</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 press-effect">
              <Plus className="h-4 w-4 mr-1" /> New Goal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Savings Goal</DialogTitle>
              <DialogDescription className="sr-only">Fill in the form below to create a new savings goal.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Goal Name (e.g., Emergency Fund)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Target Amount"
                  value={form.targetAmount}
                  onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
                />
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Current Amount"
                  value={form.currentAmount}
                  onChange={(e) => setForm({ ...form, currentAmount: e.target.value })}
                />
              </div>
              <Input
                type="date"
                placeholder="Target Date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
              <div>
                <p className="text-sm font-medium mb-2">Color</p>
                <div className="flex gap-2 flex-wrap">
                  {goalColors.map((color) => (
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
              <Button onClick={handleCreate} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect" disabled={!form.name.trim() || !form.targetAmount || parseFloat(form.targetAmount) <= 0}>
                Create Goal
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Goal Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <Card className="border-0">
          <CardContent className="py-12 text-center">
            <PiggyBank className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No savings goals yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Create a goal to start tracking your savings
            </p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="max-h-[calc(100vh-350px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {goals.map((goal) => {
              const progress = goal.targetAmount > 0
                ? Math.round((goal.currentAmount / goal.targetAmount) * 100)
                : 0;
              const isComplete = progress >= 100;
              const remaining = goal.targetAmount - goal.currentAmount;
              const daysLeft = goal.deadline
                ? Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                : null;

              return (
                <Card key={goal.id} className={`hover-lift border-0 group ${isComplete ? 'bg-gradient-to-r from-emerald-50/80 to-emerald-50/30 dark:from-emerald-950/40 dark:to-emerald-950/10 backdrop-blur' : 'bg-gradient-to-r from-amber-50/80 to-amber-50/30 dark:from-amber-950/40 dark:to-amber-950/10 backdrop-blur'}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-12 w-12 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: `${goal.color}15` }}
                        >
                          <span className="text-xl">{isComplete ? '🏆' : '🎯'}</span>
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{goal.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge
                              variant={isComplete ? 'default' : 'secondary'}
                              className="text-xs"
                            >
                              {isComplete ? 'Complete' : `${progress}%`}
                            </Badge>
                            {daysLeft !== null && !isComplete && (
                              <span className="text-xs text-muted-foreground">
                                {daysLeft > 0 ? `${daysLeft}d left` : 'Overdue'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            setContributeForm({ id: goal.id, amount: '' });
                            setContributeDialogOpen(true);
                          }}
                        >
                          <DollarSign className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            setEditForm({
                              id: goal.id,
                              name: goal.name,
                              targetAmount: goal.targetAmount.toString(),
                              currentAmount: goal.currentAmount.toString(),
                              deadline: goal.deadline ? new Date(goal.deadline).toISOString().split('T')[0] : '',
                              color: goal.color,
                              icon: goal.icon,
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
                          onClick={() => handleDelete(goal.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <Progress
                      value={Math.min(progress, 100)}
                      className="h-3 mb-2"
                      indicatorClassName={isComplete ? 'bg-emerald-500' : 'bg-amber-500'}
                    />

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                        {formatCurrency(goal.currentAmount)} saved
                      </span>
                      <span className="text-muted-foreground">
                        {isComplete ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">Goal reached! 🎉</span>
                        ) : (
                          `${formatCurrency(remaining)} to go`
                        )}
                      </span>
                    </div>

                    {goal.deadline && !isComplete && (
                      <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>Target: {format(new Date(goal.deadline), 'MMM d, yyyy')}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      )}

      {/* Contribute Dialog */}
      <Dialog open={contributeDialogOpen} onOpenChange={setContributeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Contribution</DialogTitle>
            <DialogDescription className="sr-only">Enter an amount to add to your savings goal.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Add to your savings goal
            </p>
            <Input
              type="number"
              step="0.01"
              placeholder="Contribution Amount"
              value={contributeForm.amount}
              onChange={(e) => setContributeForm({ ...contributeForm, amount: e.target.value })}
            />
            <Button onClick={handleContribute} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect" disabled={!contributeForm.amount || parseFloat(contributeForm.amount) <= 0}>
              Add Contribution
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Goal</DialogTitle>
            <DialogDescription className="sr-only">Edit the details of this savings goal.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Goal Name"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                type="number"
                step="0.01"
                placeholder="Target Amount"
                value={editForm.targetAmount}
                onChange={(e) => setEditForm({ ...editForm, targetAmount: e.target.value })}
              />
              <Input
                type="number"
                step="0.01"
                placeholder="Current Amount"
                value={editForm.currentAmount}
                onChange={(e) => setEditForm({ ...editForm, currentAmount: e.target.value })}
              />
            </div>
            <Input
              type="date"
              value={editForm.deadline}
              onChange={(e) => setEditForm({ ...editForm, deadline: e.target.value })}
            />
            <div>
              <p className="text-sm font-medium mb-2">Color</p>
              <div className="flex gap-2 flex-wrap">
                {goalColors.map((color) => (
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
            <Button onClick={handleEdit} className="w-full bg-emerald-600 hover:bg-emerald-700 press-effect" disabled={!editForm.name.trim() || !editForm.targetAmount || parseFloat(editForm.targetAmount) <= 0}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
