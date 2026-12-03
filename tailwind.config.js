module.exports = {
  content: ["./*.html", "./**/*.html", "./assets/js/**/*.js"],
  theme: {
    extend: {
      screens: { sm: '600px', md: '900px' },
      colors: {
        primary: '#722138',
        'primary-hover': '#5C1A2D',
        secondary: '#2F6A94',
        'secondary-bg': '#E6F1FA',
        accent: '#A4532F',
        cream: '#FBF8F5',
        'surface-alt': '#F5F1EC',
        ink: '#2A1210',
        muted: '#6B5A55',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      opacity: { 85: '0.85' },
      fontSize: {
        'fs-xs': 'clamp(0.8rem, 1.5vw, 0.9rem)',
        'fs-sm': 'clamp(0.875rem, 1.8vw, 1rem)',
        'fs-md': 'clamp(0.95rem, 2vw, 1.1rem)',
        'fs-base': 'clamp(1rem, 2.2vw, 1.2rem)',
        'fs-lg': 'clamp(1.1rem, 2.5vw, 1.3rem)',
        'fs-xl': 'clamp(1.25rem, 3vw, 1.5rem)',
        'fs-2xl': 'clamp(1.4rem, 3.5vw, 2rem)',
        'fs-3xl': 'clamp(1.75rem, 4.5vw, 2.5rem)',
      },
    },
  },
};

