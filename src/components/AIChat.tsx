import { useState, useRef, useEffect } from 'react';
import { Transaction, Budget, ChatMessage, UserProfile } from '../types';
import { chatWithAssistant, predictNextMonthSpending } from '../services/gemini';
import { Send, Bot, User, Sparkles, TrendingUp, BrainCircuit } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { getCurrencySymbol } from '../lib/formatters';

interface AIChatProps {
  transactions: Transaction[];
  budgets: Budget[];
  userProfile: UserProfile | null;
}

export function AIChat({ transactions, budgets, userProfile }: AIChatProps) {
  const currencySymbol = getCurrencySymbol(userProfile?.currency);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: "Hello! I'm your FinVision AI assistant. How can I help you with your finances today?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState<{ prediction: number, justification: string } | null>(null);
  const [loadingPrediction, setLoadingPrediction] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    const response = await chatWithAssistant(userMsg, transactions, messages);
    setMessages(prev => [...prev, { role: 'model', text: response || "I'm sorry, I couldn't process that." }]);
    setLoading(false);
  };

  const handlePredict = async () => {
    setLoadingPrediction(true);
    const res = await predictNextMonthSpending(transactions);
    setPrediction(res);
    setLoadingPrediction(false);
  };

  return (
    <div className="h-full flex flex-col gap-6 pb-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">AI Assistant</h2>
        <button 
          onClick={handlePredict}
          disabled={loadingPrediction}
          className="glass-button flex items-center gap-2 bg-neon-blue/10 border-neon-blue/20 text-neon-blue"
        >
          <BrainCircuit className={`w-5 h-5 ${loadingPrediction ? 'animate-pulse' : ''}`} />
          Predict Next Month
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-0">
        {/* Chat Area */}
        <div className="lg:col-span-3 glass-card flex flex-col min-h-0">
          <div ref={scrollRef} className="flex-1 p-6 overflow-y-auto custom-scrollbar space-y-6">
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-3 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      msg.role === 'user' ? 'bg-neon-blue/20 text-neon-blue' : 'bg-neon-purple/20 text-neon-purple'
                    }`}>
                      {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                    </div>
                    <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                      msg.role === 'user' 
                        ? 'bg-neon-blue text-white shadow-lg shadow-neon-blue/10' 
                        : 'bg-white/5 border border-white/10 text-gray-200'
                    }`}>
                      <div className="markdown-body">
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {loading && (
              <div className="flex justify-start">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-neon-purple/20 text-neon-purple flex items-center justify-center">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl flex gap-1">
                    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 rounded-full bg-gray-500" />
                    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 rounded-full bg-gray-500" />
                    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 rounded-full bg-gray-500" />
                  </div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="p-4 border-t border-white/5 bg-white/5">
            <div className="relative">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about your finances..."
                className="glass-input w-full pr-14 py-4"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-neon-blue text-white rounded-xl shadow-lg shadow-neon-blue/20 disabled:opacity-50 transition-all"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-neon-blue" />
              <h3 className="font-semibold">Spending Prediction</h3>
            </div>
            {prediction ? (
              <div className="space-y-4">
                <div className="text-3xl font-bold text-neon-blue">{currencySymbol}{prediction.prediction.toLocaleString()}</div>
                <p className="text-sm text-gray-400 leading-relaxed">{prediction.justification}</p>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Click "Predict Next Month" to see AI-powered spending estimates.</p>
            )}
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-neon-purple" />
              <h3 className="font-semibold">Quick Queries</h3>
            </div>
            <div className="space-y-2">
              {[
                "Where did I spend the most?",
                "How can I save more?",
                "Analyze my food budget",
                "Compare this week to last"
              ].map((query, i) => (
                <button
                  key={i}
                  onClick={() => setInput(query)}
                  className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/5 text-xs text-gray-400 hover:bg-white/10 hover:text-white transition-all"
                >
                  {query}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
