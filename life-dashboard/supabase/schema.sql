-- Esquema opcional para o Supabase (SQL Editor -> New query -> Run).
-- Cada linha pertence a um usuário (auth.uid()) e o RLS garante que
-- ninguém consiga ler ou alterar dados de outra pessoa.

create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  title       text not null,
  category    text not null,
  priority    text not null check (priority in ('high', 'medium', 'low')),
  completed   boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.transactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  type         text not null check (type in ('income', 'expense')),
  amount       numeric(12, 2) not null check (amount > 0),
  category     text not null,
  date         date not null,
  description  text not null default '',
  created_at   timestamptz not null default now()
);

-- Row Level Security: cada usuário só enxerga e altera as próprias linhas.
alter table public.tasks        enable row level security;
alter table public.transactions enable row level security;

create policy "tasks: dono acessa"        on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "transactions: dono acessa" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
