/**
 * useKeyboardShortcuts — registers shortcuts and calls handlers
 *
 * shortcuts: Array<{
 *   key: string,
 *   ctrl?: boolean,
 *   meta?: boolean,
 *   shift?: boolean,
 *   alt?: boolean,
 *   handler: () => void,
 *   description: string,
 * }>
 *
 * Also exports:
 *   KeyboardShortcutsHelp  — modal component showing all shortcuts (press "?")
 *   SUPERADMIN_SHORTCUTS   — default shortcut definitions for the SuperAdmin layout
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Keyboard, X } from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Hook ────────────────────────────────────────────────────────────────────

/**
 * @param {Array} shortcuts
 * @param {object} [opts]
 * @param {boolean} [opts.enabled=true]  — set to false to disable all shortcuts
 */
export function useKeyboardShortcuts(shortcuts = [], { enabled = true } = {}) {
  // Stable ref so the listener never becomes stale
  const shortcutsRef = useRef(shortcuts);
  useEffect(() => {
    shortcutsRef.current = shortcuts;
  }, [shortcuts]);

  useEffect(() => {
    if (!enabled) return;

    const handler = (e) => {
      // Never fire inside inputs/textareas unless the shortcut explicitly opts in
      const tagName = document.activeElement?.tagName ?? '';
      const isEditable =
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        document.activeElement?.isContentEditable;

      for (const shortcut of shortcutsRef.current) {
        const {
          key,
          ctrl = false,
          meta = false,
          shift = false,
          alt = false,
          handler: fn,
          allowInInput = false,
        } = shortcut;

        if (isEditable && !allowInInput) continue;

        const keyMatch =
          e.key === key ||
          e.key.toLowerCase() === key.toLowerCase();

        const ctrlMatch = ctrl ? e.ctrlKey : !e.ctrlKey || meta; // if meta is also required, ctrlKey doesn't matter
        const metaMatch = meta ? e.metaKey : !e.metaKey || ctrl;
        const shiftMatch = shift ? e.shiftKey : !e.shiftKey;
        const altMatch = alt ? e.altKey : !e.altKey;

        // Support ctrl/meta as "either Ctrl or Cmd"
        const modifierMatch = (() => {
          if (ctrl && meta) {
            // Must have both — rare, skip
            return e.ctrlKey && e.metaKey;
          }
          if (ctrl || meta) {
            // Accept either Ctrl or Cmd
            return (e.ctrlKey || e.metaKey) && shiftMatch && altMatch;
          }
          return !e.ctrlKey && !e.metaKey && shiftMatch && altMatch;
        })();

        if (keyMatch && modifierMatch) {
          e.preventDefault();
          fn(e);
          break;
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [enabled]);
}

// ─── KeyboardShortcutsHelp modal ─────────────────────────────────────────────

export function KeyboardShortcutsHelp({ shortcuts = [], isOpen, onClose }) {
  // Allow closing with Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handler, { capture: true });
    return () => window.removeEventListener('keydown', handler, { capture: true });
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Raccourcis clavier"
    >
      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 w-full max-w-lg mx-4 overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-100">
            <Keyboard className="w-5 h-5 text-[#8B1A1A]" />
            <h2 className="text-base font-semibold">Raccourcis clavier</h2>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Table */}
        <div className="overflow-y-auto max-h-[60vh]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800">
                <th className="px-5 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-zinc-400 w-40">
                  Raccourci
                </th>
                <th className="px-5 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Description
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800/60">
              {shortcuts.map((sc, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <td className="px-5 py-3">
                    <ShortcutBadge shortcut={sc} />
                  </td>
                  <td className="px-5 py-3 text-zinc-700 dark:text-zinc-300">
                    {sc.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer hint */}
        <div className="px-5 py-3 border-t border-zinc-100 dark:border-zinc-800 text-[11px] text-zinc-400 text-right">
          Appuyez sur{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[10px]">
            ?
          </kbd>{' '}
          pour afficher / masquer cette aide
        </div>
      </div>
    </div>
  );
}

// ─── Badge helper ─────────────────────────────────────────────────────────────

function ShortcutBadge({ shortcut }) {
  const parts = [];

  if (shortcut.ctrl || shortcut.meta) {
    parts.push(
      <span key="mod" className="flex items-center gap-0.5">
        <kbd className={kbdCls}>Ctrl</kbd>
        <span className="text-zinc-400">/</span>
        <kbd className={kbdCls}>⌘</kbd>
      </span>
    );
  }
  if (shortcut.shift) parts.push(<kbd key="shift" className={kbdCls}>⇧</kbd>);
  if (shortcut.alt) parts.push(<kbd key="alt" className={kbdCls}>Alt</kbd>);

  const keyLabel =
    shortcut.key === '?' ? '?' :
    shortcut.key === 'Escape' ? 'Esc' :
    shortcut.key.toUpperCase();

  parts.push(<kbd key="key" className={kbdCls}>{keyLabel}</kbd>);

  return (
    <span className="inline-flex items-center gap-1 flex-wrap">
      {parts}
    </span>
  );
}

const kbdCls =
  'inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[11px] font-medium ' +
  'bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-300';

// ─── SUPERADMIN_SHORTCUTS factory ────────────────────────────────────────────
// Returns the shortcut definitions. Accepts an object of action callbacks
// so callers can wire up navigation / search open, etc.
//
// Usage:
//   const shortcuts = SUPERADMIN_SHORTCUTS({ openSearch, navigate });
//   useKeyboardShortcuts(shortcuts);

export function SUPERADMIN_SHORTCUTS({ openSearch, navigate } = {}) {
  return [
    {
      key: 'k',
      ctrl: true,
      meta: true,
      description: 'Recherche globale',
      handler: () => {
        if (typeof openSearch === 'function') openSearch();
      },
      allowInInput: true, // intentionally intercepted even in inputs
    },
    {
      key: 'n',
      ctrl: true,
      meta: true,
      description: 'Nouvelles inscriptions',
      handler: () => {
        if (typeof navigate === 'function') navigate('/superadmin/inscriptions');
      },
    },
    {
      key: 'd',
      ctrl: true,
      meta: true,
      description: 'Tableau de bord',
      handler: () => {
        if (typeof navigate === 'function') navigate('/superadmin/dashboard');
      },
    },
    {
      key: 'r',
      ctrl: true,
      meta: true,
      description: 'Rafraîchir les statistiques',
      handler: () => {
        window.dispatchEvent(new CustomEvent('cpi:refresh-stats'));
      },
    },
    {
      key: '?',
      description: 'Aide raccourcis',
      handler: () => {
        window.dispatchEvent(new CustomEvent('cpi:open-shortcuts-help'));
      },
    },
    {
      key: 'Escape',
      description: 'Fermer la fenêtre active',
      handler: () => {
        window.dispatchEvent(new CustomEvent('cpi:close-modals'));
      },
      allowInInput: true,
    },
  ];
}

// ─── Convenience hook that wires SUPERADMIN_SHORTCUTS + help modal ────────────

export function useSuperAdminShortcuts({ openSearch } = {}) {
  const navigate = useNavigate();
  const [helpOpen, setHelpOpen] = useState(false);

  const shortcuts = SUPERADMIN_SHORTCUTS({ openSearch, navigate });

  // Override the "?" shortcut to toggle local state instead of dispatching
  const shortcutsWithHelp = shortcuts.map((sc) =>
    sc.key === '?'
      ? { ...sc, handler: () => setHelpOpen((v) => !v) }
      : sc
  );

  // Also listen for the event-based open
  useEffect(() => {
    const handler = () => setHelpOpen((v) => !v);
    window.addEventListener('cpi:open-shortcuts-help', handler);
    return () => window.removeEventListener('cpi:open-shortcuts-help', handler);
  }, []);

  useKeyboardShortcuts(shortcutsWithHelp);

  const HelpModal = useCallback(
    () => (
      <KeyboardShortcutsHelp
        shortcuts={shortcutsWithHelp}
        isOpen={helpOpen}
        onClose={() => setHelpOpen(false)}
      />
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [helpOpen]
  );

  return { helpOpen, setHelpOpen, HelpModal };
}
