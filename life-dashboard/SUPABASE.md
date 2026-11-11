# Ativar login, nuvem e notificações com o site fechado

Até concluir estes passos, o site continua funcionando só no navegador.

## 1. Criar o banco

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. Abra **SQL Editor → New query**, cole o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication → URL Configuration**, coloque o endereço do seu site em **Site URL**
   e adicione o mesmo endereço em **Redirect URLs**.

## 2. Configurar a Vercel

Em **Settings → Environment Variables**, cadastre:

| Nome | Onde pegar |
|---|---|
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon / public |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → service_role (**secreta**) |
| `VITE_VAPID_PUBLIC_KEY` | Gerada com `npx web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | Gerada com o mesmo comando (**secreta**) |
| `VAPID_SUBJECT` | `mailto:` seguido do seu e-mail |
| `CRON_SECRET` | Um texto longo e aleatório (**secreto**) |

Depois, em **Deployments**, escolha **Redeploy** no último deploy.

## 3. Agendar o envio dos avisos

No **SQL Editor** do Supabase, troque os dois valores em maiúsculas e rode:

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'enviar-alertas',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := 'https://SEU-SITE.vercel.app/api/send-alerts',
    headers := '{"Authorization": "Bearer SEU_CRON_SECRET", "Content-Type": "application/json"}'::jsonb
  );
  $$
);
```

Os avisos serão verificados a cada 10 minutos.

## 4. Entrar com Google (opcional)

O botão **Continuar com Google** aparece sozinho na tela de entrar assim que o Google estiver ligado no Supabase.

1. Abra o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto (qualquer nome).
2. Em **APIs e serviços → Tela de permissão OAuth**, escolha **Externo**, preencha o nome do app e seu e-mail e salve.
3. Em **APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth**:
   - Tipo: **Aplicativo da Web**
   - Origens JavaScript autorizadas: o endereço do site (ex.: `https://vida-financeira-plum.vercel.app`)
   - URIs de redirecionamento autorizados: o endereço que o Supabase mostra em
     **Authentication → Sign In / Providers → Google** (termina em `/auth/v1/callback`)
4. Copie o **ID do cliente** e a **Chave secreta do cliente**.
5. No Supabase, em **Authentication → Sign In / Providers → Google**, ligue a opção, cole os dois valores e salve.

## 5. Excluir conta

O botão **Excluir minha conta** (aba Conta) usa a função `api/delete-account.js` da Vercel,
que precisa da variável `SUPABASE_SERVICE_ROLE_KEY` (a mesma do passo 2). Nada a fazer além disso.

## 6. Usar

1. Ao abrir o site, a primeira tela pede para **entrar ou criar conta** (nome, e-mail, senha e foto opcional).
   O Supabase manda um e-mail de confirmação; depois de tocar no link, é só entrar.
   Os dados que já estão neste navegador são enviados para a conta.
2. Em **Alertas**, clique em **Ativar** e permita as notificações. Repita em cada aparelho.

No iPhone, primeiro use **Compartilhar → Adicionar à Tela de Início** e abra o site por esse ícone.
