/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#FC8019',
        primaryHover: '#E16B07',
        textMain: '#282C3F',
        textSecondary: '#686B78',
        surface: '#F4F4F5',
        success: '#60B246',
      }
    },
  },
  plugins: [],
};
