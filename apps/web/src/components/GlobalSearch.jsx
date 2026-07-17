import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  createContext,
  useContext,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  Loader2,
  FolderOpen,
  Users,
  ShoppingCart,
  Building2,
  Clock,
  ChevronRight,
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { cn } from '@/lib/utils';

// ─── Context ────────────────────────────────────────────────────────────────

const GlobalSearchContext = createContext(null);

export function useGlobalSearch() {
  const ctx = useContext(GlobalSearchContext);
  if (!ctx) {
    throw new Error('useGlobalSearch must be used inside GlobalSearchProvider');
  }
  return ctx;
}

// ─── Provider (wrap at app/layout level) ────────────────────────────────────

export function GlobalSearchProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  // Global Cmd/Ctrl+K listener
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Listen for external close events
  useEffect(() => {
    const handler = () => close();
    window.addEventListener('cpi:close-modals', handler);
    return () => window.removeEventListener('cpi:close-modals', handler);
  }, [close]);

  return (
    <GlobalSearchContext.Provider value={{ isOpen, open, close }}>
      {children}
      {isOpen && <GlobalSearchModal onClose={close} />}
    </GlobalSearchContext.Provider>
  );
}

// ─── Constants ───────────────────────────────────────────────────────────────

const RECENT_KEY = 'cpi:global-search:recent';
const MAX_RECENT = 5;

