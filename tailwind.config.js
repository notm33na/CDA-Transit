/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0A0A0F',
        surface: '#111118',
        'text-primary': '#FAFAFA',
        'text-muted': '#8E8E93',
        bottleneck: '#FF6B35',
        success: '#44CF6C',
        silver: '#C0C0C0',
        'silver-light': '#E8E8E8',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
