/** すみれ（主役の色）。600 がいちばんよく使う色 */
const violet = {
  50: '#F7F0FF', 100: '#F0E6FF', 200: '#DCC4FF', 300: '#BE94FF', 400: '#9A55FF',
  500: '#7A1AFF', 600: '#6A00FF', 700: '#5200C7', 800: '#3E0096', 900: '#2C006B',
};
/** はっきりした赤（まちがい・削除） */
const red = {
  50: '#FFF1F2', 100: '#FFE8EA', 200: '#FFC2C8', 300: '#FF8C98', 400: '#FF4D5E',
  500: '#E60012', 600: '#D10010', 700: '#B0000D', 800: '#8C000A', 900: '#660008',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['system-ui', '-apple-system', '"Hiragino Sans"', '"Noto Sans JP"', '"Yu Gothic"', 'sans-serif'],
      },
      // 1アプリ1色: 主役は「すみれ」1色。
      // 以前の水色・藍・紫・黄・オレンジの役割は、すべてすみれ色にまとめる（緑は正解、赤はまちがいだけ）
      colors: {
        brand: violet,
        sky: violet,
        indigo: violet,
        purple: violet,
        yellow: violet,
        orange: violet,
        green: {
          50: '#EDFBF2', 100: '#E3F7EA', 200: '#B9EDCB', 300: '#7FDDA0', 400: '#2FC468',
          500: '#00A63E', 600: '#00933A', 700: '#00853A', 800: '#006B2E', 900: '#00521F',
        },
        red: red,
        rose: red,
        ink: '#0F1115',
      },
      keyframes: {
        shake: {
          '0%,100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-10px)' },
          '40%': { transform: 'translateX(10px)' },
          '60%': { transform: 'translateX(-6px)' },
          '80%': { transform: 'translateX(6px)' },
        },
        pop: {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.06)' },
          '100%': { transform: 'scale(1)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        bobble: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        ring: {
          '0%': { transform: 'scale(1)', opacity: '0.6' },
          '100%': { transform: 'scale(1.5)', opacity: '0' },
        },
        flame: {
          '0%,100%': { transform: 'rotate(-4deg) scale(1)' },
          '50%': { transform: 'rotate(4deg) scale(1.12)' },
        },
        confetti: {
          '0%': { transform: 'translateY(-20px) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(100vh) rotate(540deg)', opacity: '0.8' },
        },
      },
      animation: {
        shake: 'shake 0.4s ease-in-out',
        pop: 'pop 0.35s ease-out',
        'slide-up': 'slideUp 0.28s cubic-bezier(.2,.9,.3,1.1)',
        bobble: 'bobble 1.4s ease-in-out infinite',
        ring: 'ring 1.6s ease-out infinite',
        flame: 'flame 1.2s ease-in-out infinite',
        confetti: 'confetti 3s linear infinite',
      },
    },
  },
  plugins: [],
};