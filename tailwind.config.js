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
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E40AF',
          900: '#1E3A8A',
          950: '#172554',
        },
        primary: {
          DEFAULT: '#101B33',
          dark: '#0B1428',
          light: '#2563EB',
          surface: '#EFF6FF',
        },
        aqua: {
          50: '#F5F7FB',
          100: '#EFF6FF',
          200: '#DBEAFE',
          300: '#BFDBFE',
        }
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'card': '0 2px 8px -2px rgba(16, 27, 51, 0.08), 0 1px 4px -1px rgba(0, 0, 0, 0.04)',
        'float': '0 10px 25px -5px rgba(16, 27, 51, 0.14), 0 8px 10px -6px rgba(16, 27, 51, 0.08)',
      }
    },
  },
  plugins: [],
};