function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveRecentSearch(query) {
  if (!query.trim()) return;
  try {
    const existing = getRecentSearches().filter(
      (q) => q.toLowerCase() !== query.toLowerCase()
    );
    const updated = [query, ...existing].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

// ─── Search helpers ──────────────────────────────────────────────────────────

async function runSearch(query) {
  const q = query.trim();
  if (!q) return { registrations: [], users: [], orders: [], biens: [] };

  const [registrationsRes, usersRes, ordersRes, biensRes] = await Promise.allSettled([
    pb.collection('registrations').getList(1, 8, {
      filter: `firstName ~ "${q}" || lastName ~ "${q}" || email ~ "${q}"`,
      $autoCancel: false,
    }),
    pb.collection('users').getList(1, 5, {
      filter: `name ~ "${q}" || email ~ "${q}"`,
      $autoCancel: false,
    }),
    pb.collection('orders').getList(1, 5, {
      filter: `clientName ~ "${q}" || lotReference ~ "${q}" || programName ~ "${q}"`,
      $autoCancel: false,
    }),
    pb.collection('biens').getList(1, 5, {
      filter: `numero_lot ~ "${q}" || typologie ~ "${q}"`,
      $autoCancel: false,
    }),
  ]);

  return {
    registrations:
      registrationsRes.status === 'fulfilled' ? registrationsRes.value.items : [],
    users: usersRes.status === 'fulfilled' ? usersRes.value.items : [],
    orders: ordersRes.status === 'fulfilled' ? ordersRes.value.items : [],
    biens: biensRes.status === 'fulfilled' ? biensRes.value.items : [],
  };
}

// ─── Result sections config ──────────────────────────────────────────────────

function buildSections(results, navigate, onClose) {
  const sections = [];

  if (results.registrations.length > 0) {
    sections.push({
      id: 'registrations',
      label: 'Dossiers',
      icon: FolderOpen,
      items: results.registrations.map((r) => ({
        id: r.id,
        primary: `${r.firstName ?? ''} ${r.lastName ?? ''}`.trim() || r.email,
        secondary: r.email || r.status || '',
        onSelect: () => {
          navigate(`/superadmin/inscriptions/${r.id}`);
          onClose();
        },
      })),
    });
  }

  if (results.users.length > 0) {
    sections.push({
      id: 'users',
      label: 'Utilisateurs',
      icon: Users,
      items: results.users.map((u) => ({
        id: u.id,
        primary: u.name || u.email,
        secondary: u.email || u.role || '',
        onSelect: () => {
          navigate('/superadmin/utilisateurs');
          onClose();
        },
      })),
    });
  }

  if (results.orders.length > 0) {
    sections.push({
      id: 'orders',
      label: 'Commandes',
      icon: ShoppingCart,
      items: results.orders.map((o) => ({
        id: o.id,
        primary: o.clientName || o.lotReference || o.id,
        secondary: o.programName || o.lotReference || '',
        onSelect: () => {
          navigate(`/superadmin/commandes/${o.id}`);
          onClose();
        },
      })),
    });
  }

  if (results.biens.length > 0) {
    sections.push({
      id: 'biens',
      label: 'Biens',
      icon: Building2,
      items: results.biens.map((b) => ({
        id: b.id,
        primary: b.numero_lot || b.id,
        secondary: b.typologie || b.program || '',
        onSelect: () => {
          navigate('/superadmin/biens');
          onClose();
        },
      })),
    });
  }

  return sections;
}

// ─── Modal component ─────────────────────────────────────────────────────────

function GlobalSearchModal({ onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null); // null = no search yet
  const [recentSearches, setRecentSearches] = useState(getRecentSearches);
  const [activeIndex, setActiveIndex] = useState(0);

  // Debounce
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  // Autofocus
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Fetch on debounced query change
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults(null);
      setLoading(false);
      setActiveIndex(0);
      return;
    }
    let cancelled = false;
    setLoading(true);
    runSearch(debouncedQuery)
      .then((data) => {
        if (!cancelled) {
          setResults(data);
          setActiveIndex(0);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  // Build flat list for keyboard nav
  const sections =
    results ? buildSections(results, navigate, handleClose) : [];
  const flatItems = sections.flatMap((s) => s.items);
  const totalCount = flatItems.length;

  function handleClose() {
    onClose();
  }

  function handleSelect(item) {
    saveRecentSearch(query);
    setRecentSearches(getRecentSearches());
    item.onSelect();
  }

  function handleRecentSelect(term) {
    setQuery(term);
    setDebouncedQuery(term);
    inputRef.current?.focus();
  }

  function handleRemoveRecent(e, term) {
    e.stopPropagation();
    const updated = recentSearches.filter((q) => q !== term);
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    setRecentSearches(updated);
  }

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        handleClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % Math.max(flatItems.length, 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) =>
          i === 0 ? Math.max(flatItems.length - 1, 0) : i - 1
        );
        return;
      }
      if (e.key === 'Enter' && flatItems[activeIndex]) {
        handleSelect(flatItems[activeIndex]);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flatItems, activeIndex]);

  // Scroll active item into view
  useEffect(() => {
    const el = listRef.current?.querySelector('[data-active="true"]');
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  let flatIndex = 0;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Recherche globale"
    >
      <div className="w-full max-w-2xl mx-4 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden flex flex-col max-h-[75vh]">

        {/* Input row */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
          {loading ? (
            <Loader2 className="w-5 h-5 text-zinc-400 animate-spin shrink-0" />
          ) : (
            <Search className="w-5 h-5 text-zinc-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un dossier, utilisateur, commande…"
            className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
              aria-label="Effacer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border border-zinc-200 dark:border-zinc-700">
            Esc
          </kbd>
        </div>

        {/* Body */}
        <div ref={listRef} className="overflow-y-auto flex-1 py-2">

          {/* Empty query — recent searches */}
          {!query && recentSearches.length > 0 && (
            <div className="px-4 pb-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1 px-1">
                Recherches récentes
              </p>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  onClick={() => handleRecentSelect(term)}
                  className="flex items-center gap-2 w-full px-2 py-2 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors group"
                >
                  <Clock className="w-4 h-4 text-zinc-400 shrink-0" />
                  <span className="flex-1 text-left">{term}</span>
                  <span
                    role="button"
                    onClick={(e) => handleRemoveRecent(e, term)}
                    className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-zinc-600 transition-all"
                    aria-label={`Supprimer "${term}"`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* No query, no recents */}
          {!query && recentSearches.length === 0 && (
            <div className="py-10 text-center text-sm text-zinc-400">
              Tapez pour rechercher dans toute la plateforme
            </div>
          )}

          {/* Loading */}
          {query && loading && (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Recherche en cours…
            </div>
          )}

          {/* Empty results */}
          {query && !loading && results && totalCount === 0 && (
            <div className="py-10 text-center text-sm text-zinc-400">
              Aucun résultat pour{' '}
              <span className="font-medium text-zinc-600 dark:text-zinc-300">
                &ldquo;{query}&rdquo;
              </span>
            </div>
          )}

          {/* Sections */}
          {!loading && sections.map((section) => {
            const SectionIcon = section.icon;
            return (
              <div key={section.id} className="mb-1">
                <p className="px-5 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {section.label}
                </p>
                {section.items.map((item) => {
                  const currentIdx = flatIndex;
                  flatIndex += 1;
                  const isActive = currentIdx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      data-active={isActive}
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setActiveIndex(currentIdx)}
                      className={cn(
                        'flex items-center gap-3 w-full px-4 py-2.5 text-left transition-colors',
                        isActive
                          ? 'bg-[#8B1A1A]/8 dark:bg-[#8B1A1A]/20'
                          : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      )}
                    >
                      <span
                        className={cn(
                          'flex items-center justify-center w-8 h-8 rounded-lg shrink-0',
                          isActive
                            ? 'bg-[#8B1A1A] text-white'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                        )}
                      >
                        <SectionIcon className="w-4 h-4" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {item.primary}
                        </span>
                        {item.secondary && (
                          <span className="block text-xs text-zinc-400 truncate">
                            {item.secondary}
                          </span>
                        )}
                      </span>
                      <ChevronRight
                        className={cn(
                          'w-4 h-4 shrink-0 transition-opacity',
                          isActive ? 'opacity-60' : 'opacity-0'
                        )}
                      />
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        {!loading && results && totalCount > 0 && (
          <div className="px-4 py-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
            <span>
              <strong className="text-zinc-600 dark:text-zinc-300">{totalCount}</strong>{' '}
              résultat{totalCount > 1 ? 's' : ''}
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[10px]">
                ↑↓
              </kbd>
              naviguer
              <kbd className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[10px]">
                ↵
              </kbd>
              sélectionner
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default GlobalSearchModal;
