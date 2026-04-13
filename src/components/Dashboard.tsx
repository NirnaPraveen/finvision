import { Transaction, Budget, UserProfile } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Sparkles, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { getFinancialInsights } from '../services/gemini';

import { getCurrencySymbol } from '../lib/formatters';

interface DashboardProps {
  transactions: Transaction[];
  budgets: Budget[];
  userProfile: UserProfile | null;
}

export function Dashboard({ transactions, budgets, userProfile }: DashboardProps) {
  const currencySymbol = getCurrencySymbol(userProfile?.currency);
  const [insights, setInsights] = useState<string[]>([]);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const balance = totalIncome - totalExpenses;

  // Category breakdown for Pie Chart
  const categoryData = transactions
    .filter(t => t.type === 'expense')
    .reduce((acc: any[], t) => {
      const existing = acc.find(item => item.name === t.category);
      if (existing) {
        existing.value += t.amount;
      } else {
        acc.push({ name: t.category, value: t.amount });
      }
      return acc;
    }, []);

  // Monthly trends for Bar Chart
  const monthlyData = transactions.reduce((acc: any[], t) => {
    const month = t.date.toDate().toLocaleString('default', { month: 'short' });
    const existing = acc.find(item => item.name === month);
    if (existing) {
      if (t.type === 'income') existing.income += t.amount;
      else existing.expense += t.amount;
    } else {
      acc.push({ 
        name: month, 
        income: t.type === 'income' ? t.amount : 0, 
        expense: t.type === 'expense' ? t.amount : 0 
      });
    }
    return acc;
  }, []).reverse().slice(-6);

  useEffect(() => {
    async function fetchInsights() {
      if (transactions.length > 0) {
        setLoadingInsights(true);
        const aiInsights = await getFinancialInsights(transactions, budgets);
        setInsights(aiInsights);
        setLoadingInsights(false);
      }
    }
    fetchInsights();
  }, [transactions.length]);

  const COLORS = ['#00d2ff', '#9d50bb', '#ff0080', '#ff8c00', '#00ff87'];

  return (
    <div className="space-y-6 pb-10">
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="Total Balance" 
          amount={balance} 
          symbol={currencySymbol}
          icon={DollarSign} 
          color="from-neon-blue to-neon-purple" 
          trend={balance >= 0 ? 'up' : 'down'}
        />
        <StatCard 
          title="Total Income" 
          amount={totalIncome} 
          symbol={currencySymbol}
          icon={TrendingUp} 
          color="from-emerald-400 to-cyan-400" 
          trend="up"
        />
        <StatCard 
          title="Total Expenses" 
          amount={totalExpenses} 
          symbol={currencySymbol}
          icon={TrendingDown} 
          color="from-rose-400 to-orange-400" 
          trend="down"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Charts */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6 h-[400px]">
            <h3 className="text-lg font-semibold mb-6">Monthly Trends</h3>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(10, 11, 30, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card p-6 h-[350px]">
              <h3 className="text-lg font-semibold mb-4">Category Breakdown</h3>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(10, 11, 30, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-card p-6 overflow-hidden">
              <div className="flex items-center gap-2 mb-6">
                <Sparkles className="w-5 h-5 text-neon-blue" />
                <h3 className="text-lg font-semibold">AI Insights</h3>
              </div>
              <div className="space-y-4">
                {loadingInsights ? (
                  Array(3).fill(0).map((_, i) => (
                    <div key={i} className="h-16 bg-white/5 animate-pulse rounded-xl" />
                  ))
                ) : insights.length > 0 ? (
                  insights.map((insight, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="p-4 bg-white/5 border border-white/5 rounded-xl text-sm text-gray-300 flex items-start gap-3"
                    >
                      <div className="w-2 h-2 mt-1.5 rounded-full bg-neon-blue shadow-[0_0_8px_rgba(0,210,255,0.8)]" />
                      {insight}
                    </motion.div>
                  ))
                ) : (
                  <p className="text-gray-500 text-sm text-center py-10">Add transactions to see AI insights.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="glass-card p-6 flex flex-col">
          <h3 className="text-lg font-semibold mb-6">Recent Transactions</h3>
          <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pr-2">
            {transactions.slice(0, 10).map((t, i) => (
              <div key={t.id || i} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${t.type === 'income' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                    {t.type === 'income' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{t.category}</p>
                    <p className="text-xs text-gray-500">{t.date.toDate().toLocaleDateString()}</p>
                  </div>
                </div>
                <p className={`text-sm font-bold ${t.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {t.type === 'income' ? '+' : '-'}{currencySymbol}{t.amount.toLocaleString()}
                </p>
              </div>
            ))}
            {transactions.length === 0 && (
              <p className="text-gray-500 text-sm text-center py-20">No transactions yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, amount, symbol, icon: Icon, color, trend }: any) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="glass-card p-6 relative overflow-hidden group"
    >
      <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${color} opacity-10 blur-3xl group-hover:opacity-20 transition-opacity`} />
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl bg-gradient-to-br ${color} shadow-lg`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${trend === 'up' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
          {trend === 'up' ? '+2.4%' : '-1.2%'}
        </span>
      </div>
      <div>
        <p className="text-gray-400 text-sm mb-1">{title}</p>
        <h2 className="text-3xl font-bold tracking-tight">{symbol}{amount.toLocaleString()}</h2>
      </div>
    </motion.div>
  );
}
