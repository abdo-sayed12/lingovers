/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#4F46E5',
          accent: '#14B8A6',
          amber: '#F59E0B',
          ink: '#0F172A',
          muted: '#64748B',
          surface: '#F8FAFC'
        }
      },
      boxShadow: {
        card: '0 4px 20px -4px rgba(15,23,42,0.08)',
        lift: '0 18px 45px -20px rgba(79,70,229,0.35)'
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
