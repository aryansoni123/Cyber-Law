/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'skeuo-white':     '#FEFCF5',
        'skeuo-cream':     '#FAF7EC',
        'skeuo-parchment': '#F5EFD8',
        'skeuo-paper':     '#F0EDD8',
        'gold-light':      '#F5DFA0',
        'gold-mid':        '#E8C96A',
        'gold':            '#C9A84C',
        'gold-dark':       '#A8882E',
        'amber-deep':      '#7A6330',
        'amber-darkest':   '#3A2E18',
        'text-primary':    '#2C2410',
        'text-secondary':  '#7A6840',
        'text-muted':      '#B8A870',
        'text-accent':     '#C9A84C',
        'sev-low':         '#4A9E6E',
        'sev-medium':      '#D4A017',
        'sev-high':        '#C4532A',
        'sev-critical':    '#8B1A1A',
        'type-law-color':  '#2563EB',
        'type-case-color': '#C9A84C',
        'type-sc-color':   '#7C3AED',
      },
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        body:    ['DM Sans', 'sans-serif'],
        mono:    ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        'skeuo':    '14px',
        'skeuo-lg': '20px',
        'skeuo-xl': '28px',
      },
    },
  },
  plugins: [],
}
