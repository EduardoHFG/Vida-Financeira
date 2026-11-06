/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // 'class' => o tema escuro é ativado quando <html class="dark">.
  // Assim controlamos o tema com um botão, em vez de depender só do sistema.
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [],
}
