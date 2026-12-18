/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: {
          DEFAULT: '#171717',
          50: '#f6f6f6',
          100: '#e7e7e7',
          200: '#d1d1d1',
          300: '#b0b0b0',
          400: '#858585',
          500: '#606060',
          600: '#4a4a4a',
          700: '#3a3a3a',
          800: '#2a2a2a',
          900: '#1c1c1c',
          950: '#0d0d0d',
        },
        champagne: {
          DEFAULT: '#E7A66A',
          50: '#fdf8f2',
          100: '#faeddc',
          200: '#f4d9b8',
          300: '#ecc088',
          400: '#E7A66A',
          500: '#df8f4b',
          600: '#c4743a',
          700: '#a35b30',
          800: '#84492c',
          900: '#6d3d27',
          950: '#3d1f13',
        },
        ivory: {
          DEFAULT: '#F8F5F0',
          50: '#FDFCFA',
          100: '#F8F5F0',
          200: '#F1ECE3',
          300: '#E5DED5',
          400: '#D6CCC0',
          500: '#B8AB9C',
          600: '#81776E',
          700: '#5F574F',
          800: '#3E3833',
          900: '#26221E',
        },
        muted: '#81776E',
        line: '#E5DED5',
        success: {
          DEFAULT: '#24834A',
          light: '#E8F5ED',
          dark: '#1A5D35',
        },
        error: {
          DEFAULT: '#D64545',
          light: '#FBEAEA',
          dark: '#A83232',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        tightest: '-0.03em',
        wide2: '0.08em',
        wide3: '0.14em',
      },
      boxShadow: {
        card: '0 1px 2px rgba(23,23,23,0.04), 0 8px 24px rgba(23,23,23,0.06)',
        'card-hover': '0 2px 4px rgba(23,23,23,0.05), 0 16px 40px rgba(23,23,23,0.10)',
        luxury: '0 24px 64px rgba(23,23,23,0.16)',
      },
      backgroundImage: {
        'hero-vignette':
          'linear-gradient(180deg, rgba(23,23,23,0.55) 0%, rgba(23,23,23,0.25) 40%, rgba(23,23,23,0.85) 100%)',
      },
    },
  },
  plugins: [],
};
