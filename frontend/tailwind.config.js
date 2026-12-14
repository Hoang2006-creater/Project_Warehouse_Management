import animate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Brand & Google Stitch Design System (Project ID: 6586243513137263819)
        brand: {
          primary: '#059669',
          secondary: '#7C3AED',
          tertiary: '#2563EB',
        },
        primary: {
          DEFAULT: '#006948',
          foreground: '#ffffff',
          container: '#00855d',
          fixed: '#85f8c4',
          'fixed-dim': '#68dba9',
        },
        'on-primary': '#ffffff',
        'on-primary-container': '#f5fff7',
        'on-primary-fixed': '#002114',
        'on-primary-fixed-variant': '#005137',
        'inverse-primary': '#68dba9',

        secondary: {
          DEFAULT: '#712ae2',
          foreground: '#ffffff',
          container: '#8a4cfc',
          fixed: '#eaddff',
          'fixed-dim': '#d2bbff',
        },
        'on-secondary': '#ffffff',
        'on-secondary-container': '#fffbff',
        'on-secondary-fixed': '#25005a',
        'on-secondary-fixed-variant': '#5a00c6',

        tertiary: {
          DEFAULT: '#0051d5',
          foreground: '#ffffff',
          container: '#316bf3',
          fixed: '#dbe1ff',
          'fixed-dim': '#b4c5ff',
        },
        'on-tertiary': '#ffffff',
        'on-tertiary-container': '#fefcff',
        'on-tertiary-fixed': '#00174b',
        'on-tertiary-fixed-variant': '#003ea8',

        surface: {
          DEFAULT: '#f9f9ff',
          bright: '#f9f9ff',
          dim: '#d2daf0',
          variant: '#dbe2f9',
          tint: '#006c4a',
          'container-lowest': '#ffffff',
          'container-low': '#f1f3ff',
          container: '#e9edff',
          'container-high': '#e0e8ff',
          'container-highest': '#dbe2f9',
        },
        'on-surface': '#141b2c',
        'on-surface-variant': '#3d4a42',
        'inverse-surface': '#293041',
        'inverse-on-surface': '#edf0ff',

        background: '#f9f9ff',
        foreground: '#141b2c',
        'on-background': '#141b2c',

        outline: {
          DEFAULT: '#6d7a72',
          variant: '#bccac0',
        },

        error: {
          DEFAULT: '#ba1a1a',
          container: '#ffdad6',
        },
        'on-error': '#ffffff',
        'on-error-container': '#93000a',

        // Shadcn UI semantic aliases mapped to Stitch tokens
        border: '#bccac0',
        input: '#bccac0',
        ring: '#006948',
        muted: {
          DEFAULT: '#f1f3ff',
          foreground: '#3d4a42',
        },
        accent: {
          DEFAULT: '#f1f3ff',
          foreground: '#141b2c',
        },
        destructive: {
          DEFAULT: '#ba1a1a',
          foreground: '#ffffff',
        },
        popover: {
          DEFAULT: '#ffffff',
          foreground: '#141b2c',
        },
        card: {
          DEFAULT: '#ffffff',
          foreground: '#141b2c',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['36px', { lineHeight: '44px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-lg-mobile': [
          '28px',
          { lineHeight: '36px', letterSpacing: '-0.02em', fontWeight: '700' },
        ],
        'headline-lg': [
          '24px',
          { lineHeight: '32px', letterSpacing: '-0.015em', fontWeight: '600' },
        ],
        'headline-lg-mobile': [
          '20px',
          { lineHeight: '28px', letterSpacing: '-0.01em', fontWeight: '600' },
        ],
        'headline-md': [
          '18px',
          { lineHeight: '26px', letterSpacing: '-0.01em', fontWeight: '600' },
        ],
        'headline-sm': ['16px', { lineHeight: '24px', fontWeight: '600' }],
        'title-lg': ['15px', { lineHeight: '22px', fontWeight: '600' }],
        'title-md': ['14px', { lineHeight: '20px', fontWeight: '600' }],
        'body-lg': ['15px', { lineHeight: '22px', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'label-md': ['13px', { lineHeight: '18px', fontWeight: '500' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.01em', fontWeight: '500' }],
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg: '0.5rem',
        xl: '0.75rem',
        '2xl': '1rem',
        full: '9999px',
      },
    },
  },
  plugins: [animate],
};
