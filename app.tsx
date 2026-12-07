import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  loadCollection,
  saveCollection,
  loadSetting,
  saveSetting
} from './database';
import { 
  LayoutDashboard, 
  Receipt, 
  PieChart, 
  PiggyBank, 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  Banknote,
  ShieldCheck, 
  Sun, 
  Moon, 
  Accessibility, 
  Eye, 
  Activity, 
  Volume2,
  VolumeX, 
  Menu,
  ChevronRight, 
  CheckCircle2, 
  X, 
  Utensils, 
  Car, 
  Zap, 
  Film, 
  HeartPulse, 
  Briefcase, 
  PlusCircle, 
  MinusCircle
} from 'lucide-react';

// --- ANIMATED NUMBER COUNTER HOOK ---
function useAnimatedNumber(targetValue, duration = 800, disabled = false) {
  const [current, setCurrent] = useState(targetValue);

  useEffect(() => {
    if (disabled) {
      setCurrent(targetValue);
      return;
    }

    let startTimestamp = null;
    const startValue = current;
    const change = targetValue - startValue;

    if (Math.abs(change) < 0.01) {
      setCurrent(targetValue);
      return;
    }

    let animationFrameId;

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 2);
      setCurrent(startValue + change * easeOut);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        setCurrent(targetValue);
      }
    };

    animationFrameId = requestAnimationFrame(step);

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [targetValue, duration, disabled]);

  return current;
}

// --- INITIAL MOCK DATA & CONSTANTS ---
const CATEGORIES = ['Food & Dining', 'Transportation', 'Utilities', 'Entertainment', 'Health', 'Income'];
const formatDZD = (amount) => new Intl.NumberFormat('fr-DZ', { maximumFractionDigits: 0 }).format(amount);
const toDateInputValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const BUDGET_CATEGORY_COLORS = {
  'Food & Dining': '#F97316',
  Transportation: '#3B82F6',
  Utilities: '#A855F7',
  Entertainment: '#EC4899',
  Health: '#14B8A6',
  Income: '#64748B'
};

const LEGACY_DEMO_MIGRATIONS = {
  transactions: [
    { id: 1, oldValues: { amount: 84.5 }, updates: { amount: 12500 } },
    { id: 2, oldValues: { amount: 60 }, updates: { description: 'Monthly bus & tram pass', amount: 2500, note: 'Monthly city transport pass' } },
    { id: 3, oldValues: { amount: 1250 }, updates: { amount: 85000 } },
    { id: 4, oldValues: { amount: 95.2 }, updates: { amount: 5800 } },
    { id: 5, oldValues: { amount: 28.99 }, updates: { amount: 2800 } }
  ],
  transactionDates: [
    { id: 1, oldValues: { amount: 12500, date: '2026-03-28' }, updates: { date: '2026-01-18' } },
    { id: 2, oldValues: { amount: 2500, date: '2026-03-27' }, updates: { date: '2026-04-09' } },
    { id: 3, oldValues: { amount: 85000, date: '2026-03-25' }, updates: { date: '2026-07-22' } },
    { id: 4, oldValues: { amount: 5800, date: '2026-03-22' }, updates: { date: '2026-10-14' } },
    { id: 5, oldValues: { amount: 2800, date: '2026-03-20' }, updates: { date: '2026-12-03' } }
  ],
  budgets: [
    { id: 1, oldValues: { limit: 350 }, updates: { limit: 45000 } },
    { id: 2, oldValues: { limit: 120 }, updates: { limit: 500 } },
    { id: 2, oldValues: { limit: 8000 }, updates: { limit: 500 } },
    { id: 2, oldValues: { limit: 133 }, updates: { limit: 500 } },
    { id: 3, oldValues: { limit: 150 }, updates: { limit: 7000 } },
    { id: 3, oldValues: { limit: 10000 }, updates: { limit: 7000 } },
    { id: 4, oldValues: { limit: 100 }, updates: { limit: 7000 } },
    { id: 5, oldValues: { limit: 80 }, updates: { limit: 10000 } }
  ],
  savingsGoals: [
    { id: 1, oldValues: { current: 1450, target: 2200 }, updates: { current: 95000, target: 280000 } },
    { id: 2, oldValues: { current: 3200, target: 5000 }, updates: { current: 120000, target: 300000 } },
    { id: 3, oldValues: { current: 650, target: 1500 }, updates: { current: 30000, target: 100000 } }
  ]
};

function migrateLegacyRecords(records, migrations) {
  return records.map((record) => {
    const migration = migrations.find(({ id, oldValues }) =>
      record.id === id && Object.entries(oldValues).every(([key, value]) => record[key] === value)
    );
    return migration ? { ...record, ...migration.updates } : record;
  });
}

function CategoryIcon({ category, className = "w-4 h-4" }) {
  switch (category) {
    case 'Food & Dining':
      return <Utensils className={className} />;
    case 'Transportation':
      return <Car className={className} />;
    case 'Utilities':
      return <Zap className={className} />;
    case 'Entertainment':
      return <Film className={className} />;
    case 'Health':
      return <HeartPulse className={className} />;
    case 'Income':
      return <Briefcase className={className} />;
    default:
      return <Banknote className={className} />;
  }
}

const INITIAL_TRANSACTIONS = [
  { id: 1, description: 'Organic Grocery Market', amount: 12500, category: 'Food & Dining', type: 'expense', date: '2026-01-18', note: 'Weekly produce & pantry items' },
  { id: 2, description: 'Monthly bus & tram pass', amount: 2500, category: 'Transportation', type: 'expense', date: '2026-04-09', note: 'Monthly city transport pass' },
  { id: 3, description: 'Client Consulting Retainer', amount: 85000, category: 'Income', type: 'income', date: '2026-07-22', note: 'Monthly consulting income' },
  { id: 4, description: 'Electric Power Bill', amount: 5800, category: 'Utilities', type: 'expense', date: '2026-10-14', note: 'Monthly electricity and gas bill' },
  { id: 5, description: 'Cinema & Snack Package', amount: 2800, category: 'Entertainment', type: 'expense', date: '2026-12-03', note: 'Cinema tickets and snacks' }
];

const INITIAL_BUDGETS = [
  { id: 1, category: 'Food & Dining', limit: 45000 },
  { id: 2, category: 'Transportation', limit: 500 },
  { id: 3, category: 'Utilities', limit: 7000 },
  { id: 4, category: 'Entertainment', limit: 7000 },
  { id: 5, category: 'Health', limit: 10000 }
];

const INITIAL_SAVINGS_GOALS = [
  { id: 1, title: 'MacBook Pro M3', current: 95000, target: 280000, category: 'Tech', targetDate: '2026-06-30' },
  { id: 2, title: 'Emergency Reserve', current: 120000, target: 300000, category: 'Safety', targetDate: '2026-12-31' },
  { id: 3, title: 'Summer Travel Fund', current: 30000, target: 100000, category: 'Travel', targetDate: '2026-08-15' }
];

