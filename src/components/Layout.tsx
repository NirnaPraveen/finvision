import React from 'react';
import { LayoutDashboard, ReceiptText, PiggyBank, MessageSquareCode, LogOut, Wallet, Globe } from 'lucide-react';
import { FirebaseUser, db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { motion } from 'motion/react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: any) => void;
  onLogout: () => void;
  user: FirebaseUser;
}

export function Layout({ children, activeTab, onTabChange, onLogout, user }: LayoutProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ReceiptText },
    { id: 'budgets', label: 'Budgets', icon: PiggyBank },
    { id: 'ai', label: 'AI Assistant', icon: MessageSquareCode },
  ];

  const handleCurrencyChange = async (currency: string) => {
    try {
      await updateDoc(doc(db, 'users', user.uid), { currency });
    } catch (error) {
      console.error("Error updating currency:", error);
    }
  };

  return (
    <div className="flex h-screen bg-[#0a0b1e] overflow-hidden">
      {/* Sidebar */}
      <aside className="w-72 glass-card m-4 mr-2 flex flex-col">
        <div className="p-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-neon-blue to-neon-purple rounded-xl flex items-center justify-center shadow-lg shadow-neon-blue/20">
            <Wallet className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">FinVision <span className="neon-text">AI</span></h1>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 group ${
                  isActive 
                    ? 'bg-white/10 text-white shadow-lg border border-white/10' 
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? 'scale-110 text-neon-blue' : 'group-hover:scale-110'}`} />
                <span className="font-medium">{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-neon-blue shadow-[0_0_8px_rgba(0,210,255,0.8)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-6 mt-auto border-t border-white/5 space-y-4">
          <div className="px-2">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 block">Currency</label>
            <div className="flex gap-1 p-1 bg-white/5 rounded-lg border border-white/5">
              {['USD', 'INR', 'EUR', 'GBP'].map((curr) => (
                <button
                  key={curr}
                  onClick={() => handleCurrencyChange(curr)}
                  className="flex-1 py-1 text-[10px] font-bold rounded-md hover:bg-white/5 transition-colors"
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 px-2">
            <img 
              src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
              alt="Profile" 
              className="w-10 h-10 rounded-full border border-white/10"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.displayName}</p>
              <p className="text-xs text-gray-500 truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-gray-400 hover:text-neon-pink hover:bg-neon-pink/5 transition-all duration-300"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 m-4 ml-2 overflow-y-auto custom-scrollbar">
        {children}
      </main>
    </div>
  );
}
