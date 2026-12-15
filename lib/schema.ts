export const SCHEMA_VERSION = 4;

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
  `drop table if exists group_allocations`,
  `drop table if exists group_orders`,
  `drop table if exists collective_members`,
  `drop table if exists collectives`,
  `alter table materials add column if not exists kind text not null default 'bahan'`,
  `alter table transactions add column if not exists category text not null default 'Lainnya'`,
  `create table if not exists members (
    id text primary key,
    shop_id text not null references shops(id) on delete cascade,
    name text not null,
    username text not null unique,
    password_hash text not null,
    title text not null default '',
    phone text not null default '',
    perms jsonb not null default '[]'::jsonb,
    active boolean not null default true,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists members_shop on members(shop_id)`,
  `create table if not exists shop_options (
    shop_id text not null references shops(id) on delete cascade,
    kind text not null,
    name text not null,
    created_at timestamptz not null default now(),
    primary key (shop_id, kind, name)
  )`,
  `create table if not exists tasks (
    id text primary key,
    shop_id text not null references shops(id) on delete cascade,
    order_id text not null references orders(id) on delete cascade,
    assignee_id text not null,
    quantity integer not null default 1,
    due_date date,
    note text not null default '',
    status text not null default 'todo',
    started_at timestamptz,
    done_at timestamptz,
    created_by text not null default '',
    created_at timestamptz not null default now()
  )`,
  `create index if not exists tasks_shop on tasks(shop_id)`,
  `create index if not exists tasks_assignee on tasks(assignee_id)`,
  // resep bahan per produk (jumlah bahan untuk SATU buah produk)
  `create table if not exists product_materials (
    product_id text not null references products(id) on delete cascade,
    material_id text not null references materials(id) on delete cascade,
    qty real not null default 1,
    primary key (product_id, material_id)
  )`,
  `alter table orders add column if not exists product_id text`,
  // true bila bahan pesanan ini sudah dipotong dari persediaan (pesanan selesai)
  `alter table orders add column if not exists stock_used boolean not null default false`,
  `alter table orders add column if not exists stock_log jsonb`,
];

/** Tambahan skema yang selalu dijalankan saat start (aman diulang), tanpa menaikkan versi. */
export const EXTRA_STATEMENTS = [
  `alter table orders add column if not exists stock_log jsonb`,
  // beberapa barang dari satu formulir web dikelompokkan
  `alter table orders add column if not exists group_id text`,
  // jam tenggat tugas (HH:MM) dan foto bukti selesai
  `alter table tasks add column if not exists due_time text`,
  `alter table tasks add column if not exists proof_image_id text`,
  `alter table tasks add column if not exists assigned_by text`,
  `create table if not exists notifications (
    id text primary key,
    shop_id text not null references shops(id) on delete cascade,
    recipient text not null,
    kind text not null default 'info',
    title text not null,
    body text not null default '',
    link text not null default '',
    read boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `alter table notifications add column if not exists title_en text not null default ''`,
  `alter table notifications add column if not exists body_en text not null default ''`,
  `create index if not exists notifications_rcpt on notifications(shop_id, recipient, created_at desc)`,
];
