/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        teal: {
          primary: '#1A7A6E',
          light: '#E6F4F2',
          mid: '#A8D8D2',
          dark: '#155F57',
        },
        recyclable: {
          DEFAULT: '#2D7A3A',
          bg: '#E8F5ED',
        },
        amber: {
          waste: '#B45309',
          bg: '#FEF3C7',
        },
        waste: {
          DEFAULT: '#B91C1C',
          bg: '#FEE2E2',
        },
        page: '#F8FAFB',
        card: '#FFFFFF',
        border: '#E5E7EB',
        'text-primary': '#111827',
        'text-secondary': '#6B7280',
        'text-tertiary': '#9CA3AF',
        scanner: '#0D1117',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.06)',
        focus: '0 0 0 3px rgba(26,122,110,0.2)',
      },
    },
  },
  plugins: [],
}


