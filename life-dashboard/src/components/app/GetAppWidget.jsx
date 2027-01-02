import { Bell, Check, CircleCheck, CloudOff, Download, Info, Maximize, MonitorSmartphone, RefreshCw, Share, Smartphone, SquarePlus, X } from 'lucide-react'
import { useState } from 'react'
import SlidingPill from '../ui/SlidingPill'

/** Arquivo em public/. Ao gerar um APK novo (android/README.md), troque o arquivo e estes dados. */
const APK = { href: '/vida-financeira.apk', fileName: 'Vida-Financeira.apk', version: '1.0.1', size: '4 MB' }

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

const BENEFITS = [
  { icon: Maximize, title: 'Tela cheia', text: 'Abre pelo ícone na tela inicial, sem a barra do navegador.' },
  { icon: CloudOff, title: 'Funciona sem internet', text: 'O que você mudar fica guardado no celular e vai para a sua conta quando a conexão voltar.' },
  { icon: Bell, title: 'Avisos no celular', text: 'Receba lembretes de contas, compromissos e check-ins. Ative na aba Alertas.' },
  { icon: RefreshCw, title: 'Mesma conta', text: 'Os dados são os mesmos do site, e as novidades do site chegam sozinhas no app.' },
]

const DEVICES = [
  { name: 'Android', ok: true, status: 'Funciona', text: 'Use o arquivo do app (APK). Precisa do Android 7 ou mais novo e do Chrome instalado.' },
  { name: 'iPhone e iPad', ok: false, status: 'APK não funciona', text: 'A Apple não aceita arquivos APK. Dá para colocar o site na Tela de Início e usar como app.' },
  { name: 'Computador', ok: null, status: 'Use o site', text: 'O APK é só para celular. No computador, continue usando o site no navegador.' },
]

const ANDROID_STEPS = [
  ['Baixe o arquivo', 'Toque no botão abaixo. Se o navegador perguntar, confirme que quer baixar.'],
  ['Abra o arquivo', 'Toque no aviso de download concluído ou procure por Vida-Financeira.apk na pasta Downloads.'],
  ['Permita a instalação', 'O Android pede essa permissão para apps de fora da Play Store. Ative para o navegador e volte.'],
  ['Toque em Instalar', 'Se o Play Protect disser que não conhece o app, é porque ele não está na Play Store.'],
  ['Entre com internet', 'Na primeira vez, abra com internet e entre na sua conta. Depois ele também abre sem conexão.'],
]

const IOS_STEPS = [
  ['Abra este site no Safari', 'Use o Safari, mesmo que você prefira outro navegador.'],
  [
    'Toque em Compartilhar',
    <>
      É o botão <Share size={16} className="inline align-[-2px]" aria-hidden="true" /> na barra do Safari.
    </>,
  ],
  [
    'Escolha Adicionar à Tela de Início',
    <>
      Procure por <SquarePlus size={16} className="inline align-[-2px]" aria-hidden="true" /> na lista e confirme em Adicionar.
    </>,
  ],
  ['Entre com internet', 'Abra pelo ícone novo e entre na sua conta. Os avisos precisam do iOS 16.4 ou mais novo.'],
]

/** Passos numerados da instalação. */
function Steps({ items }) {
  return (
    <ol className="space-y-4">
      {items.map(([title, text], i) => (
        <li key={title} className="flex gap-3">
          <span className="icon-badge tabular h-8 w-8 text-sm font-semibold" aria-hidden="true">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1 pt-1">
            <h3 className="text-base font-semibold">{title}</h3>
            <p className="text-base text-ink/75">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

/** Aba do app: primeiro o que é e onde funciona; só depois como instalar e o botão de baixar. */
export default function GetAppWidget() {
  const [system, setSystem] = useState(() => (isIOS() ? 'ios' : 'android'))
  const [installed] = useState(isInstalled)

  return (
    <div className="grid grid-cols-1 items-start gap-5 sm:gap-6 xl:grid-cols-2">
      {installed && (
        <p className="tile flex items-start gap-2 rounded-3xl p-4 text-base xl:col-span-2">
          <CircleCheck size={20} className="mt-0.5 shrink-0 text-gain" aria-hidden="true" />
          Você já está usando o app neste aparelho. Não precisa instalar de novo.
        </p>
      )}

      <section className="card space-y-5" aria-labelledby="app-about-title">
        <h2 id="app-about-title" className="card-title">
          <span className="icon-badge">
            <Smartphone size={20} aria-hidden="true" />
          </span>
          O que é o app
        </h2>
        <p className="text-base text-ink/75">É o Vida Financeira instalado no celular. É grátis e você entra com a mesma conta do site.</p>
        <ul className="space-y-4">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3">
              <Icon size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold">{title}</h3>
                <p className="text-base text-ink/75">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-5" aria-labelledby="app-devices-title">
        <h2 id="app-devices-title" className="card-title">
          <span className="icon-badge">
            <MonitorSmartphone size={20} aria-hidden="true" />
          </span>
          Onde funciona
        </h2>
        <ul className="space-y-3">
          {DEVICES.map(({ name, ok, status, text }) => (
            <li key={name} className="stat">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold">{name}</h3>
                <span className={`badge bg-ink/10 ${ok ? 'text-gain' : 'text-ink/75'}`}>
                  {ok === true && <Check size={14} aria-hidden="true" />}
                  {ok === false && <X size={14} aria-hidden="true" />}
                  {status}
                </span>
              </div>
              <p className="mt-1 text-base text-ink/75">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-5 xl:col-span-2" aria-labelledby="app-install-title">
        <h2 id="app-install-title" className="card-title">
          <span className="icon-badge">
            <Download size={20} aria-hidden="true" />
          </span>
          Como instalar
        </h2>
        <div className="segmented grid w-full grid-cols-2 sm:max-w-sm" role="group" aria-label="Qual é o seu celular">
          <SlidingPill />
          <button type="button" aria-pressed={system === 'android'} onClick={() => setSystem('android')}>
            Android
          </button>
          <button type="button" aria-pressed={system === 'ios'} onClick={() => setSystem('ios')}>
            iPhone
          </button>
        </div>

        {system === 'android' ? (
          <>
            <Steps items={ANDROID_STEPS} />
            <p className="flex items-start gap-2 rounded-2xl bg-ink/[.06] p-3 text-sm text-ink/75">
              <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              O app usa o Chrome por dentro. Não limpe os dados do Chrome enquanto houver mudanças feitas sem internet, porque elas se perdem.
            </p>
            <div className="space-y-2">
              <a className="btn-primary w-full sm:w-auto" href={APK.href} download={APK.fileName}>
                <Download size={18} aria-hidden="true" />
                Baixar para Android
              </a>
              <p className="text-sm text-muted">
                Versão {APK.version} · {APK.size} · Android 7 ou mais novo
              </p>
            </div>
          </>
        ) : (
          <>
            <Steps items={IOS_STEPS} />
            <p className="flex items-start gap-2 rounded-2xl bg-ink/[.06] p-3 text-sm text-ink/75">
              <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              No iPhone não há arquivo para baixar: o ícone na Tela de Início abre o próprio site em tela cheia.
            </p>
          </>
        )}
      </section>
    </div>
  )
}
