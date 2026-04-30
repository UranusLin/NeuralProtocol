import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Cypher-Live palette (cyan / blue)
        cypher: {
          50: '#e0fcff',
          400: '#00d4ff',
          500: '#00b8f0',
          600: '#0099d4',
          glow: '#00f5ff',
        },
        // Void-Streamers palette (red / orange)
        void: {
          50: '#ffe4ef',
          400: '#ff3377',
          500: '#ff0055',
          600: '#cc0044',
          glow: '#ff0066',
        },
        // Genesis-Idols palette (purple / magenta)
        genesis: {
          50: '#f5e4ff',
          400: '#cc44ff',
          500: '#bb00ff',
          600: '#9900cc',
          glow: '#cc00ff',
        },
        // UI base — warm dark (not cold blue-black)
        surface: '#0f0d09',
        panel: '#181510',
        'panel-2': '#201e18',
        border: '#28221a',
        muted: '#7a7060',
        // Warm light tones for labels / secondary text
        cream: '#c8bfb0',
        'cream-dim': '#8a8070',
      },
      fontFamily: {
        display: ['var(--font-display)', 'monospace'],
        body: ['var(--font-body)', 'monospace'],
      },
      boxShadow: {
        'cypher-glow': '0 0 20px rgba(0, 245, 255, 0.4), 0 0 60px rgba(0, 245, 255, 0.1)',
        'void-glow': '0 0 20px rgba(255, 0, 102, 0.4), 0 0 60px rgba(255, 0, 102, 0.1)',
        'genesis-glow': '0 0 20px rgba(204, 0, 255, 0.4), 0 0 60px rgba(204, 0, 255, 0.1)',
        'card': '0 4px 24px rgba(0,0,0,0.6)',
        'card-hover': '0 8px 40px rgba(0,0,0,0.8)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 3s ease-in-out infinite',
        'scan': 'scan 2s linear infinite',
        'flicker': 'flicker 0.15s infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        scan: {
          '0%': { backgroundPosition: '0% 0%' },
          '100%': { backgroundPosition: '0% 100%' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.8' },
        },
      },
      backgroundImage: {
        'grid-pattern': 'linear-gradient(rgba(0,245,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,255,0.03) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid': '40px 40px',
      },
    },
  },
  plugins: [],
};

export default config;
