create table if not exists fx_rates (
  id int primary key default 1 check (id = 1),
  rates jsonb not null,
  fetched_at timestamptz not null
);

alter table fx_rates enable row level security;
