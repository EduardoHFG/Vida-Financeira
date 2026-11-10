/** @type {import('tailwindcss').Config} */
// As cores vêm dos tokens em src/index.css (veja GUIA-DE-ESTILO.md).
// O formato "rgb(var(--x) / <alpha-value>)" permite classes como text-ink/75.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // 'class' => o tema escuro é ativado quando <html class="dark">.
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        ink: token('ink'),
        accent: token('accent'),
        highlight: token('highlight'),
        'on-accent': token('on-accent'),
        muted: 'var(--muted)',
        // Gráficos e marcadores
        data: { in: token('data-in'), out: token('data-out'), inv: token('data-inv') },
        // Texto colorido (mais escuro no tema claro para manter o contraste)
        gain: token('gain'),
        loss: token('loss'),
        info: token('info'),
        warn: token('warn'),
      },
      fontFamily: {
        sans: ['"Figtree Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      transitionTimingFunction: {
        soft: 'cubic-bezier(.2,.7,.2,1)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .5s cubic-bezier(.2,.7,.2,1) both',
      },
    },
  },
  plugins: [],
}
