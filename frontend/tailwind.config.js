/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFCFA',
          100: '#FAF8F4',
          200: '#F3EFE7',
          300: '#E7E0D2'
        },
        sage: {
          50: '#F3F7F4',
          100: '#E4EDE7',
          200: '#C8DACD',
          300: '#A5C0AE',
          400: '#7C9885',
          500: '#5D7B67'
        },
        forest: {
          600: '#315748',
          700: '#234236',
          800: '#1A3229',
          900: '#12221C'
        },
        terracotta: {
          500: '#B87D5B',
          600: '#9F6544'
        }
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif']
      },
      boxShadow: {
        soft: '0 8px 30px rgba(26, 50, 41, 0.06)',
        card: '0 4px 20px rgba(26, 50, 41, 0.05)',
        float: '0 16px 40px rgba(18, 34, 28, 0.14)'
      }
    }
  },
  plugins: []
};
