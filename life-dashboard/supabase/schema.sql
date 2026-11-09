-- Rode no Supabase: SQL Editor -> New query -> Run.
-- O RLS garante que cada pessoa só leia e altere os próprios dados.

-- Dados do app: uma linha por pessoa e por área (tarefas, finanças, agenda...).
create table if not exists public.user_state (
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  key         text not null,
  data        jsonb not null,
  updated_at  timestamptz not null default now(),
  primary key (user_id, key)
);

-- Aparelhos que recebem notificações com o site fechado.
create table if not exists public.push_subscriptions (
  endpoint    text primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh      text not null,
  auth        text not null,
  timezone    text not null default 'America/Sao_Paulo',
  created_at  timestamptz not null default now()
);

-- Avisos já enviados (evita notificação repetida). Só o servidor acessa.
create table if not exists public.sent_alerts (
  user_id   uuid not null references auth.users on delete cascade,
  alert_id  text not null,
  sent_at   timestamptz not null default now(),
  primary key (user_id, alert_id)
);

alter table public.user_state         enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.sent_alerts        enable row level security;

drop policy if exists "user_state: dono acessa" on public.user_state;
create policy "user_state: dono acessa" on public.user_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "push: dono acessa" on public.push_subscriptions;
create policy "push: dono acessa" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- sent_alerts fica sem política de propósito: nenhum usuário acessa pelo site.
