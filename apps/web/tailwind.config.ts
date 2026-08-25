import type { Config } from 'tailwindcss';

export default {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: {
            DEFAULT: '#2B44A8',
            hover: '#223687',
            light: '#4E4FA0',
            dark: '#1E317D',
            surface: '#EEF2FF',
          },
          olive: {
            DEFAULT: '#78A329',
            hover: '#648821',
            light: '#A9B94A',
            dark: '#58761D',
            surface: '#F4F8E8',
          },
          cream: {
            DEFAULT: '#F3EFE6',
            light: '#FAF8F3',
            dark: '#E5E0D3',
          },
          charcoal: '#1E1E1E',
          gray: {
            50: '#F7F7F5',
            100: '#EFEFEA',
            200: '#E5E3DD',
            300: '#D1CFC7',
            400: '#9C9A93',
            500: '#75736C',
            600: '#5C5A55',
            700: '#42413C',
            800: '#2A2926',
            900: '#171615',
          },
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        heading: ['var(--font-poppins)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '12px',
        md: '10px',
        sm: '6px',
        xl: '16px',
        '2xl': '20px',
      },
      boxShadow: {
        card: '0 2px 10px -2px rgba(43, 68, 168, 0.05), 0 1px 3px -1px rgba(0, 0, 0, 0.05)',
        'card-hover': '0 10px 25px -5px rgba(43, 68, 168, 0.1), 0 8px 10px -6px rgba(43, 68, 168, 0.05)',
        elevated: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
      },
    },
  },
  plugins: [],
} satisfies Config;
