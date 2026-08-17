/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#0B0F19',
          card: '#161B2E',
          border: '#2A3047',
          hover: '#1F263E',
        },
        esport: {
          primary: '#3B82F6', // Neon blue
          secondary: '#F59E0B', // Orange accent
          accent: '#10B981', // Green for success/solve
          danger: '#EF4444', // Red for locks
        }
      }
    },
  },
  plugins: [],
}
