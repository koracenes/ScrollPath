import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Settings, 
  Trash2, 
  BookOpen, 
  Trophy, 
  CheckCircle2, 
  ChevronLeft, 
  RefreshCw,
  X,
  Home,
  ArrowUpDown,
  LogOut,
  AlertTriangle,
  Download,
  Upload
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Profile, 
  Category, 
  Book, 
  calculateLevelInfo, 
  FORMAT_COEFFICIENTS 
} from './types';

type View = 'home' | 'dashboard' | 'options' | 'read' | 'scoreboard';

export default function App() {
  const [view, setView] = useState<View>('home');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [readBooks, setReadBooks] = useState<Book[]>([]);
  
  // Form states
  const [newProfileName, setNewProfileName] = useState('');
  const [showNewProfileInput, setShowNewProfileInput] = useState(false);
  const [selectedAvatarId, setSelectedAvatarId] = useState('MA01');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState(false);
  
  // Filter & Sort states
  const [filterTitle, setFilterTitle] = useState('');
  const [filterAuthor, setFilterAuthor] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [sortKey, setSortKey] = useState<string>('title');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  useEffect(() => {
    fetchProfiles();
    fetchCategories();
    fetchBooks();
  }, []);

  useEffect(() => {
    if (activeProfile) {
      fetchReadBooks(activeProfile.id);
    }
  }, [activeProfile]);

  const fetchProfiles = async () => {
    const res = await fetch('/api/profiles');
    const data = await res.json();
    setProfiles(data);
    if (activeProfile) {
      const updated = data.find((p: Profile) => p.id === activeProfile.id);
      if (updated) setActiveProfile(updated);
    }
  };

  const fetchCategories = async () => {
    const res = await fetch('/api/categories');
    setCategories(await res.json());
  };

  const fetchBooks = async () => {
    const res = await fetch('/api/books');
    setBooks(await res.json());
  };

  const fetchReadBooks = async (profileId: number) => {
    const res = await fetch(`/api/profiles/${profileId}/progress`);
    setReadBooks(await res.json());
  };

  const stats = useMemo(() => {
    const totalBooks = books.length;
    let totalPossibleXp = 0;
    const categoryCounts: Record<string, number> = {};

    books.forEach(book => {
      const xp = book.pages * (book.category_coefficient || 1) * (FORMAT_COEFFICIENTS[book.format] || 1);
      totalPossibleXp += xp;
      const catName = book.category_name || 'Nepoznato';
      categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
    });

    const averageXp = totalBooks > 0 ? totalPossibleXp / totalBooks : 0;
    const categoryStats = Object.entries(categoryCounts).map(([name, count]) => ({
      name,
      percentage: (count / totalBooks) * 100
    })).sort((a, b) => b.percentage - a.percentage);

    return {
      totalBooks,
      totalPossibleXp,
      averageXp,
      categoryStats
    };
  }, [books]);

  const MALE_AVATARS = Array.from({ length: 13 }, (_, i) => `MA${(i + 1).toString().padStart(2, '0')}`);
  const FEMALE_AVATARS = Array.from({ length: 13 }, (_, i) => `FA${(i + 1).toString().padStart(2, '0')}`);
  const ALL_AVATARS = [...MALE_AVATARS, ...FEMALE_AVATARS];

  const handleCreateProfile = async () => {
    if (!newProfileName.trim()) return;
    const res = await fetch('/api/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newProfileName, avatar_id: selectedAvatarId })
    });
    if (res.ok) {
      setNewProfileName('');
      setShowNewProfileInput(false);
      setSelectedAvatarId('MA01');
      fetchProfiles();
    }
  };

  const handleUpdateAvatar = async (avatarId: string) => {
    if (!activeProfile) return;
    const levelInfo = calculateLevelInfo(activeProfile.total_xp);
    const res = await fetch(`/api/profiles/${activeProfile.id}/avatar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar_id: avatarId, level: levelInfo.level })
    });
    if (res.ok) {
      setActiveProfile({ ...activeProfile, avatar_id: avatarId, last_avatar_change_level: levelInfo.level });
      fetchProfiles();
      setShowAvatarPicker(false);
    }
  };

  const handleDeleteProfile = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmModal({
      show: true,
      title: 'Obriši Profil',
      message: 'Da li ste sigurni da želite da obrišete ovaj profil i sav njegov napredak?',
      onConfirm: async () => {
        await fetch(`/api/profiles/${id}`, { method: 'DELETE' });
        fetchProfiles();
        if (activeProfile?.id === id) setActiveProfile(null);
        setConfirmModal(null);
      }
    });
  };

  const handleMarkAsRead = async (bookId: number) => {
    if (!activeProfile) return;
    await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile_id: activeProfile.id, book_id: bookId })
    });
    fetchProfiles();
    fetchReadBooks(activeProfile.id);
  };

  const handleUncheckBook = async (bookId: number) => {
    if (!activeProfile) return;
    await fetch('/api/progress', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile_id: activeProfile.id, book_id: bookId })
    });
    fetchProfiles();
    fetchReadBooks(activeProfile.id);
  };

  const handleResetProfile = async () => {
    if (!activeProfile) return;
    setConfirmModal({
      show: true,
      title: 'Resetuj Napredak',
      message: 'Da li ste sigurni da želite da resetujete sav napredak za ovaj profil? Ovo se ne može poništiti.',
      onConfirm: async () => {
        await fetch(`/api/profiles/${activeProfile.id}/reset`, { method: 'POST' });
        fetchProfiles();
        fetchReadBooks(activeProfile.id);
        setConfirmModal(null);
      }
    });
  };

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const handleExportCSV = () => {
    const headers = ['Naslov', 'Autor', 'Kategorija', 'Format', 'Stranice'];
    const csvContent = [
      headers.join(','),
      ...books.map(b => [
        `"${b.title.replace(/"/g, '""')}"`,
        `"${b.author.replace(/"/g, '""')}"`,
        `"${b.category_name.replace(/"/g, '""')}"`,
        b.format,
        b.pages
      ].join(','))
    ].join('\n');

    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `biblioteka_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n').filter(line => line.trim());
      
      // Skip header
      const dataLines = lines.slice(1);
      
      for (const line of dataLines) {
        const parts = line.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g);
        if (parts && parts.length >= 5) {
          const title = parts[0].replace(/^"|"$/g, '').replace(/""/g, '"');
          const author = parts[1].replace(/^"|"$/g, '').replace(/""/g, '"');
          const categoryName = parts[2].replace(/^"|"$/g, '').replace(/""/g, '"');
          const format = parts[3].replace(/^"|"$/g, '').replace(/""/g, '"');
          const pages = parseInt(parts[4]);

          const category = categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
          if (category) {
            await fetch('/api/books', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                title,
                author,
                category_id: category.id,
                format,
                pages
              })
            });
          }
        }
      }
      fetchBooks();
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleDeleteAllBooks = async () => {
    setConfirmModal({
      show: true,
      title: 'Obriši Sve Knjige',
      message: 'Da li ste sigurni da želite da obrišete SVE knjige iz biblioteke? Ovo će takođe obrisati sav napredak svih profila.',
      onConfirm: async () => {
        await fetch('/api/books', { method: 'DELETE' });
        fetchBooks();
        fetchProfiles();
        if (activeProfile) fetchReadBooks(activeProfile.id);
        setConfirmModal(null);
      }
    });
  };

  const filteredBooks = useMemo(() => {
    const readIds = new Set(readBooks.map(b => b.id));
    const list = books.filter(b => {
      if (readIds.has(b.id)) return false;
      const matchesTitle = b.title.toLowerCase().includes(filterTitle.toLowerCase());
      const matchesAuthor = b.author.toLowerCase().includes(filterAuthor.toLowerCase());
      const matchesCategory = !filterCategory || b.category_name === filterCategory;
      return matchesTitle && matchesAuthor && matchesCategory;
    });

    return list.sort((a, b) => {
      let valA: any = a[sortKey as keyof Book];
      let valB: any = b[sortKey as keyof Book];

      if (sortKey === 'xp') {
        valA = Math.round(a.pages * (a.category_coefficient || 1) * FORMAT_COEFFICIENTS[a.format]);
        valB = Math.round(b.pages * (b.category_coefficient || 1) * FORMAT_COEFFICIENTS[b.format]);
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [books, readBooks, filterTitle, filterAuthor, filterCategory, sortKey, sortOrder]);

  const levelInfo = activeProfile ? calculateLevelInfo(activeProfile.total_xp) : null;

  // Renderers
  const handleOptionsAccess = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (passwordInput === 'admin1') {
      setView('options');
      setShowPasswordModal(false);
      setPasswordInput('');
      setPasswordError(false);
    } else {
      setPasswordError(true);
      setPasswordInput('');
    }
  };

  const renderHome = () => (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rpg-card max-w-2xl w-full p-12 text-center space-y-8 relative z-10"
      >
        <div className="space-y-4">
          <div className="w-20 h-20 bg-brand-50 rounded-2xl flex items-center justify-center mx-auto border border-brand-100 shadow-sm">
            <BookOpen size={40} className="text-brand-600" />
          </div>
          <h1 className="text-5xl font-serif font-bold text-slate-900 tracking-tight">ScrollPath</h1>
          <p className="text-brand-600 font-medium uppercase tracking-[0.2em] text-[10px]">Your Reading Odyssey</p>
        </div>

          <div className="flex flex-col items-center gap-8">
            {!showNewProfileInput ? (
              <button 
                onClick={() => setShowNewProfileInput(true)}
                className="rpg-button flex items-center gap-2 text-lg px-8 py-4"
              >
                <Plus size={24} /> Novi Heroj
              </button>
            ) : (
              <div className="flex flex-col gap-4 w-full max-w-sm">
                <div className="flex gap-4 items-center justify-center">
                  <div className="flex gap-4">
                    {['MA01', 'FA01'].map(id => (
                      <button
                        key={id}
                        onClick={() => setSelectedAvatarId(id)}
                        className={`p-1 rounded-xl border-2 transition-all ${selectedAvatarId === id ? 'border-brand-600 bg-brand-50' : 'border-border bg-slate-50'}`}
                      >
                        <img 
                          src={`/avatars/${id}.png`} 
                          alt={id}
                          className="w-30 h-30 rounded-lg object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${id}&backgroundColor=f8fafc`;
                          }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <input 
                    autoFocus
                    className="rpg-input flex-1"
                    placeholder="Ime tvog heroja..."
                    value={newProfileName}
                    onChange={e => setNewProfileName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleCreateProfile()}
                  />
                  <button onClick={handleCreateProfile} className="rpg-button">Započni</button>
                  <button onClick={() => setShowNewProfileInput(false)} className="rpg-button-secondary"><X /></button>
                </div>
              </div>
            )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            {profiles.map(p => (
              <div 
                key={p.id}
                onClick={() => { setActiveProfile(p); setView('dashboard'); }}
                className="rpg-card p-6 cursor-pointer hover:border-brand-500 group relative bg-white"
              >
                <div className="flex justify-between items-center">
                  <div className="text-left flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-50 border border-border flex items-center justify-center overflow-hidden">
                      <img 
                        src={`/avatars/${p.avatar_id}.png`} 
                        alt="Avatar"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${p.avatar_id}&backgroundColor=f8fafc`;
                        }}
                      />
                    </div>
                    <div>
                      <h3 className="text-lg font-serif font-bold text-slate-900">{p.name}</h3>
                      <p className="text-[10px] text-brand-600 font-bold uppercase tracking-widest">Level {calculateLevelInfo(p.total_xp).level}</p>
                    </div>
                  </div>
                  <button 
                    onClick={(e) => handleDeleteProfile(p.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      
      </motion.div>
    </div>
  );

  const renderDashboard = () => {
    if (!activeProfile || !levelInfo) return null;
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Side: Books Table */}
          <div className="flex-1 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-serif font-bold text-slate-900">Moja Biblioteka</h2>
              <div className="flex gap-2">
                <button onClick={() => setView('read')} className="rpg-button-secondary flex items-center gap-2">
                  <CheckCircle2 size={18} /> Pročitano
                </button>
                <button onClick={() => setView('scoreboard')} className="rpg-button-secondary flex items-center gap-2">
                  <Trophy size={18} /> Scoreboard
                </button>
              </div>
            </div>

            <div className="rpg-card p-4 bg-slate-50 flex flex-wrap gap-4 border-slate-200">
              <div className="flex-1 min-w-[200px]">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 block">Naslov</label>
                <input 
                  className="rpg-input w-full" 
                  placeholder="Pretraži..." 
                  value={filterTitle}
                  onChange={e => setFilterTitle(e.target.value)}
                />
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 block">Autor</label>
                <input 
                  className="rpg-input w-full" 
                  placeholder="Pretraži..." 
                  value={filterAuthor}
                  onChange={e => setFilterAuthor(e.target.value)}
                />
              </div>
              <div className="w-48">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 block">Kategorija</label>
                <select 
                  className="rpg-input w-full"
                  value={filterCategory}
                  onChange={e => setFilterCategory(e.target.value)}
                >
                  <option value="">Sve</option>
                  {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
            </div>

            <div className="rpg-card overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-4 font-bold cursor-pointer hover:bg-slate-100 transition-colors text-slate-600" onClick={() => handleSort('title')}>
                      <div className="flex items-center gap-2">Naslov <ArrowUpDown size={14} className="opacity-50" /></div>
                    </th>
                    <th className="p-4 font-bold cursor-pointer hover:bg-slate-100 transition-colors text-slate-600" onClick={() => handleSort('author')}>
                      <div className="flex items-center gap-2">Autor <ArrowUpDown size={14} className="opacity-50" /></div>
                    </th>
                    <th className="p-4 font-bold cursor-pointer hover:bg-slate-100 transition-colors text-slate-600" onClick={() => handleSort('category_name')}>
                      <div className="flex items-center gap-2">Kategorija <ArrowUpDown size={14} className="opacity-50" /></div>
                    </th>
                    <th className="p-4 font-bold cursor-pointer hover:bg-slate-100 transition-colors text-slate-600" onClick={() => handleSort('xp')}>
                      <div className="flex items-center gap-2">XP <ArrowUpDown size={14} className="opacity-50" /></div>
                    </th>
                    <th className="p-4 font-bold text-center text-slate-600">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBooks.map(b => {
                    const xp = Math.round(b.pages * (b.category_coefficient || 1) * FORMAT_COEFFICIENTS[b.format]);
                    return (
                      <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-4 font-medium text-slate-900">{b.title}</td>
                        <td className="p-4 text-slate-500">{b.author}</td>
                        <td className="p-4">
                          <span className="px-2 py-1 bg-brand-50 text-brand-700 text-xs font-bold rounded uppercase border border-brand-100">
                            {b.category_name}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold text-brand-600">+{xp}</td>
                        <td className="p-4 text-center">
                          <input 
                            type="checkbox" 
                            className="w-5 h-5 accent-brand-600 cursor-pointer"
                            onChange={() => handleMarkAsRead(b.id)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredBooks.length === 0 && (
                <div className="p-12 text-center text-slate-300 italic font-serif">
                  Nema knjiga koje odgovaraju filterima ili su sve pročitane.
                </div>
              )}
            </div>
          </div>

          {/* Right Side: Profile Info */}
          <div className="w-full lg:w-80 space-y-6">
            <div className="rpg-card p-8 text-center space-y-6">
              <div className="relative inline-block">
                <div className="w-42 h-42 mx-auto rounded-2xl bg-slate-50 border-2 border-border shadow-sm flex items-center justify-center overflow-hidden">
                  <img 
                    key={activeProfile.avatar_id}
                    src={`/avatars/${activeProfile.avatar_id}.png`} 
                    alt="Avatar"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${activeProfile.avatar_id}&backgroundColor=f8fafc`;
                    }}
                  />
                </div>
                {levelInfo.level > 1 && levelInfo.level > activeProfile.last_avatar_change_level && (
                  <button 
                    onClick={() => setShowAvatarPicker(true)}
                    className="absolute -bottom-2 -right-2 bg-brand-600 text-white p-2 rounded-lg flex items-center justify-center border-2 border-white hover:bg-brand-700 transition-colors shadow-md"
                    title="Promeni Avatar"
                  >
                    <RefreshCw size={16} />
                  </button>
                )}
              </div>
              
              <div className="flex items-center justify-center gap-4 pt-2">
                <div className="bg-brand-600 text-white w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-sm text-sm">
                  {levelInfo.level}
                </div>
                <div className="text-left">
                  <h2 className="text-2xl font-serif font-bold text-slate-900 leading-tight">{activeProfile.name}</h2>
                  <p className="text-brand-600 font-serif italic text-xs">{levelInfo.title}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  <span>XP Progres</span>
                  <span>{Math.round(activeProfile.total_xp - levelInfo.xpStart)} / {Math.round(levelInfo.xpNext - levelInfo.xpStart)}</span>
                </div>
                <div className="level-bar h-2">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${levelInfo.progress}%` }}
                    className="level-bar-fill"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                <div>
                  <p className="text-2xl font-serif font-bold text-slate-900">{books.length}</p>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Ukupno</p>
                </div>
                <div>
                  <p className="text-2xl font-serif font-bold text-brand-600">{readBooks.length}</p>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Pročitano</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderOptions = () => (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-12">
      <div className="flex items-center gap-4">
        <button onClick={() => setView(activeProfile ? 'dashboard' : 'home')} className="p-2 hover:bg-brand-50 rounded-full transition-colors text-slate-900"><ChevronLeft /></button>
        <h2 className="text-4xl font-serif font-bold text-slate-900">Podešavanja</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Categories Management */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-serif font-bold flex items-center gap-2 text-slate-900"><Settings size={24} /> Kategorije</h3>
            <button 
              onClick={async () => {
                setConfirmModal({
                  show: true,
                  title: 'Resetuj Kategorije',
                  message: 'Ovo će obrisati sve trenutne kategorije i vratiti ih na podrazumevane vrednosti. Da li ste sigurni?',
                  onConfirm: async () => {
                    await fetch('/api/categories/reset', { method: 'POST' });
                    fetchCategories();
                    fetchBooks(); // Refresh books to see updated category names
                    setConfirmModal(null);
                  }
                });
              }}
              className="text-[10px] font-bold uppercase tracking-widest text-brand-600 hover:text-brand-700 transition-colors"
            >
              Resetuj na Default
            </button>
          </div>
          <div className="rpg-card">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-border">
                <tr>
                  <th className="p-3 text-xs font-bold uppercase text-slate-500">Naziv</th>
                  <th className="p-3 text-xs font-bold uppercase text-slate-500">Težina</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {categories.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-3 font-medium text-slate-900">
                      {editingCategory?.id === c.id ? (
                        <input 
                          className="rpg-input text-sm w-full"
                          defaultValue={c.name}
                          id={`edit-cat-name-${c.id}`}
                        />
                      ) : c.name}
                    </td>
                    <td className="p-3 font-mono text-brand-600">
                      {editingCategory?.id === c.id ? (
                        <input 
                          type="number"
                          step="0.01"
                          className="rpg-input text-sm w-20"
                          defaultValue={c.coefficient}
                          id={`edit-cat-coeff-${c.id}`}
                        />
                      ) : c.coefficient.toFixed(2)}
                    </td>
                    <td className="p-3 text-right space-x-2">
                      {editingCategory?.id === c.id ? (
                        <>
                          <button onClick={async () => {
                            const name = (document.getElementById(`edit-cat-name-${c.id}`) as HTMLInputElement).value;
                            const coeff = parseFloat((document.getElementById(`edit-cat-coeff-${c.id}`) as HTMLInputElement).value);
                            await fetch(`/api/categories/${c.id}`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ name, coefficient: coeff })
                            });
                            setEditingCategory(null);
                            fetchCategories();
                          }} className="text-green-600 p-1 hover:bg-green-50 rounded transition-colors font-bold text-xs">Spremi</button>
                          <button onClick={() => setEditingCategory(null)} className="text-slate-400 p-1 hover:bg-slate-100 rounded transition-colors font-bold text-xs">Otkaži</button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => setEditingCategory(c)} className="text-slate-400 p-1 hover:text-brand-600 hover:bg-brand-50 rounded transition-colors"><Settings size={16} /></button>
                          <button onClick={async () => {
                            setConfirmModal({
                              show: true,
                              title: 'Obriši Kategoriju',
                              message: 'Da li ste sigurni da želite da obrišete ovu kategoriju?',
                              onConfirm: async () => {
                                await fetch(`/api/categories/${c.id}`, { method: 'DELETE' });
                                fetchCategories();
                                setConfirmModal(null);
                              }
                            });
                          }} className="text-slate-400 p-1 hover:text-red-500 hover:bg-red-50 rounded transition-colors"><Trash2 size={16} /></button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="p-4 bg-slate-50/50 border-t border-border">
              <form className="flex gap-2" onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const name = (form.elements.namedItem('name') as HTMLInputElement).value;
                const coeff = parseFloat((form.elements.namedItem('coeff') as HTMLInputElement).value);
                await fetch('/api/categories', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ name, coefficient: coeff })
                });
                form.reset();
                fetchCategories();
              }}>
                <input name="name" className="rpg-input flex-1 text-sm" placeholder="Nova kategorija..." required />
                <input name="coeff" type="number" step="0.01" className="rpg-input w-20 text-sm" placeholder="1.00" required />
                <button className="rpg-button text-sm">Add</button>
              </form>
            </div>
          </div>
        </section>

        {/* Data Management */}
        <section className="space-y-6">
          <h3 className="text-2xl font-serif font-bold flex items-center gap-2 text-slate-900"><Download size={24} /> Podaci</h3>
          <div className="rpg-card p-6 space-y-6">
            <div className="space-y-2">
              <h4 className="font-bold text-[10px] uppercase tracking-wider text-slate-400">Export Biblioteke</h4>
              <p className="text-sm text-slate-500">Preuzmite sve knjige iz biblioteke u CSV formatu.</p>
              <button 
                onClick={handleExportCSV}
                className="rpg-button w-full flex items-center justify-center gap-2"
              >
                <Download size={18} /> Export CSV
              </button>
            </div>
            
            <div className="space-y-2 pt-4 border-t border-border">
              <h4 className="font-bold text-[10px] uppercase tracking-wider text-slate-400">Import Biblioteke</h4>
              <p className="text-sm text-slate-500">Otpremite CSV fajl da dodate knjige u biblioteku. (Format: Naslov, Autor, Kategorija, Format, Stranice)</p>
              <label className="rpg-button-secondary w-full flex items-center justify-center gap-2 cursor-pointer">
                <Upload size={18} /> Import CSV
                <input 
                  type="file" 
                  accept=".csv" 
                  className="hidden" 
                  onChange={handleImportCSV}
                />
              </label>
            </div>

            <div className="space-y-2 pt-4 border-t border-border">
              <h4 className="font-bold text-[10px] uppercase tracking-wider text-red-500">Opasna Zona</h4>
              <p className="text-sm text-slate-500">Obrišite sve knjige i sav napredak iz baze podataka.</p>
              <button 
                onClick={handleDeleteAllBooks}
                className="rpg-button bg-red-600 hover:bg-red-700 w-full flex items-center justify-center gap-2"
              >
                <Trash2 size={18} /> Obriši Sve Knjige
              </button>
            </div>
          </div>
        </section>

        {/* Books Management */}
        <section className="space-y-6 md:col-span-2">
          <h3 className="text-2xl font-serif font-bold flex items-center gap-2 text-slate-900"><BookOpen size={24} /> Knjige</h3>
          <div className="rpg-card p-6 space-y-4">
            <h4 className="font-bold text-[10px] uppercase tracking-wider text-slate-400">Dodaj Novu Knjigu</h4>
            <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={async (e) => {
              e.preventDefault();
              const form = e.target as HTMLFormElement;
              const data = {
                title: (form.elements.namedItem('title') as HTMLInputElement).value,
                author: (form.elements.namedItem('author') as HTMLInputElement).value,
                category_id: parseInt((form.elements.namedItem('category') as HTMLSelectElement).value),
                format: (form.elements.namedItem('format') as HTMLSelectElement).value,
                pages: parseInt((form.elements.namedItem('pages') as HTMLInputElement).value)
              };
              await fetch('/api/books', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
              });
              form.reset();
              fetchBooks();
            }}>
              <input name="title" className="rpg-input w-full" placeholder="Naslov knjige" required />
              <input name="author" className="rpg-input w-full" placeholder="Autor" required />
              <div className="grid grid-cols-2 gap-4">
                <select name="category" className="rpg-input" required>
                  <option value="">Kategorija</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select name="format" className="rpg-input" required>
                  <option value="S">S (0.9)</option>
                  <option value="M">M (1.0)</option>
                  <option value="L">L (1.1)</option>
                  <option value="XL">XL (1.2)</option>
                </select>
              </div>
              <input name="pages" type="number" className="rpg-input w-full" placeholder="Broj stranica" required />
              <button className="rpg-button w-full py-3 text-lg">Dodaj u Biblioteku</button>
            </form>
          </div>
        </section>
      </div>

      <section className="space-y-6">
        <h3 className="text-2xl font-serif font-bold text-brand-600">Sve Knjige</h3>
        <div className="rpg-card overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-border">
              <tr>
                <th className="p-4 text-xs font-bold uppercase text-slate-500">Naslov</th>
                <th className="p-4 text-xs font-bold uppercase text-slate-500">Autor</th>
                <th className="p-4 text-xs font-bold uppercase text-slate-500">Kategorija</th>
                <th className="p-4 text-xs font-bold uppercase text-slate-500">Format</th>
                <th className="p-4 text-xs font-bold uppercase text-slate-500">Strane</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {books.map(b => (
                <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 font-medium text-slate-900">
                    {editingBook?.id === b.id ? (
                      <input id={`edit-book-title-${b.id}`} className="rpg-input text-sm w-full" defaultValue={b.title} />
                    ) : b.title}
                  </td>
                  <td className="p-4 text-slate-500">
                    {editingBook?.id === b.id ? (
                      <input id={`edit-book-author-${b.id}`} className="rpg-input text-sm w-full" defaultValue={b.author} />
                    ) : b.author}
                  </td>
                  <td className="p-4 text-sm text-slate-600">
                    {editingBook?.id === b.id ? (
                      <select id={`edit-book-cat-${b.id}`} className="rpg-input text-sm w-full" defaultValue={b.category_id}>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    ) : b.category_name}
                  </td>
                  <td className="p-4 font-mono text-brand-600">
                    {editingBook?.id === b.id ? (
                      <select id={`edit-book-format-${b.id}`} className="rpg-input text-sm w-full" defaultValue={b.format}>
                        <option value="S">S</option>
                        <option value="M">M</option>
                        <option value="L">L</option>
                        <option value="XL">XL</option>
                      </select>
                    ) : b.format}
                  </td>
                  <td className="p-4 font-mono text-brand-600">
                    {editingBook?.id === b.id ? (
                      <input id={`edit-book-pages-${b.id}`} type="number" className="rpg-input text-sm w-20" defaultValue={b.pages} />
                    ) : b.pages}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    {editingBook?.id === b.id ? (
                      <>
                        <button onClick={async () => {
                          const title = (document.getElementById(`edit-book-title-${b.id}`) as HTMLInputElement).value;
                          const author = (document.getElementById(`edit-book-author-${b.id}`) as HTMLInputElement).value;
                          const category_id = parseInt((document.getElementById(`edit-book-cat-${b.id}`) as HTMLSelectElement).value);
                          const format = (document.getElementById(`edit-book-format-${b.id}`) as HTMLSelectElement).value;
                          const pages = parseInt((document.getElementById(`edit-book-pages-${b.id}`) as HTMLInputElement).value);
                          
                          await fetch(`/api/books/${b.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ title, author, category_id, format, pages })
                          });
                          setEditingBook(null);
                          fetchBooks();
                          fetchProfiles();
                        }} className="text-green-600 p-1 hover:bg-green-50 rounded transition-colors font-bold text-xs">Spremi</button>
                        <button onClick={() => setEditingBook(null)} className="text-slate-400 p-1 hover:bg-slate-100 rounded transition-colors font-bold text-xs">Otkaži</button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => setEditingBook(b)} className="text-slate-400 p-2 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"><Settings size={18} /></button>
                        <button onClick={async () => {
                          setConfirmModal({
                            show: true,
                            title: 'Obriši Knjigu',
                            message: 'Da li ste sigurni da želite da obrišete ovu knjigu iz biblioteke?',
                            onConfirm: async () => {
                              await fetch(`/api/books/${b.id}`, { method: 'DELETE' });
                              fetchBooks();
                              setConfirmModal(null);
                            }
                          });
                        }} className="text-slate-400 p-2 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={18} /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );

  const renderRead = () => (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('dashboard')} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><ChevronLeft /></button>
          <h2 className="text-4xl font-serif font-bold text-slate-900">Pročitane Knjige</h2>
        </div>
        <button 
          onClick={handleResetProfile}
          className="rpg-button bg-red-600 hover:bg-red-700 flex items-center gap-2"
        >
          <RefreshCw size={18} /> Resetuj Profil
        </button>
      </div>

      <div className="rpg-card overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="p-4 font-serif font-bold text-slate-600">Naslov</th>
              <th className="p-4 font-serif font-bold text-slate-600">Autor</th>
              <th className="p-4 font-serif font-bold text-slate-600">XP Osvojeno</th>
              <th className="p-4 text-center font-serif font-bold text-slate-600">Vrati</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {readBooks.map(b => (
              <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                <td className="p-4 font-medium text-slate-900">{b.title}</td>
                <td className="p-4 text-slate-500">{b.author}</td>
                <td className="p-4 font-mono font-bold text-brand-600">+{Math.round(b.xp || 0)}</td>
                <td className="p-4 text-center">
                  <button 
                    onClick={() => handleUncheckBook(b.id)}
                    className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all"
                  >
                    <RefreshCw size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {readBooks.length === 0 && (
          <div className="p-12 text-center text-slate-300 italic">
            Još uvek niste završili nijednu knjigu. Vreme je za čitanje!
          </div>
        )}
      </div>
    </div>
  );

  const renderScoreboard = () => (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <div className="flex items-center gap-4">
        <button onClick={() => setView('dashboard')} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><ChevronLeft /></button>
        <h2 className="text-4xl font-serif font-bold text-slate-900">Scoreboard & Statistika</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 space-y-6">
          <div className="rpg-card overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-4 font-serif font-bold text-slate-600">Titula</th>
                  <th className="p-4 font-serif font-bold text-slate-600">Profil</th>
                  <th className="p-4 font-serif font-bold text-slate-600 text-center">Level</th>
                  <th className="p-4 font-serif font-bold text-slate-600">Ukupan XP</th>
                  <th className="p-4 font-serif font-bold text-slate-600 w-48">Progres</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...profiles].sort((a, b) => b.total_xp - a.total_xp).map(p => {
                  const info = calculateLevelInfo(p.total_xp);
                  return (
                    <tr key={p.id} className={activeProfile?.id === p.id ? 'bg-brand-50' : 'hover:bg-slate-50 transition-colors'}>
                      <td className="p-4 italic text-brand-600 font-serif">{info.title}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0">
                            <img 
                              src={`/avatars/${p.avatar_id}.png`} 
                              alt="Avatar"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${p.avatar_id}&backgroundColor=f8fafc`;
                              }}
                            />
                          </div>
                          <span className="font-bold text-slate-900">{p.name}</span>
                        </div>
                      </td>
                      <td className="p-4 text-center font-mono text-brand-600">{info.level}</td>
                      <td className="p-4 font-mono text-brand-600">{Math.round(p.total_xp)}</td>
                      <td className="p-4">
                        <div className="level-bar">
                          <div className="level-bar-fill" style={{ width: `${info.progress}%` }}></div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rpg-card p-4 space-y-4 scale-[0.85] origin-top">
            <h3 className="text-base font-serif font-bold text-slate-900 border-b border-border pb-1.5">Globalna Statistika</h3>
            
            <div className="grid grid-cols-1 gap-2">
              <div className="p-2.5 bg-slate-50 rounded-xl border border-border">
                <p className="text-[10px] font-bold uppercase text-slate-400 mb-0.5">Ukupno Knjiga</p>
                <p className="text-xl font-serif font-bold text-slate-900">{stats.totalBooks}</p>
              </div>
              
              <div className="p-2.5 bg-brand-50 rounded-xl border border-brand-100">
                <p className="text-[10px] font-bold uppercase text-brand-400 mb-0.5">Ukupno Moguće XP</p>
                <p className="text-xl font-serif font-bold text-brand-600">{Math.round(stats.totalPossibleXp)}</p>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-xl border border-border">
                <p className="text-[10px] font-bold uppercase text-slate-400 mb-0.5">Prosečan XP po Knjizi</p>
                <p className="text-xl font-serif font-bold text-slate-900">{Math.round(stats.averageXp)}</p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Učestalost Kategorija</h4>
              <div className="space-y-1">
                {stats.categoryStats.map(cat => (
                  <div key={cat.name} className="flex justify-between text-[14px]">
                    <span className="font-medium text-slate-700 truncate max-w-[110px]">{cat.name}</span>
                    <span className="text-slate-400 font-mono">{cat.percentage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pb-20 bg-background">
      {/* Navigation */}
      <nav className="bg-surface border-b border-border sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => { setActiveProfile(null); setView('home'); }}
              className="font-serif font-bold text-2xl tracking-tight text-slate-900 hover:text-brand-600 transition-colors"
            >
              ScrollPath
            </button>
            
            {activeProfile && (
              <div className="hidden md:flex items-center gap-2 border-l border-border pl-6">
                <button 
                  onClick={() => setView('dashboard')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all font-medium text-sm ${view === 'dashboard' ? 'bg-brand-50 text-brand-600' : 'text-text-muted hover:text-brand-600 hover:bg-brand-50'}`}
                >
                  <Home size={18} /> Dashboard
                </button>
                <button 
                  onClick={() => setView('scoreboard')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all font-medium text-sm ${view === 'scoreboard' ? 'bg-brand-50 text-brand-600' : 'text-text-muted hover:text-brand-600 hover:bg-brand-50'}`}
                >
                  <Trophy size={18} /> Scoreboard
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowPasswordModal(true)}
              className="p-2 text-text-muted hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-all"
              title="Opcije"
            >
              <Settings size={22} />
            </button>

            {activeProfile ? (
              <div className="flex items-center gap-3 pl-4 border-l border-border">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold leading-none text-slate-900">{activeProfile.name}</p>
                  <p className="text-[10px] uppercase tracking-widest text-brand-600 font-bold">Lvl {levelInfo?.level}</p>
                </div>
                <button 
                  onClick={() => { setActiveProfile(null); setView('home'); }}
                  className="p-2 text-text-muted hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                  title="Odjavi se"
                >
                  <LogOut size={20} />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </nav>

      {/* Mobile Navigation (Bottom) */}
      {activeProfile && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-border z-40 flex justify-around p-2 shadow-lg">
          <button onClick={() => setView('dashboard')} className={`flex flex-col items-center p-2 transition-colors ${view === 'dashboard' ? 'text-brand-600' : 'text-text-muted'}`}>
            <Home size={20} />
            <span className="text-[10px] font-bold uppercase">Home</span>
          </button>
          <button onClick={() => setView('scoreboard')} className={`flex flex-col items-center p-2 transition-colors ${view === 'scoreboard' ? 'text-brand-600' : 'text-text-muted'}`}>
            <Trophy size={20} />
            <span className="text-[10px] font-bold uppercase">Scores</span>
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={view + (activeProfile?.id || '')}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {view === 'home' && renderHome()}
          {view === 'dashboard' && renderDashboard()}
          {view === 'options' && renderOptions()}
          {view === 'read' && renderRead()}
          {view === 'scoreboard' && renderScoreboard()}
        </motion.div>
      </AnimatePresence>

      {/* Password Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowPasswordModal(false);
                setPasswordInput('');
                setPasswordError(false);
              }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="rpg-card max-w-sm w-full p-8 relative z-10 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-serif font-bold text-slate-900">Admin Pristup</h3>
                <button 
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordInput('');
                    setPasswordError(false);
                  }} 
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X />
                </button>
              </div>
              
              <form onSubmit={handleOptionsAccess} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-slate-400 tracking-widest">Unesite šifru</label>
                  <input 
                    type="password"
                    autoFocus
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className={`rpg-input w-full ${passwordError ? 'border-red-500 bg-red-50' : ''}`}
                    placeholder="••••••••"
                  />
                  {passwordError && (
                    <p className="text-red-500 text-[10px] font-bold uppercase">Pogrešna šifra!</p>
                  )}
                </div>
                <button 
                  type="submit"
                  className="rpg-button w-full py-3"
                >
                  Pristupi Opcijama
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Avatar Picker Modal */}
      <AnimatePresence>
        {showAvatarPicker && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAvatarPicker(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="rpg-card max-w-md w-full p-8 relative z-10 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-serif font-bold text-slate-900">Izaberi Avatar</h3>
                <button onClick={() => setShowAvatarPicker(false)} className="text-slate-400 hover:text-slate-600"><X /></button>
              </div>
              <div className="grid grid-cols-4 gap-3 max-h-[400px] overflow-y-auto p-1">
                {ALL_AVATARS.filter(id => {
                  if (!activeProfile) return true;
                  const prefix = activeProfile.avatar_id.substring(0, 2);
                  return id.startsWith(prefix);
                }).map(id => (
                  <button 
                    key={id}
                    onClick={() => handleUpdateAvatar(id)}
                    className={`p-1.5 rounded-xl border-2 transition-all hover:border-brand-500 ${ activeProfile?.avatar_id === id ? 'border-brand-600 bg-brand-50' : 'border-border bg-slate-50' }`}
                  >
                    <img 
                      src={`/avatars/${id}.png`} 
                      alt={id}
                      className="w-full aspect-square object-cover rounded-lg"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${id}&backgroundColor=f8fafc`;
                      }}
                    />
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {confirmModal?.show && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmModal(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="rpg-card max-w-md w-full p-8 relative z-10 shadow-2xl"
              >
              <div className="flex items-center gap-4 text-red-500 mb-4">
                <div className="p-3 bg-red-50 rounded-full">
                  <AlertTriangle size={32} />
                </div>
                <h3 className="text-2xl font-serif font-bold">{confirmModal.title}</h3>
              </div>
              <p className="text-slate-600 mb-8 leading-relaxed">
                {confirmModal.message}
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setConfirmModal(null)}
                  className="flex-1 px-4 py-3 border-2 border-border rounded-xl font-bold hover:bg-slate-50 transition-all text-slate-600"
                >
                  Otkaži
                </button>
                <button 
                  onClick={confirmModal.onConfirm}
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-100"
                >
                  Potvrdi
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
