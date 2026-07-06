/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9f0',
          500: '#4a8f3c',
          600: '#3a7530',
          700: '#2e5e26',
        },
      },
    },
  },
  plugins: [],
}
