import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext.jsx';

export default function DarkModeToggle({ className = '' }) {
  const { dark, toggleDark } = useTheme();
  return (
    <button
      onClick={toggleDark}
      className={`p-2 rounded-lg transition-colors hover:bg-white/10 text-white/70 hover:text-white ${className}`}
      title={dark ? 'Mode clair' : 'Mode sombre'}
      aria-label="Toggle dark mode"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
