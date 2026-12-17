/* Konfigurasi tema Tailwind (harus dimuat SETELAH script CDN Tailwind) */
tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        academic: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          600: '#2563EB',
          800: '#1E40AF',
          900: '#1E3A8A',
        },
        science: {
          50: '#ECFDF5',
          600: '#059669',
          700: '#047857',
        },
        amberAccent: {
          50: '#FFFBEB',
          600: '#D97706',
          700: '#B45309',
        }
      }
    }
  }
};
