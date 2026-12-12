export const SCHEMA_VERSION = 1;

export const SCHEMA_STATEMENTS = [
  `create table if not exists users (
    id text primary key,
    email text not null unique,
    name text not null,
    password_hash text not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists shops (
    id text primary key,
    user_id text not null unique references users(id) on delete cascade,
    name text not null,
    slug text not null unique,
    tagline text not null default '',
    city text not null default '',
    whatsapp text not null default '',
    instagram text not null default '',
    hours_per_day real not null default 4,
    days_per_week integer not null default 5,
    hourly_wage integer not null default 10000,
    published boolean not null default false,
    theme text not null default 'hangat',
    site jsonb not null default '[]'::jsonb,
    easy_mode boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists images (
    id text primary key,
    shop_id text not null references shops(id) on delete cascade,
    mime text not null,
    data text not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists products (
    id text primary key,
    shop_id text not null references shops(id) on delete cascade,
    name text not null,
    category text not null default 'lainnya',
    description text not null default '',
    colors text not null default '',
    tags text not null default '',
    price integer not null default 0,
    hpp integer not null default 0,
    hours real not null default 1,
    stock integer not null default 0,
    made_to_order boolean not null default true,
    visible boolean not null default true,
    image_id text,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists products_shop on products(shop_id)`,
  `create table if not exists orders (
    id text primary key,
    shop_id text not null references shops(id) on delete cascade,
    customer_name text not null,
    customer_contact text not null default '',
    title text not null,
    details text not null default '',
    quantity integer not null default 1,
    price_total integer not null default 0,
    est_hours real not null default 1,
    due_date date,
    status text not null default 'baru',
    source text not null default 'manual',
    paid boolean not null default false,
    allocation_id text,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists orders_shop on orders(shop_id)`,
  `create table if not exists materials (
    id text primary key,
    shop_id text not null references shops(id) on delete cascade,
    name text not null,
    color text not null default '',
    unit text not null default 'gulung',
    qty real not null default 0,
    min_qty real not null default 1,
    price_per_unit integer not null default 0,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists transactions (
    id text primary key,
    shop_id text not null references shops(id) on delete cascade,
    kind text not null,
    amount integer not null,
    note text not null default '',
    tx_date date not null default current_date,
    order_id text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists collectives (
    id text primary key,
    name text not null,
    code text not null unique,
    owner_shop_id text not null references shops(id) on delete cascade,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists collective_members (
    collective_id text not null references collectives(id) on delete cascade,
    shop_id text not null references shops(id) on delete cascade,
    joined_at timestamptz not null default now(),
    primary key (collective_id, shop_id)
  )`,
  `create table if not exists group_orders (
    id text primary key,
    collective_id text not null references collectives(id) on delete cascade,
    coordinator_shop_id text not null references shops(id) on delete cascade,
    title text not null,
    client_name text not null default '',
    quantity integer not null,
    unit_price integer not null default 0,
    hours_per_unit real not null default 1,
    due_date date not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists group_allocations (
    id text primary key,
    group_order_id text not null references group_orders(id) on delete cascade,
    shop_id text not null references shops(id) on delete cascade,
    quantity integer not null,
    status text not null default 'dikerjakan'
  )`,
  `create table if not exists ai_usage (
    shop_id text not null,
    day date not null,
    count integer not null default 0,
    primary key (shop_id, day)
  )`,
  `create table if not exists ai_cache (
    key text primary key,
    value jsonb not null,
    created_at timestamptz not null default now()
  )`,
];
