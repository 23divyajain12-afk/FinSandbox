/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0d221b',
        mint: '#0f7a5c',
        sand: '#f3f1eb',
        signal: '#dc5d2a',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', '"Noto Sans Devanagari"', '"Noto Sans Tamil"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(13, 34, 27, 0.04), 0 10px 30px -10px rgba(13, 34, 27, 0.09)',
        'card-hover': '0 4px 10px rgba(13, 34, 27, 0.06), 0 18px 40px -12px rgba(13, 34, 27, 0.14)',
        glow: '0 12px 32px -8px rgba(15, 122, 92, 0.35)',
      },
    },
  },
  plugins: [],
};