export default function App() {
  // Navigation & Core State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [budgets, setBudgets] = useState(INITIAL_BUDGETS);
  const [savingsGoals, setSavingsGoals] = useState(INITIAL_SAVINGS_GOALS);
  const [toast, setToast] = useState(null);
  const [isDatabaseReady, setIsDatabaseReady] = useState(false);

  // Appearance Theme State
  const [darkMode, setDarkMode] = useState(false);

  // Accessibility & Visual Preferences
  const [isA11yMenuOpen, setIsA11yMenuOpen] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [fontSize, setFontSize] = useState('normal'); // 'normal' | 'large' | 'xlarge'
  const [reduceMotion, setReduceMotion] = useState(false);
  const [showVisualLabels, setShowVisualLabels] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [availableVoices, setAvailableVoices] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const loadDatabase = async () => {
      try {
        const [
          storedTransactions,
          storedBudgets,
          storedSavingsGoals,
          isInitialized,
          storedDarkMode,
          storedHighContrast,
          storedFontSize,
          storedReduceMotion,
          storedShowVisualLabels
        ] = await Promise.all([
          loadCollection('transactions'),
          loadCollection('budgets'),
          loadCollection('savingsGoals'),
          loadSetting('initialized'),
          loadSetting('darkMode'),
          loadSetting('highContrast'),
          loadSetting('fontSize'),
          loadSetting('reduceMotion'),
          loadSetting('showVisualLabels')
        ]);

        if (cancelled) return;

        if (!isInitialized) {
          await Promise.all([
            saveCollection('transactions', INITIAL_TRANSACTIONS),
            saveCollection('budgets', INITIAL_BUDGETS),
            saveCollection('savingsGoals', INITIAL_SAVINGS_GOALS),
            saveSetting('initialized', true)
          ]);
        } else {
          const migratedTransactions = migrateLegacyRecords(storedTransactions, LEGACY_DEMO_MIGRATIONS.transactions);
          setTransactions(migrateLegacyRecords(migratedTransactions, LEGACY_DEMO_MIGRATIONS.transactionDates));
          setBudgets(migrateLegacyRecords(storedBudgets, LEGACY_DEMO_MIGRATIONS.budgets));
          setSavingsGoals(migrateLegacyRecords(storedSavingsGoals, LEGACY_DEMO_MIGRATIONS.savingsGoals));
        }

        if (typeof storedDarkMode === 'boolean') setDarkMode(storedDarkMode);
        if (typeof storedHighContrast === 'boolean') setHighContrast(storedHighContrast);
        if (storedFontSize) setFontSize(storedFontSize);
        if (typeof storedReduceMotion === 'boolean') setReduceMotion(storedReduceMotion);
        if (typeof storedShowVisualLabels === 'boolean') setShowVisualLabels(storedShowVisualLabels);
        setIsDatabaseReady(true);
      } catch (error) {
        console.error('Failed to load EcoBudget database:', error);
        setToast({ message: 'Could not load saved data', type: 'error' });
        setIsDatabaseReady(true);
      }
    };

    loadDatabase();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isDatabaseReady) return;
    saveCollection('transactions', transactions).catch((error) =>
      console.error('Failed to save transactions:', error)
    );
  }, [transactions, isDatabaseReady]);

  useEffect(() => {
    if (!isDatabaseReady) return;
    saveCollection('budgets', budgets).catch((error) =>
      console.error('Failed to save budgets:', error)
    );
  }, [budgets, isDatabaseReady]);

  useEffect(() => {
    if (!isDatabaseReady) return;
    saveCollection('savingsGoals', savingsGoals).catch((error) =>
      console.error('Failed to save savings goals:', error)
    );
  }, [savingsGoals, isDatabaseReady]);

  useEffect(() => {
    if (!isDatabaseReady) return;
    Promise.all([
      saveSetting('darkMode', darkMode),
      saveSetting('highContrast', highContrast),
      saveSetting('fontSize', fontSize),
      saveSetting('reduceMotion', reduceMotion),
      saveSetting('showVisualLabels', showVisualLabels)
    ]).catch((error) => console.error('Failed to save preferences:', error));
  }, [
    darkMode,
    highContrast,
    fontSize,
    reduceMotion,
    showVisualLabels,
    isDatabaseReady
  ]);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [reportFromDate, setReportFromDate] = useState(() => {
    const today = new Date();
    return toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 1));
  });
  const [reportToDate, setReportToDate] = useState(() => toDateInputValue(new Date()));

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Modals & Action States
  const [isAddTxModalOpen, setIsAddTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [deletingTxId, setDeletingTxId] = useState(null);
  
  const [isAddGoalModalOpen, setIsAddGoalModalOpen] = useState(false);
  const [transferGoal, setTransferGoal] = useState(null);
  const [transferType, setTransferType] = useState('deposit');
  const [transferAmount, setTransferAmount] = useState('');

  // Dynamic Toast Notifications
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // Pre-load voices cleanly across all browsers
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const updateVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        setAvailableVoices(voices);
      }
    };

    updateVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  // Sliding Apple Nav Indicator
  const navContainerRef = useRef(null);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0, opacity: 0 });

  // Update sliding indicator position
  useEffect(() => {
    if (!navContainerRef.current) return;
    const activeEl = navContainerRef.current.querySelector(`[data-tab="${activeTab}"]`);
    if (activeEl) {
      setIndicatorStyle({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        opacity: 1
      });
    }
  }, [activeTab, isMobileNavOpen]);

  useEffect(() => {
    if (!isMobileNavOpen) return;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsMobileNavOpen(false);
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isMobileNavOpen]);

  // Text-to-speech is controlled only by the page reader button.
  const speakText = (text) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    
    try {
      window.speechSynthesis.cancel(); // Stop current queue

      // Format text for natural pronunciation
      const cleanText = text;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'en-GB';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const voices = availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const englishVoices = voices.filter(v =>
          v.lang && v.lang.toLowerCase().replace('_', '-').startsWith('en')
        );
        const preferredVoice =
          englishVoices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith('en-gb')) ||
          englishVoices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith('en-us')) ||
          englishVoices[0];
        if (preferredVoice) utterance.voice = preferredVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = (e) => {
        console.warn("Speech error:", e);
        setIsSpeaking(false);
      };

      // Force resume audio context if browser paused speech
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("Speech synthesis exception:", err);
      setIsSpeaking(false);
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const getPageSpeechSummary = () => {
    if (activeTab === 'transactions') {
      const transactionList = filteredTransactions
        .slice(0, 10)
        .map((transaction) => `${transaction.description}, ${transaction.category}, ${formatDZD(transaction.amount)} DA`)
        .join('. ');
      return `Transactions page. ${filteredTransactions.length} transactions found. ${transactionList || 'No transactions found.'}`;
    }

    if (activeTab === 'budget') {
      const budgetList = budgets
        .map((budget) => {
          const spent = transactions
            .filter((transaction) => transaction.type === 'expense' && transaction.category === budget.category)
            .reduce((sum, transaction) => sum + transaction.amount, 0);
          return `${budget.category}: ${formatDZD(spent)} DA spent of ${formatDZD(budget.limit)} DA`;
        })
        .join('. ');
      return `Budget Manager page. ${budgetList}`;
    }

    if (activeTab === 'savings') {
      const goalList = savingsGoals
        .map((goal) => `${goal.title}: ${formatDZD(goal.current)} DA saved of ${formatDZD(goal.target)} DA`)
        .join('. ');
      return `Savings Goals page. ${goalList || 'No savings goals found.'}`;
    }

    return `EcoBudget Financial Summary. Total Balance is ${formatDZD(metrics.totalBalance)} DA. Monthly spending is ${formatDZD(metrics.totalExpense)} DA. Total savings goals total ${formatDZD(metrics.totalSaved)} DA. Your budget health index is ${metrics.healthIndex} out of 100.`;
  };

  const togglePageReader = () => {
    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    speakText(getPageSpeechSummary());
  };

  const handleTabSwitch = (tabId, tabName) => {
    setActiveTab(tabId);
    setIsMobileNavOpen(false);
    if (isSpeaking) stopSpeaking();
  };

  // --- DERIVED METRICS ---
  const metrics = useMemo(() => {
    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalBalance = totalIncome - totalExpense;
    const totalSaved = savingsGoals.reduce((sum, g) => sum + g.current, 0);
    const totalBudgetLimit = budgets.reduce((sum, b) => sum + b.limit, 0);

    const spentInBudgetCategories = transactions
      .filter(t => t.type === 'expense' && budgets.some(b => b.category === t.category))
      .reduce((sum, t) => sum + t.amount, 0);

    const healthIndex = Math.max(0, Math.min(100, Math.round(100 - (spentInBudgetCategories / (totalBudgetLimit || 1)) * 100)));

    return {
      totalIncome,
      totalExpense,
      totalBalance,
      totalSaved,
      totalBudgetLimit,
      spentInBudgetCategories,
      healthIndex
    };
  }, [transactions, budgets, savingsGoals]);

  const spendingBreakdown = useMemo(() => {
    const categories = Array.from(new Set([
      ...budgets.map((budget) => budget.category),
      ...transactions.filter((transaction) => transaction.type === 'expense').map((transaction) => transaction.category)
    ]))
      .map((category) => ({
        category,
        spent: transactions
          .filter((transaction) => transaction.type === 'expense' && transaction.category === category)
          .reduce((sum, transaction) => sum + transaction.amount, 0),
        color: BUDGET_CATEGORY_COLORS[category] || '#64748B'
      }))
      .sort((a, b) => b.spent - a.spent);

    const total = categories.reduce((sum, category) => sum + category.spent, 0);
    let accumulatedPercentage = 0;
    const segments = categories
      .filter((category) => category.spent > 0)
      .map((category) => {
        const start = accumulatedPercentage;
        accumulatedPercentage += (category.spent / total) * 100;
        return `${category.color} ${start}% ${accumulatedPercentage}%`;
      });

    return {
      categories,
      total,
      gradient: segments.length
        ? `conic-gradient(${segments.join(', ')})`
        : 'conic-gradient(#9CA3AF 0% 100%)'
    };
  }, [transactions, budgets]);

  const animBalance = useAnimatedNumber(metrics.totalBalance, 800, reduceMotion);
  const animExpense = useAnimatedNumber(metrics.totalExpense, 800, reduceMotion);
  const animSaved = useAnimatedNumber(metrics.totalSaved, 800, reduceMotion);
  const animHealth = useAnimatedNumber(metrics.healthIndex, 800, reduceMotion);

  // Action Handlers
  const handleSaveTransaction = (txData) => {
    if (editingTx) {
      setTransactions(transactions.map(t => t.id === editingTx.id ? { ...t, ...txData } : t));
      showToast('Transaction updated');
    } else {
      const newTx = { id: Date.now(), ...txData };
      setTransactions([newTx, ...transactions]);
      showToast('New transaction added');
    }
    setIsAddTxModalOpen(false);
    setEditingTx(null);
  };

  const handleDeleteTransaction = (id) => {
    setTransactions(transactions.filter(t => t.id !== id));
    setDeletingTxId(null);
    showToast('Transaction removed', 'info');
  };

  const handleUpdateBudget = (id, newLimit) => {
    const val = parseFloat(newLimit) || 0;
    setBudgets(budgets.map(b => b.id === id ? { ...b, limit: val } : b));
    showToast('Budget updated');
  };

  const handleCreateGoal = (goalData) => {
    const newGoal = { id: Date.now(), current: 0, ...goalData };
    setSavingsGoals([...savingsGoals, newGoal]);
    setIsAddGoalModalOpen(false);
    showToast('Savings goal created');
  };

  const handleGoalTransferSubmit = (e) => {
    e.preventDefault();
    const amt = parseFloat(transferAmount);
    if (isNaN(amt) || amt <= 0 || !transferGoal) return;

    setSavingsGoals(savingsGoals.map(g => {
      if (g.id === transferGoal.id) {
        const updated = transferType === 'deposit' ? g.current + amt : Math.max(0, g.current - amt);
        return { ...g, current: updated };
      }
      return g;
    }));

    showToast(`${transferType === 'deposit' ? 'Deposited' : 'Withdrew'} DA ${formatDZD(amt)} for ${transferGoal.title}`);
    setTransferGoal(null);
    setTransferAmount('');
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchesSearch = t.description.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (t.note && t.note.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
      const matchesType = selectedType === 'All' || t.type === selectedType;
      return matchesSearch && matchesCat && matchesType;
    });
  }, [transactions, searchQuery, selectedCategory, selectedType]);

  const reportTransactions = useMemo(() => transactions
    .filter((transaction) => transaction.date >= reportFromDate && transaction.date <= reportToDate)
    .sort((a, b) => a.date.localeCompare(b.date)), [transactions, reportFromDate, reportToDate]);
  const reportTotals = useMemo(() => reportTransactions.reduce((totals, transaction) => {
    if (transaction.type === 'income') totals.income += transaction.amount;
    else totals.expenses += transaction.amount;
    return totals;
  }, { income: 0, expenses: 0 }), [reportTransactions]);
  const isReportRangeInvalid = !reportFromDate || !reportToDate || reportFromDate > reportToDate;

  const handleDownloadReport = async () => {
    if (isReportRangeInvalid) return;

    try {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const rightEdge = pageWidth - margin;
    let y = 20;

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(20);
    pdf.setTextColor(31, 41, 55);
    pdf.text('EcoBudget Financial Recap', margin, y);

    y += 8;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(107, 114, 128);
    pdf.text(`Period: ${reportFromDate} to ${reportToDate}`, margin, y);
    pdf.text(`Generated: ${toDateInputValue(new Date())}`, rightEdge, y, { align: 'right' });

    y += 8;
    pdf.setDrawColor(229, 231, 235);
    pdf.line(margin, y, rightEdge, y);
    y += 12;

    const summaryItems = [
      { label: 'Income', amount: reportTotals.income, color: [22, 163, 74] },
      { label: 'Expenses', amount: reportTotals.expenses, color: [220, 38, 38] },
      { label: 'Net total', amount: reportTotals.income - reportTotals.expenses, color: [37, 99, 235] }
    ];
    const summaryWidth = (rightEdge - margin - 12) / 3;
    summaryItems.forEach((item, index) => {
      const x = margin + index * (summaryWidth + 6);
      pdf.setFillColor(245, 247, 250);
      pdf.roundedRect(x, y, summaryWidth, 24, 2, 2, 'F');
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(107, 114, 128);
      pdf.text(item.label, x + 4, y + 7);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.setTextColor(...item.color);
      pdf.text(`${item.amount < 0 ? '-' : ''}DA ${Math.abs(Math.round(item.amount)).toLocaleString('en-US')}`, x + 4, y + 17);
    });

    y += 33;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(75, 85, 99);
    pdf.text(`Transactions: ${reportTransactions.length}`, margin, y);
    y += 8;

    const drawTableHeader = () => {
      pdf.setFillColor(37, 99, 235);
      pdf.rect(margin, y, rightEdge - margin, 9, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor(255, 255, 255);
      pdf.text('DATE', margin + 3, y + 6);
      pdf.text('DESCRIPTION', margin + 32, y + 6);
      pdf.text('CATEGORY', margin + 95, y + 6);
      pdf.text('TYPE', margin + 140, y + 6);
      pdf.text('AMOUNT (DA)', rightEdge - 3, y + 6, { align: 'right' });
      y += 9;
    };

    drawTableHeader();
    if (!reportTransactions.length) {
      y += 10;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(107, 114, 128);
      pdf.text('No transactions in this date range.', margin, y);
    }

    reportTransactions.forEach((transaction) => {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      const descriptionLines = pdf.splitTextToSize(transaction.description || '', 59);
      const categoryLines = pdf.splitTextToSize(transaction.category || '', 41);
      const rowHeight = Math.max(descriptionLines.length, categoryLines.length, 1) * 4 + 5;

      if (y + rowHeight > pageHeight - margin) {
        pdf.addPage();
        y = margin;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        pdf.setTextColor(31, 41, 55);
        pdf.text('EcoBudget Financial Recap (continued)', margin, y);
        y += 8;
        drawTableHeader();
      }

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(55, 65, 81);
      pdf.text(transaction.date, margin + 3, y + 5);
      pdf.text(descriptionLines, margin + 32, y + 5);
      pdf.text(categoryLines, margin + 95, y + 5);
      pdf.setTextColor(transaction.type === 'income' ? 22 : 220, transaction.type === 'income' ? 163 : 38, transaction.type === 'income' ? 74 : 38);
      pdf.text(transaction.type === 'income' ? 'INCOME' : 'EXPENSE', margin + 140, y + 5);
      const amountPrefix = transaction.type === 'income' ? '+' : '-';
      pdf.text(`${amountPrefix}${Math.round(transaction.amount).toLocaleString('en-US')}`, rightEdge - 3, y + 5, { align: 'right' });

      y += rowHeight;
      pdf.setDrawColor(229, 231, 235);
      pdf.line(margin, y, rightEdge, y);
    });

    pdf.save(`EcoBudget-recap-${reportFromDate}-to-${reportToDate}.pdf`);
    showToast('Financial recap PDF downloaded');
    } catch (error) {
      console.error('Failed to generate financial recap PDF:', error);
      showToast('Could not generate the PDF recap. Please try again.', 'error');
    }
  };

  const fontClass = 'text-sm';

  const cardClass = highContrast
    ? (darkMode ? 'bg-black border-2 border-yellow-400 text-white' : 'bg-white border-2 border-black text-black shadow-none')
    : (darkMode ? 'bg-[#2C2C2E] border border-[#3A3A3C] shadow-sm text-[#F2F2F7]' : 'bg-white border border-[#E5E5EA] shadow-sm text-[#1C1C1E]');

  const headerClass = highContrast
    ? (darkMode ? 'bg-black border-b-2 border-yellow-400 text-white' : 'bg-white border-b-2 border-black text-black')
    : (darkMode
      ? 'bg-[#1C1C1E]/90 border-b border-[#3A3A3C] md:backdrop-blur-md text-white'
      : 'bg-[#F5F5F7]/90 border-b border-[#E5E5EA] md:backdrop-blur-md text-[#1C1C1E]');
  const chartCenterClass = highContrast
    ? (darkMode ? 'bg-black' : 'bg-white')
    : (darkMode ? 'bg-[#2C2C2E]' : 'bg-white');

  return (
    <div data-font-size={fontSize} className={`min-h-screen transition-colors ${reduceMotion ? '' : 'duration-300'} ${darkMode ? 'bg-[#1C1C1E] text-[#F2F2F7]' : 'bg-[#F5F5F7] text-[#1C1C1E]'} ${fontClass}`}>
      
      {/* Toast Notification */}
      {toast && (
        <div 
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg font-medium border ${
            toast.type === 'error'
              ? 'bg-red-600 text-white border-red-400'
              : toast.type === 'info'
              ? 'bg-[#007AFF] text-white border-blue-400' 
              : 'bg-[#34C759] text-white border-green-400'
          } ${reduceMotion ? '' : 'animate-bounce'}`}
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Persistent Navigation Bar */}
      <header className={`sticky top-0 z-40 px-4 lg:px-8 py-3 ${headerClass}`}>
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-bold text-xl tracking-tight leading-none">EcoBudget</h1>
              <p className="text-xs opacity-60">Smart HCI Financial Manager</p>
            </div>

            <div className="flex md:hidden items-center gap-2">
              <button
                onClick={togglePageReader}
                className={`p-2 rounded-lg ${isSpeaking ? 'bg-red-600 text-white' : 'bg-gray-200 dark:bg-gray-800'}`}
                aria-label={isSpeaking ? 'Stop page reader' : 'Read page aloud'}
                title={isSpeaking ? 'Stop reading' : 'Read page aloud'}
              >
                {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg bg-gray-200 dark:bg-gray-800"
                aria-label="Toggle Theme"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsA11yMenuOpen(!isA11yMenuOpen)}
                className="p-2 rounded-lg bg-gray-200 dark:bg-gray-800"
                aria-label="Accessibility Settings"
              >
                <Accessibility className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
                className="p-2 rounded-lg bg-gray-200 dark:bg-gray-800"
                aria-label={isMobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={isMobileNavOpen}
                aria-controls="primary-navigation"
              >
                {isMobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {isMobileNavOpen && (
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(false)}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] md:hidden"
              aria-label="Close navigation menu"
            />
          )}

          <nav
            id="primary-navigation"
            ref={navContainerRef}
            aria-label="Primary navigation"
            className={`fixed inset-y-0 right-0 z-[60] flex w-[min(85vw,20rem)] flex-col gap-2 overflow-y-auto p-6 shadow-2xl transition-transform ${
              isMobileNavOpen ? 'translate-x-0' : 'translate-x-full'
            } ${reduceMotion ? 'duration-0' : 'duration-300 ease-in-out'} md:static md:z-auto md:w-auto md:translate-x-0 md:flex-row md:items-center md:gap-1 md:overflow-visible md:rounded-xl md:p-1 md:shadow-none ${
              darkMode ? 'bg-[#1C1C1E] md:bg-[#2C2C2E]' : 'bg-white md:bg-[#E5E5EA]'
            }`}
          >
            <div className="mb-4 flex items-center justify-between md:hidden">
              <span className="text-lg font-bold">Menu</span>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(false)}
                className={`rounded-lg p-2 ${darkMode ? 'bg-[#2C2C2E]' : 'bg-gray-100'}`}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div
              className={`absolute top-1 bottom-1 hidden rounded-lg transition-all md:block ${
                reduceMotion ? 'duration-0' : 'duration-300 ease-out'
              } ${darkMode ? 'bg-[#3A3A3C]' : 'bg-white shadow-sm'}`}
              style={{
                left: `${indicatorStyle.left}px`,
                width: `${indicatorStyle.width}px`,
                opacity: indicatorStyle.opacity
              }}
            />

            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'transactions', label: 'Transactions', icon: Receipt },
              { id: 'budget', label: 'Budget Manager', icon: PieChart },
              { id: 'savings', label: 'Savings Goals', icon: PiggyBank }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  data-tab={tab.id}
                  onClick={() => handleTabSwitch(tab.id, tab.label)}
                  className={`relative z-10 flex min-h-[48px] w-full items-center justify-start gap-3 rounded-xl px-3 py-2 font-medium whitespace-nowrap transition-colors md:min-h-[44px] md:w-auto md:justify-center md:gap-2 md:rounded-lg ${
                    isActive
                      ? (darkMode ? 'bg-[#2C2C2E] text-white md:bg-transparent' : 'bg-gray-100 text-[#1C1C1E] shadow-sm md:bg-transparent md:shadow-none')
                      : (darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-black')
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={togglePageReader}
              className={`p-2.5 rounded-xl border transition-all ${
                isSpeaking
                  ? 'bg-red-600 text-white border-red-500'
                  : (darkMode ? 'bg-[#2C2C2E] border-[#3A3A3C] text-[#F2F2F7]' : 'bg-white border-[#E5E5EA] text-gray-700')
              }`}
              aria-label={isSpeaking ? 'Stop page reader' : 'Read page aloud'}
              title={isSpeaking ? 'Stop reading' : 'Read page aloud'}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2.5 rounded-xl border transition-all ${
                darkMode ? 'bg-[#2C2C2E] border-[#3A3A3C] text-yellow-400' : 'bg-white border-[#E5E5EA] text-gray-700'
              }`}
              title="Toggle Light / Dark Mode"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setIsA11yMenuOpen(!isA11yMenuOpen)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all font-medium ${
                isA11yMenuOpen
                  ? 'bg-[#007AFF] text-white border-blue-500'
                  : (darkMode ? 'bg-[#2C2C2E] border-[#3A3A3C]' : 'bg-white border-[#E5E5EA]')
              }`}
            >
              <Accessibility className="w-4 h-4" />
              <span>A11y Panel</span>
            </button>
          </div>

        </div>

        {isA11yMenuOpen && (
          <div className={`mt-3 p-4 rounded-2xl max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-4 ${cardClass}`}>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-70">Visual Contrast</label>
              <button
                onClick={() => {
                  const val = !highContrast;
                  setHighContrast(val);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border font-medium transition-colors ${
                  highContrast 
                    ? 'bg-black text-yellow-400 border-yellow-400' 
                    : 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-[#3A3A3C] dark:text-[#F2F2F7] dark:border-[#48484A] hover:bg-gray-200 dark:hover:bg-[#48484A]'
                }`}
              >
                <span>High Contrast</span>
                <Eye className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-70">Font Sizing</label>
              <div className="flex gap-1">
                {['normal', 'large', 'xlarge'].map(sz => (
                  <button
                    key={sz}
                    onClick={() => {
                      setFontSize(sz);
                    }}
                    className={`flex-1 py-2 rounded-lg font-bold border text-xs capitalize transition-colors ${
                      fontSize === sz 
                        ? 'bg-[#007AFF] text-white border-blue-600' 
                        : 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-[#3A3A3C] dark:text-[#F2F2F7] dark:border-[#48484A] hover:bg-gray-200 dark:hover:bg-[#48484A]'
                    }`}
                  >
                    {sz === 'normal' ? '1x' : sz === 'large' ? '1.25x' : '1.5x'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-70">Motion Sensitivity</label>
              <button
                onClick={() => {
                  const val = !reduceMotion;
                  setReduceMotion(val);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border font-medium transition-colors ${
                  reduceMotion 
                    ? 'bg-purple-600 text-white border-purple-400' 
                    : 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-[#3A3A3C] dark:text-[#F2F2F7] dark:border-[#48484A] hover:bg-gray-200 dark:hover:bg-[#48484A]'
                }`}
              >
                <span>Reduce Motion</span>
                <Activity className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-70">Visual Data Badges</label>
              <button
                onClick={() => {
                  const val = !showVisualLabels;
                  setShowVisualLabels(val);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border font-medium transition-colors ${
                  showVisualLabels 
                    ? 'bg-green-600 text-white border-green-400' 
                    : 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-[#3A3A3C] dark:text-[#F2F2F7] dark:border-[#48484A] hover:bg-gray-200 dark:hover:bg-[#48484A]'
                }`}
              >
                <span>Visual Text Tags</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </div>

          </div>
        )}
      </header>

      {/* Main Content View Switcher */}
      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-6">
        
        {/* DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Overview Dashboard</h2>
                <p className="text-sm opacity-60">Real-time Financial Health Snapshot</p>
              </div>


                <button
                  onClick={() => {
                    setEditingTx(null);
                    setIsAddTxModalOpen(true);
                  }}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#007AFF] text-white font-semibold shadow-md hover:bg-blue-600 active:scale-95 transition-all min-h-[44px]"
                >
                  <Plus className="w-5 h-5" />
                  <span>Quick Add Transaction</span>
                </button>
              </div>

            <div 
              role="alert" 
              className={`p-4 rounded-2xl border flex items-start gap-4 ${
                darkMode ? 'bg-amber-950/40 border-amber-800 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="p-2 rounded-xl bg-amber-500 text-white shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-base">Unusual Spend Anomaly Detected</h3>
                  {showVisualLabels && (
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500 text-white uppercase tracking-wider">
                      [ALERT: HIGH SPEND]
                    </span>
                  )}
                </div>
                <p className="text-sm mt-0.5 opacity-90">
                  Food & Dining expenditure is <span className="font-bold text-amber-600 dark:text-amber-400">40% higher</span> than your 3-month average. Consider allocating from savings or lowering upcoming discretionary spending.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`p-5 rounded-2xl ${cardClass}`}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider opacity-60">Total Balance</span>
                  <div className="p-2 rounded-xl bg-blue-500/10 text-[#007AFF]">
                    <Banknote className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold tracking-tight">
                  DA {formatDZD(animBalance)}
                </div>
                <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-500 font-medium">
                  <TrendingUp className="w-4 h-4" />
                  <span>+12.4% vs last month</span>
                </div>
              </div>

              <div className={`p-5 rounded-2xl ${cardClass}`}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider opacity-60">Monthly Spending</span>
                  <div className="p-2 rounded-xl bg-red-500/10 text-[#FF3B30]">
                    <Receipt className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold tracking-tight">
                  DA {formatDZD(animExpense)}
                </div>
                <div className="flex items-center gap-1.5 mt-2 text-xs text-amber-500 font-medium">
                  <TrendingDown className="w-4 h-4" />
                  <span>82% of total cap</span>
                </div>
              </div>

              <div className={`p-5 rounded-2xl ${cardClass}`}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider opacity-60">Total Savings</span>
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-[#34C759]">
                    <PiggyBank className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold tracking-tight">
                  DA {formatDZD(animSaved)}
                </div>
                <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-500 font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  <span>3 Active Reserve Goals</span>
                </div>
              </div>

              <div className={`p-5 rounded-2xl ${cardClass}`}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider opacity-60">Budget Health Index</span>
                  <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                    <PieChart className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold tracking-tight">
                  {animHealth.toFixed(0)} / 100
                </div>
                <div className="w-full bg-gray-200 dark:bg-[#3A3A3C] h-2 rounded-full overflow-hidden mt-3">
                  <div 
                    className="h-full bg-[#34C759] transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, animHealth))}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className={`lg:col-span-2 p-6 rounded-2xl space-y-4 ${cardClass}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-lg">Recent Transactions</h3>
                    <p className="text-xs opacity-60">Latest 5 ledger entries</p>
                  </div>
                  <button
                    onClick={() => handleTabSwitch('transactions', 'Transactions')}
                    className="flex items-center gap-1 text-xs font-semibold text-[#007AFF] hover:underline"
                  >
                    <span>View All Ledger</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-[#3A3A3C]">
                  {transactions.slice(0, 5).map(tx => (
                    <div key={tx.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${
                          tx.type === 'income' 
                            ? 'bg-emerald-500/10 text-[#34C759]' 
                            : 'bg-gray-100 dark:bg-[#3A3A3C] text-gray-700 dark:text-gray-200'
                        }`}>
                          <CategoryIcon category={tx.category} className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{tx.description}</span>
                            {showVisualLabels && (
                              <span className={`px-1.5 py-0.5 text-xs font-bold rounded uppercase tracking-wider ${
                                tx.type === 'income' ? 'bg-emerald-500/20 text-[#34C759]' : 'bg-gray-200 dark:bg-[#3A3A3C] text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-600'
                              }`}>
                                [{tx.type === 'income' ? 'INCOME' : 'EXPENSE'}]
                              </span>
                            )}
                          </div>
                          <p className="text-xs opacity-50">{tx.category} • {tx.date}</p>
                        </div>
                      </div>

                      <div className={`font-extrabold text-sm ${
                        tx.type === 'income' ? 'text-emerald-500' : 'dark:text-gray-100 text-[#1C1C1E]'
                      }`}>
                        {tx.type === 'income' ? '+' : '-'}DA {formatDZD(tx.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`p-6 rounded-2xl space-y-4 ${cardClass}`}>
                <h3 className="font-bold text-lg">Category Budget Snapshot</h3>
                <p className="text-xs opacity-60">Limits vs Current Spend</p>

                <div className="space-y-4 pt-2">
                  {budgets.map(b => {
                    const spent = transactions
                      .filter(t => t.type === 'expense' && t.category === b.category)
                      .reduce((sum, t) => sum + t.amount, 0);

                    const ratio = Math.min(100, (spent / (b.limit || 1)) * 100);

                    let barColor = 'bg-[#34C759]';
                    let statusLabel = 'NORMAL';
                    if (ratio >= 90) {
                      barColor = 'bg-[#FF3B30]';
                      statusLabel = 'OVER BUDGET';
                    } else if (ratio >= 75) {
                      barColor = 'bg-amber-500';
                      statusLabel = 'WARNING';
                    }

                    return (
                      <div key={b.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-medium">
                          <div className="flex items-center gap-1.5">
                            <span>{b.category}</span>
                            {showVisualLabels && (
                              <span className={`px-1 py-0.2 text-xs font-extrabold rounded ${
                                ratio >= 90 ? 'bg-red-500 text-white' : ratio >= 75 ? 'bg-amber-500 text-white' : 'bg-green-500 text-white'
                              }`}>
                                [{statusLabel}]
                              </span>
                            )}
                          </div>
                          <span className="opacity-70">DA {formatDZD(spent)} / DA {formatDZD(b.limit)}</span>
                        </div>

                        <div className="w-full bg-gray-200 dark:bg-[#3A3A3C] h-2 rounded-full overflow-hidden">
                          <div 
                            className={`h-full ${barColor} transition-all duration-500`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TRANSACTIONS PAGE */}
        {activeTab === 'transactions' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Transaction Ledger</h2>
                <p className="text-sm opacity-60">Full Searchable Ledger History</p>
              </div>

              <button
                onClick={() => {
                  setEditingTx(null);
                  setIsAddTxModalOpen(true);
                }}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#007AFF] text-white font-semibold shadow-md hover:bg-blue-600 active:scale-95 transition-all min-h-[44px]"
              >
                <Plus className="w-5 h-5" />
                <span>Add Transaction</span>
              </button>
            </div>

            <div className={`p-4 rounded-2xl flex flex-col md:flex-row gap-4 ${cardClass}`}>
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-3.5 opacity-50" />
                <input
                  type="text"
                  placeholder="Search description or notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#007AFF] text-sm"
                />
              </div>

              <div className="flex gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF] text-sm font-medium"
                >
                  <option value="All">All Categories</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>

                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF] text-sm font-medium"
                >
                  <option value="All">All Types</option>
                  <option value="expense">Expense Only</option>
                  <option value="income">Income Only</option>
                </select>
              </div>
            </div>

            <div className={`p-6 rounded-2xl overflow-x-auto ${cardClass}`}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-[#3A3A3C] text-xs font-bold uppercase tracking-wider opacity-60">
                    <th className="pb-3 px-3">Description</th>
                    <th className="pb-3 px-3">Category</th>
                    <th className="pb-3 px-3">Date</th>
                    <th className="pb-3 px-3 text-right">Amount</th>
                    <th className="pb-3 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#3A3A3C]">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-sm opacity-50">
                        No transactions found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map(tx => (
                      <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-[#3A3A3C]/40 transition-colors">
                        <td className="py-4 px-3">
                          <div className="font-semibold text-sm">{tx.description}</div>
                          {tx.note && <div className="text-xs opacity-50">{tx.note}</div>}
                        </td>
                        <td className="py-4 px-3">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-[#3A3A3C] text-gray-900 dark:text-gray-100 text-xs font-semibold">
                            <CategoryIcon category={tx.category} className="w-3.5 h-3.5" />
                            <span>{tx.category}</span>
                          </span>
                        </td>
                        <td className="py-4 px-3 text-xs opacity-70">{tx.date}</td>
                        <td className={`py-4 px-3 text-right font-black text-sm ${
                          tx.type === 'income' ? 'text-[#34C759]' : 'dark:text-white text-gray-900'
                        }`}>
                          {tx.type === 'income' ? '+' : '-'}DA {formatDZD(tx.amount)}
                        </td>
                        <td className="py-4 px-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => {
                                setEditingTx(tx);
                                setIsAddTxModalOpen(true);
                              }}
                              className="p-2 rounded-lg text-gray-500 hover:text-[#007AFF] hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                              title="Edit Transaction"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingTxId(tx.id)}
                              className="p-2 rounded-lg text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                              title="Delete Transaction"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <section className={`p-4 rounded-2xl space-y-4 ${cardClass}`} aria-labelledby="report-range-title">
              <div>
                <h3 id="report-range-title" className="font-bold text-base">Download a financial recap</h3>
                <p className="text-sm opacity-60">Choose a date range for your income and expense report.</p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label className="space-y-1 text-sm font-medium">
                  <span className="block">From</span>
                  <input
                    type="date"
                    required
                    value={reportFromDate}
                    max={reportToDate}
                    onChange={(event) => setReportFromDate(event.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#007AFF] dark:border-[#3A3A3C] dark:bg-[#1C1C1E] dark:text-[#F2F2F7]"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium">
                  <span className="block">To</span>
                  <input
                    type="date"
                    required
                    value={reportToDate}
                    min={reportFromDate}
                    onChange={(event) => setReportToDate(event.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#007AFF] dark:border-[#3A3A3C] dark:bg-[#1C1C1E] dark:text-[#F2F2F7]"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleDownloadReport}
                  disabled={isReportRangeInvalid}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-5 py-2.5 font-semibold text-white shadow-sm transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Receipt className="h-4 w-4" />
                  <span>Download PDF</span>
                </button>
              </div>

              {isReportRangeInvalid ? (
                <p className="text-sm font-medium text-red-600" role="alert">
                  {!reportFromDate || !reportToDate
                    ? 'Choose both a start and end date.'
                    : 'The start date must be on or before the end date.'}
                </p>
              ) : (
                <p className="text-sm opacity-75" aria-live="polite">
                  {reportTransactions.length} transactions · Income DA {formatDZD(reportTotals.income)} · Expenses DA {formatDZD(reportTotals.expenses)} · Net DA {formatDZD(reportTotals.income - reportTotals.expenses)}
                </p>
              )}
            </section>
          </div>
        )}

        {/* BUDGET MANAGER */}
        {activeTab === 'budget' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Monthly Budget Manager</h2>
              <p className="text-sm opacity-60">Set Spending Limits per Category</p>
            </div>

            <section className={`p-6 rounded-2xl ${cardClass}`} aria-labelledby="spending-breakdown-title">
              <div>
                <h3 id="spending-breakdown-title" className="font-bold text-lg">Spending by Category</h3>
                <p className="text-sm opacity-60">See which categories account for the most expenses.</p>
              </div>

              <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-[11rem_1fr]">
                <div
                  className="relative mx-auto h-44 w-44 rounded-full"
                  style={{ background: spendingBreakdown.gradient }}
                  role="img"
                  aria-label={`Expense breakdown. Total spending: ${formatDZD(spendingBreakdown.total)} DA.`}
                >
                  <div className={`absolute inset-5 flex flex-col items-center justify-center rounded-full ${chartCenterClass}`}>
                    <span className="text-xs opacity-60">Total spent</span>
                    <span className="mt-1 text-center text-lg font-extrabold">DA {formatDZD(spendingBreakdown.total)}</span>
                  </div>
                </div>

                <ul className="space-y-3">
                  {spendingBreakdown.categories.map(({ category, spent, color }) => {
                    const percentage = spendingBreakdown.total
                      ? Math.round((spent / spendingBreakdown.total) * 100)
                      : 0;

                    return (
                      <li key={category} className="flex items-center gap-3 text-sm">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1 truncate font-medium">{category}</span>
                        <span className="shrink-0 text-right">
                          <span className="font-semibold">{percentage}%</span>
                          <span className="ml-2 opacity-70">DA {formatDZD(spent)}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {budgets.map(b => {
                const spent = transactions
                  .filter(t => t.type === 'expense' && t.category === b.category)
                  .reduce((sum, t) => sum + t.amount, 0);

                const remaining = Math.max(0, b.limit - spent);
                const ratio = Math.min(100, (spent / (b.limit || 1)) * 100);

                let progressColor = 'bg-[#34C759]';
                let alertTag = 'NORMAL';
                if (ratio >= 90) {
                  progressColor = 'bg-[#FF3B30]';
                  alertTag = 'OVER BUDGET';
                } else if (ratio >= 75) {
                  progressColor = 'bg-amber-500';
                  alertTag = 'WARNING';
                }

                return (
                  <div key={b.id} className={`p-6 rounded-2xl space-y-4 ${cardClass}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-3 rounded-xl bg-[#007AFF]/10 text-[#007AFF]">
                          <CategoryIcon category={b.category} className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-base">{b.category}</h3>
                            {showVisualLabels && (
                              <span className={`px-2 py-0.5 text-xs font-extrabold rounded ${
                                ratio >= 90 ? 'bg-red-500 text-white' : ratio >= 75 ? 'bg-amber-500 text-white' : 'bg-green-500 text-white'
                              }`}>
                                [{alertTag}]
                              </span>
                            )}
                          </div>
                          <p className="text-xs opacity-60">DA {formatDZD(remaining)} remaining safe spend</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-sm font-semibold">Limit: DA {formatDZD(b.limit)}</div>
                        <input
                          type="number"
                          defaultValue={b.limit}
                          onBlur={(e) => handleUpdateBudget(b.id, e.target.value)}
                          className="w-20 px-2 py-1 text-right text-xs rounded-lg border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-1 focus:ring-[#007AFF] mt-1"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold opacity-70">
                        <span>Spent: DA {formatDZD(spent)}</span>
                        <span>{ratio.toFixed(0)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-[#3A3A3C] h-3 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${progressColor} transition-all duration-500`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SAVINGS GOALS */}
        {activeTab === 'savings' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Savings Goals</h2>
                <p className="text-sm opacity-60">Track Reserve Target Milestones</p>
              </div>

              <button
                onClick={() => setIsAddGoalModalOpen(true)}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#007AFF] text-white font-semibold shadow-md hover:bg-blue-600 active:scale-95 transition-all min-h-[44px]"
              >
                <Plus className="w-5 h-5" />
                <span>Create New Goal</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {savingsGoals.map(goal => {
                const ratio = Math.min(100, (goal.current / (goal.target || 1)) * 100);

                return (
                  <div key={goal.id} className={`p-6 rounded-2xl space-y-4 flex flex-col justify-between ${cardClass}`}>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-500/10 text-[#007AFF]">
                          {goal.category}
                        </span>
                        <span className="text-xs opacity-60">Target: {goal.targetDate}</span>
                      </div>

                      <h3 className="font-bold text-lg">{goal.title}</h3>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>Saved: DA {formatDZD(goal.current)}</span>
                          <span className="opacity-70">DA {formatDZD(goal.target)}</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-[#3A3A3C] h-2.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-[#34C759] transition-all duration-500"
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 flex gap-2">
                      <button
                        onClick={() => {
                          setTransferGoal(goal);
                          setTransferType('deposit');
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-[#34C759] text-white font-bold text-xs hover:bg-green-600 transition-colors flex items-center justify-center gap-1"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>Deposit</span>
                      </button>
                      <button
                        onClick={() => {
                          setTransferGoal(goal);
                          setTransferType('withdraw');
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-[#3A3A3C] text-white dark:bg-[#3A3A3C] dark:text-white font-bold text-xs hover:bg-gray-700 transition-colors flex items-center justify-center gap-1 border border-gray-600 dark:border-gray-500"
                      >
                        <MinusCircle className="w-4 h-4" />
                        <span>Withdraw</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </main>

      {/* TRANSACTION EDIT/ADD MODAL */}
      {isAddTxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className={`w-full max-w-md p-6 rounded-2xl space-y-4 ${cardClass}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">{editingTx ? 'Edit Transaction' : 'Quick Add Transaction'}</h3>
              <button 
                onClick={() => setIsAddTxModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-[#3A3A3C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              handleSaveTransaction({
                description: formData.get('description'),
                amount: parseFloat(formData.get('amount')),
                category: formData.get('category'),
                type: formData.get('type'),
                date: formData.get('date'),
                note: formData.get('note')
              });
            }} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Description</label>
                <input
                  name="description"
                  required
                  defaultValue={editingTx ? editingTx.description : ''}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-2 focus:ring-[#007AFF] text-sm"
                  placeholder="e.g. Grocery Market"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Amount (DA)</label>
                  <input
                    name="amount"
                    type="number"
                    step="1"
                    required
                    defaultValue={editingTx ? editingTx.amount : ''}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-2 focus:ring-[#007AFF] text-sm"
                    placeholder="12500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Type</label>
                  <select
                    name="type"
                    defaultValue={editingTx ? editingTx.type : 'expense'}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] focus:ring-2 focus:ring-[#007AFF] text-sm font-medium"
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Category</label>
                  <select
                    name="category"
                    defaultValue={editingTx ? editingTx.category : CATEGORIES[0]}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] focus:ring-2 focus:ring-[#007AFF] text-sm font-medium"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Date</label>
                  <input
                    name="date"
                    type="date"
                    required
                    defaultValue={editingTx ? editingTx.date : new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-2 focus:ring-[#007AFF] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Note (Optional)</label>
                <input
                  name="note"
                  defaultValue={editingTx ? editingTx.note : ''}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-2 focus:ring-[#007AFF] text-sm"
                  placeholder="Additional context..."
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddTxModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-[#3A3A3C] bg-gray-100 dark:bg-[#3A3A3C] text-gray-800 dark:text-white font-semibold text-sm hover:bg-gray-200 dark:hover:bg-[#48484A] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-blue-600 transition-colors"
                >
                  Save Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingTxId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className={`w-full max-w-sm p-6 rounded-2xl space-y-4 ${cardClass}`}>
            <h3 className="font-bold text-lg text-red-500">Confirm Deletion</h3>
            <p className="text-sm opacity-80">Are you sure you want to remove this ledger entry? This action cannot be undone.</p>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeletingTxId(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-[#3A3A3C] bg-gray-100 dark:bg-[#3A3A3C] text-gray-800 dark:text-white font-semibold text-sm hover:bg-gray-200 dark:hover:bg-[#48484A] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteTransaction(deletingTxId)}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold text-sm hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SAVINGS GOAL DEPOSIT/WITHDRAW MODAL */}
      {transferGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className={`w-full max-w-sm p-6 rounded-2xl space-y-4 ${cardClass}`}>
            <h3 className="font-bold text-lg capitalize">{transferType} for {transferGoal.title}</h3>
            <form onSubmit={handleGoalTransferSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Transfer Amount (DA)</label>
                <input
                  type="number"
                  step="1"
                  required
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-2 focus:ring-[#007AFF] text-sm"
                  placeholder="5000"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTransferGoal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-[#3A3A3C] bg-gray-100 dark:bg-[#3A3A3C] text-gray-800 dark:text-white font-semibold text-sm hover:bg-gray-200 dark:hover:bg-[#48484A] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-blue-600 transition-colors"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE SAVINGS GOAL MODAL */}
      {isAddGoalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className={`w-full max-w-md p-6 rounded-2xl space-y-4 ${cardClass}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Create Savings Goal</h3>
              <button 
                onClick={() => setIsAddGoalModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-[#3A3A3C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              handleCreateGoal({
                title: formData.get('title'),
                target: parseFloat(formData.get('target')),
                category: formData.get('category'),
                targetDate: formData.get('targetDate')
              });
            }} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Goal Title</label>
                <input
                  name="title"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-2 focus:ring-[#007AFF] text-sm"
                  placeholder="e.g. New Laptop"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Target (DA)</label>
                  <input
                    name="target"
                    type="number"
                    step="1"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-2 focus:ring-[#007AFF] text-sm"
                    placeholder="100000"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Category</label>
                  <input
                    name="category"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-2 focus:ring-[#007AFF] text-sm"
                    placeholder="e.g. Tech, Travel"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">Target Date</label>
                <input
                  name="targetDate"
                  type="date"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-2 focus:ring-[#007AFF] text-sm"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddGoalModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 dark:border-[#3A3A3C] bg-gray-100 dark:bg-[#3A3A3C] text-gray-800 dark:text-white font-semibold text-sm hover:bg-gray-200 dark:hover:bg-[#48484A] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#007AFF] text-white font-semibold text-sm hover:bg-blue-600 transition-colors"
                >
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}