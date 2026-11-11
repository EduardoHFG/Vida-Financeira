# 📊 Dashboard de Controle de Vida

Projeto de estudo: tarefas diárias + finanças pessoais, com tema claro/escuro.
Feito com **React + Vite**, **Tailwind CSS**, **Zustand** e **Recharts**.

## Como rodar no seu computador

1. Instale o [Node.js LTS](https://nodejs.org) (versão 20 ou superior).
2. No terminal, dentro desta pasta:

```bash
npm install
npm run dev
```

3. Abra o endereço mostrado (normalmente http://localhost:5173).

## Estrutura

```
src/
├── App.jsx                  # tela de entrar + abas (/agenda, /financas…)
├── constants.js             # categorias, prioridades, menu
├── store/                   # estado global (Zustand + LocalStorage)
│   ├── useTaskStore.js
│   ├── useFinanceStore.js
│   └── useThemeStore.js
├── utils/                   # funções puras (fáceis de testar)
│   ├── dates.js
│   └── finance.js           # saldo e agregação por dia/semana/mês
└── components/
    ├── auth/                # AuthScreen: entrar, criar conta, recuperar senha
    ├── layout/              # AppHeader (abas no computador), TabBar (abas no celular), Hero, Page
    ├── cards/               # CardsWidget: faturas, parcelas e limite do cartão
    ├── planning/            # GoalsWidget (metas) e BudgetWidget (limites por categoria)
    ├── tasks/               # TaskWidget, TaskForm, TaskItem
    └── finance/             # FinanceWidget, FinanceChart, BalanceCards,
                             # TransactionForm, TransactionList
```

## Conceitos para estudar no código

- **Estado global com Zustand** e persistência (`persist`) em `store/`.
- **Estado derivado**: saldo e filtros são calculados, nunca guardados (`useMemo`).
- **Componentes container x apresentacionais**: `*Widget` conecta dados; o resto só recebe props.
- **Tema escuro com Tailwind** via `darkMode: 'class'` + script anti-flash no `index.html`.
- **Agregação de dados para gráficos** em `utils/finance.js`.

## Hospedagem gratuita 24/7

O app é estático, então roda sem seu computador ligado.

1. Suba o projeto no GitHub.
2. **Vercel**: *Add New Project* → importe o repositório → Deploy (já detecta o Vite).
   **Netlify**: *Add new site* → *Import from Git* (o `netlify.toml` já configura o build).

> Por padrão os dados ficam no **LocalStorage** do navegador (por aparelho).
> Para sincronizar entre dispositivos, use o Supabase abaixo.

## (Opcional) Banco na nuvem com Supabase

1. Crie um projeto em [supabase.com](https://supabase.com) e execute `supabase/schema.sql` no SQL Editor.
2. Copie `.env.example` para `.env` e preencha URL e chave anon (e configure as mesmas variáveis na Vercel/Netlify).
3. `npm install @supabase/supabase-js` e crie `src/lib/supabase.js`:

```js
import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
```

4. Nas stores, troque a lógica local por chamadas ao Supabase
   (ex.: `await supabase.from('tasks').insert({...})`). Os componentes não mudam.
5. Ative a autenticação (Supabase Auth) antes de publicar, pois as regras de segurança dependem de `auth.uid()`.
