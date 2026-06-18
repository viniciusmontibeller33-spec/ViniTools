/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'erp-bg-primary': '#0f172a',
        'erp-bg-secondary': '#1e293b',
        'erp-accent': '#f97316',
        'erp-accent-dark': '#ea580c',
        'erp-text-primary': '#f8fafc',
        'erp-text-muted': '#94a3b8'
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif']
      }
    }
  },
  plugins: []
}
