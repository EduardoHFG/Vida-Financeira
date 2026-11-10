// Aplica o tema salvo ANTES do React carregar (evita a tela piscar no modo escuro).
// Fica num arquivo separado para a Content-Security-Policy não precisar liberar scripts inline.
try {
  var saved = JSON.parse(localStorage.getItem('life-dashboard:theme'))
  var theme =
    (saved && saved.state && (saved.state.theme === 'dark' || saved.state.theme === 'light') && saved.state.theme) ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  document.documentElement.classList.toggle('dark', theme === 'dark')
  var meta = document.querySelector('meta[name=theme-color]')
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#000000' : '#e9e8e4')
} catch (_) {
  document.documentElement.classList.add('dark')
}
