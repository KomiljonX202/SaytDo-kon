-- SaytDo'kon — baza sxemasi
-- Supabase'da: SQL Editor -> New query -> shu faylni nusxalab Run bosing.

create table if not exists categories (
  slug        text primary key,
  name        text not null,
  sort_order  int  not null default 0
);

create table if not exists orders (
  code        text primary key,
  slug        text,
  template    text not null,
  category    text,
  price       bigint,
  status      text not null default 'new'
                check (status in ('new', 'paid', 'lost')),
  created_at  timestamptz not null default now()
);

-- Dasturchi hisoblari. Parol hech qachon ochiq saqlanmaydi —
-- lib/auth.js uni scrypt bilan xeshlaydi.
create table if not exists developers (
  phone          text primary key,          -- 998901234567 ko'rinishida
  name           text not null,
  dev_key        text not null default '',  -- bo'sh bo'lsa, admin hali biriktirmagan
  password_hash  text not null,
  created_at     timestamptz not null default now(),
  last_login     timestamptz
);

create index if not exists developers_key_idx on developers (dev_key);

-- Dasturchilar yuborgan shablonlar. Kodda yozilganlari lib/data.js da
-- qoladi; bu jadval faqat saytdan yuborilganlari uchun.
-- status: 'wait' tekshiruvda, 'ok' katalogda, 'bad' rad etilgan.
create table if not exists submissions (
  slug            text primary key,
  title           text not null,
  note            text default '',
  category        text not null,
  price           bigint not null,
  url             text not null,
  dev_key         text not null default '',
  developer_name  text default '',
  features        jsonb default '[]'::jsonb,
  shots           jsonb,
  status          text not null default 'wait'
                    check (status in ('wait', 'ok', 'bad')),
  created_at      timestamptz not null default now()
);

create index if not exists submissions_status_idx on submissions (status);
create index if not exists submissions_dev_idx on submissions (dev_key);

-- Ko'rish va sotuv hisobi. Har bir shablon uchun bitta qator.
-- Hamma raqam noldan boshlanadi va o'zi o'sadi.
create table if not exists stats (
  slug    text primary key,
  views   int not null default 0,
  sales   int not null default 0
);

-- Ko'rishni bittaga oshirish (sayt /api/view orqali chaqiradi)
create or replace function bump_view(p_slug text)
returns void
language sql
as $$
  insert into stats (slug, views) values (p_slug, 1)
  on conflict (slug) do update set views = stats.views + 1;
$$;

-- Sotuvni oshirish yoki kamaytirish. p_step: 1 yoki -1
create or replace function bump_sale(p_slug text, p_step int default 1)
returns void
language sql
as $$
  insert into stats (slug, sales) values (p_slug, greatest(0, p_step))
  on conflict (slug) do update set sales = greatest(0, stats.sales + p_step);
$$;


create index if not exists orders_created_idx on orders (created_at desc);

-- Ruxsatlar -------------------------------------------------------------

alter table categories enable row level security;
alter table orders     enable row level security;
alter table stats      enable row level security;
alter table developers enable row level security;
alter table submissions enable row level security;

-- Kategoriyalarni hamma ko'radi
create policy "categories read" on categories
  for select using (true);

-- Faqat tasdiqlangan shablonlar ochiq

-- Dasturchi o'z shablonlarini boshqaradi

-- Har kim o'z profilini ko'radi va tahrirlaydi

-- Buyurtmalarni faqat server yozadi (service role kaliti bilan).
-- Shuning uchun bu yerda ochiq siyosat yo'q.

-- Boshlang'ich kategoriyalar --------------------------------------------

insert into categories (slug, name, sort_order) values
  ('ilova',        'Veb ilova',                  1),
  ('dokon',        'Internet do''kon',           2),
  ('avtosalon',    'Avtosalon',                  3),
  ('oquv-markazi', 'Ta''lim platformasi',        4),
  ('agentlik',     'Agentlik va studiya',        5),
  ('qurilish',     'Qurilish va nazorat',        6),
  ('xizmat',       'Onlayn xizmat',              7),
  ('portfolio',    'Portfolio',                  8),
  ('dam-olish',    'Dam olish va ko''ngilochar', 9)
on conflict (slug) do nothing;

-- Hisob raqamlarini hamma o'qiy oladi, yozishni faqat server qiladi
-- (service_role kaliti RLS dan o'tib ketadi, alohida ruxsat kerak emas)
create policy "stats read" on stats
  for select using (true);

-- Hisoblarni faqat server o'qiy oladi (service_role kaliti RLS dan o'tadi).
-- Hech qanday "select" ruxsati berilmagan, ya'ni anon kalit bilan
-- parol xeshlarini ko'rib bo'lmaydi.

-- Tasdiqlangan shablonlarni hamma o'qiy oladi; yozishni faqat server qiladi
create policy "approved submissions read" on submissions
  for select using (status = 'ok');
