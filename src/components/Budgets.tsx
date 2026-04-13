import { useState } from 'react';
import { Budget, Transaction, UserProfile } from '../types';
import { FirebaseUser, db, Timestamp, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { Plus, Trash2, Target, AlertCircle, CheckCircle2, PiggyBank, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getCurrencySymbol } from '../lib/formatters';

interface BudgetsProps {
  budgets: Budget[];
  transactions: Transaction[];
  user: FirebaseUser;
  userProfile: UserProfile | null;
}

export function Budgets({ budgets, transactions, user, userProfile }: BudgetsProps) {
  const currencySymbol = getCurrencySymbol(userProfile?.currency);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    category: '',
    limit: '',
    month: new Date().toISOString().slice(0, 7) // YYYY-MM
  });

  const getSpendingForCategory = (category: string, month: string) => {
    return transactions
      .filter(t => {
        const tMonth = t.date.toDate().toISOString().slice(0, 7);
        return t.type === 'expense' && t.category.toLowerCase() === category.toLowerCase() && tMonth === month;
      })
      .reduce((acc, t) => acc + t.amount, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newBudget: Omit<Budget, 'id'> = {
        uid: user.uid,
        category: formData.category,
        limit: parseFloat(formData.limit),
        month: formData.month,
        createdAt: Timestamp.now()
      };
      await addDoc(collection(db, 'budgets'), newBudget);
      setIsAdding(false);
      setFormData({ category: '', limit: '', month: new Date().toISOString().slice(0, 7) });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'budgets');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'budgets', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'budgets');
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Budgets</h2>
        <button 
          onClick={() => setIsAdding(true)}
          className="glass-button flex items-center gap-2 bg-neon-purple/20 border-neon-purple/30 text-neon-purple hover:bg-neon-purple/30"
        >
          <Plus className="w-5 h-5" />
          Set Budget
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {budgets.map((budget) => {
          const spent = getSpendingForCategory(budget.category, budget.month);
          const percent = Math.min((spent / budget.limit) * 100, 100);
          const isOver = spent > budget.limit;

          return (
            <motion.div 
              key={budget.id}
              layout
              className="glass-card p-6 space-y-4 relative overflow-hidden group"
            >
              <div className="flex justify-between items-start">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <Target className="w-6 h-6 text-neon-purple" />
                </div>
                <button 
                  onClick={() => budget.id && handleDelete(budget.id)}
                  className="p-2 text-gray-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <h3 className="text-xl font-bold">{budget.category}</h3>
                <p className="text-sm text-gray-500">{budget.month}</p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Spent: {currencySymbol}{spent.toLocaleString()}</span>
                  <span className="font-bold">{currencySymbol}{budget.limit.toLocaleString()}</span>
                </div>
                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${percent}%` }}
                    className={`h-full rounded-full ${isOver ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]' : 'bg-neon-purple shadow-[0_0_8px_rgba(157,80,187,0.8)]'}`}
                  />
                </div>
              </div>

              <div className={`flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg w-fit ${isOver ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                {isOver ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                {isOver ? `Over budget by ${currencySymbol}${(spent - budget.limit).toLocaleString()}` : `${currencySymbol}${(budget.limit - spent).toLocaleString()} remaining`}
              </div>
            </motion.div>
          );
        })}
        {budgets.length === 0 && (
          <div className="col-span-full glass-card p-20 text-center space-y-4">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto">
              <PiggyBank className="w-8 h-8 text-gray-500" />
            </div>
            <p className="text-gray-500">No budgets set yet. Start by setting a limit for a category.</p>
          </div>
        )}
      </div>

      {/* Add Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-card p-8 max-w-md w-full space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold">Set Category Budget</h3>
                <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Category</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Food, Transport, Entertainment"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="glass-input w-full"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Monthly Limit</label>
                  <input 
                    type="number" 
                    required
                    placeholder="0.00"
                    value={formData.limit}
                    onChange={(e) => setFormData({ ...formData, limit: e.target.value })}
                    className="glass-input w-full text-2xl font-bold"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Month</label>
                  <input 
                    type="month" 
                    required
                    value={formData.month}
                    onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                    className="glass-input w-full"
                  />
                </div>

                <button type="submit" className="glass-button w-full bg-neon-purple text-white font-bold py-4 mt-4 shadow-lg shadow-neon-purple/20">
                  Set Budget
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
