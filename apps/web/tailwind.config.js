/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      /* ── Fonts ─────────────────────────────────────────────────────────── */
      fontFamily: {
        sans:    ['DM Sans', 'system-ui', 'sans-serif'],
        display: ['Cormorant Garamond', 'Georgia', 'serif'],
        mono:    ['JetBrains Mono', 'Fira Code', 'monospace'],
      },

      /* ── Brand colors (CSS variable based) ─────────────────────────────── */
      colors: {
        border:      "hsl(var(--border))",
        input:       "hsl(var(--input))",
        ring:        "hsl(var(--ring))",
        background:  "hsl(var(--background))",
        foreground:  "hsl(var(--foreground))",
        primary: {
          DEFAULT:    "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT:    "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT:    "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT:    "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT:    "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT:    "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT:    "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        /* Semantic shortcuts */
        success: { DEFAULT: "#1A6B3C", foreground: "#FFFFFF" },
        info:    { DEFAULT: "#2563EB", foreground: "#FFFFFF" },
        warning: { DEFAULT: "#D97706", foreground: "#FFFFFF" },
        /* Brand raw values for non-variable usage */
        brand: {
          red:    '#8B1A1A',
          dark:   '#5A1010',
          gold:   '#C8A96E',
          cream:  '#F7F3EC',
          bg:     '#F3F2EF',
        },
      },

      /* ── Border radius ──────────────────────────────────────────────────── */
      borderRadius: {
        none: '0',
        sm:   '0.375rem',
        DEFAULT: '0.5rem',
        md:   'calc(var(--radius) - 2px)',
        lg:   'var(--radius)',
        xl:   '1rem',
        '2xl': '1.25rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
        full: '9999px',
      },

      /* ── Spacing extras ─────────────────────────────────────────────────── */
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
        '34': '8.5rem',
        '68': '17rem',
        '76': '19rem',
        '84': '21rem',
        '88': '22rem',
        '92': '23rem',
        '96': '24rem',
        '100': '25rem',
        '112': '28rem',
        '128': '32rem',
      },

      /* ── Box shadows ────────────────────────────────────────────────────── */
      boxShadow: {
        'xs':      '0 1px 2px 0 rgba(0,0,0,.04)',
        'sm':      '0 2px 8px -2px rgba(0,0,0,.06), 0 1px 2px 0 rgba(0,0,0,.04)',
        'DEFAULT': '0 4px 16px -4px rgba(0,0,0,.08), 0 1px 4px 0 rgba(0,0,0,.04)',
        'md':      '0 4px 16px -4px rgba(0,0,0,.08), 0 2px 6px -2px rgba(0,0,0,.05)',
        'lg':      '0 8px 28px -6px rgba(0,0,0,.10), 0 2px 8px -2px rgba(0,0,0,.06)',
        'xl':      '0 16px 48px -8px rgba(0,0,0,.14), 0 4px 16px -4px rgba(0,0,0,.08)',
        '2xl':     '0 24px 64px -12px rgba(0,0,0,.18)',
        'inner':   'inset 0 2px 4px 0 rgba(0,0,0,.05)',
        'gold':    '0 4px 20px -4px rgba(200,169,110,.35)',
        'primary': '0 4px 20px -4px rgba(139,26,26,.30)',
        'card':    '0 2px 8px -2px rgba(0,0,0,.06), 0 1px 2px 0 rgba(0,0,0,.04)',
        'card-hover': '0 8px 28px -6px rgba(0,0,0,.10)',
        'none':    'none',
      },

      /* ── Transitions ────────────────────────────────────────────────────── */
      transitionTimingFunction: {
        'out-expo':  'cubic-bezier(0.16, 1, 0.3, 1)',
        'in-expo':   'cubic-bezier(0.7, 0, 0.84, 0)',
        'bounce-sm': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      transitionDuration: {
        '0':   '0ms',
        '150': '150ms',
        '220': '220ms',
        '380': '380ms',
        '420': '420ms',
        '600': '600ms',
        '800': '800ms',
      },

      /* ── Typography ─────────────────────────────────────────────────────── */
      fontSize: {
        '2xs': ['0.65rem',  { lineHeight: '1rem' }],
        'xs':  ['0.75rem',  { lineHeight: '1.125rem' }],
        'sm':  ['0.875rem', { lineHeight: '1.375rem' }],
        'base':['1rem',     { lineHeight: '1.6rem' }],
        'lg':  ['1.125rem', { lineHeight: '1.75rem' }],
        'xl':  ['1.25rem',  { lineHeight: '1.875rem' }],
      },

      /* ── Z-index ────────────────────────────────────────────────────────── */
      zIndex: {
        '60':  '60',
        '70':  '70',
        '80':  '80',
        '90':  '90',
        '100': '100',
        '200': '200',
      },

      /* ── Animations ─────────────────────────────────────────────────────── */
      keyframes: {
        "accordion-down": {
          from: { height: "0", opacity: "0" },
          to:   { height: "var(--radix-accordion-content-height)", opacity: "1" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)", opacity: "1" },
          to:   { height: "0", opacity: "0" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to:   { opacity: "1" },
        },
        "slide-in-from-right": {
          from: { transform: "translateX(100%)", opacity: "0" },
          to:   { transform: "translateX(0)",    opacity: "1" },
        },
        "slide-in-from-left": {
          from: { transform: "translateX(-100%)", opacity: "0" },
          to:   { transform: "translateX(0)",     opacity: "1" },
        },
        "slide-in-from-bottom": {
          from: { transform: "translateY(24px)", opacity: "0" },
          to:   { transform: "translateY(0)",    opacity: "1" },
        },
      },
      animation: {
        "accordion-down":        "accordion-down 0.22s cubic-bezier(0.16,1,0.3,1)",
        "accordion-up":          "accordion-up 0.18s cubic-bezier(0.7,0,0.84,0)",
        "fade-in":               "fade-in 0.3s ease both",
        "slide-in-from-right":   "slide-in-from-right 0.38s cubic-bezier(0.16,1,0.3,1) both",
        "slide-in-from-left":    "slide-in-from-left 0.38s cubic-bezier(0.16,1,0.3,1) both",
        "slide-in-from-bottom":  "slide-in-from-bottom 0.38s cubic-bezier(0.16,1,0.3,1) both",
      },

      /* ── Background images ──────────────────────────────────────────────── */
      backgroundImage: {
        'gradient-radial':  'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':   'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'noise':            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E\")",
      },

      /* ── Screens extras ─────────────────────────────────────────────────── */
      screens: {
        'xs':   '480px',
        '3xl':  '1600px',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
