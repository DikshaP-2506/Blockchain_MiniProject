/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9f1',
          100: '#dcf1e0',
          200: '#bbe1c5',
          300: '#8dc89e',
          400: '#5ba872',
          500: '#3c8c56',
          600: '#2d7144',
          700: '#255a38',
          800: '#1f482f',
          900: '#1a3c28',
        },
      },
      boxShadow: {
        'premium': '0 10px 30px -10px rgba(0, 0, 0, 0.05)',
      }
    },
  },
  plugins: [],
}
