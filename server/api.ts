import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { DB } from './db';
import type { Storage } from './storage';
import { isSupportedImage } from './storage';
import { RESOURCES, SETTINGS_GROUPS, SETTINGS_DEFAULTS } from './resources';
import {
  checkLoginRate,
  clearLoginRate,
  clearSession,
  currentUser,
  establishSession,
  hashPassword,
  verifyPassword,
} from './auth';
import type {
  AdminUser,
  FieldDef,
  Product,
  ResourceDef,
  Role,
  SettingsMap,
} from '../shared/types';

export interface AppDeps {
  db: DB;
  storage: Storage;
  secret?: string;
  isDev?: boolean;
}

/* ------------------------------------------------------------------ utils */

const encoder = new TextEncoder();

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback;
  if (typeof raw !== 'string') return (raw as T) ?? fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapProduct(row: Record<string, unknown>): Product {
  return {
    ...(row as unknown as Product),
    specs: parseJson<{ label: string; value: string }[]>(row.specs, []),
    features: parseJson<string[]>(row.features, []),
    gallery: parseJson<string[]>(row.gallery, []),
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function clientIp(c: Context): string {
  return (
    c.req.header('cf-connecting-ip') ||
    c.req.header('x-forwarded-for')?.split(',')[0].trim() ||
    c.req.header('x-real-ip') ||
    'local'
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/* ------------------------------------------------------- field validation */

interface Normalised {
  values: Record<string, unknown>;
  errors: string[];
}

function normaliseField(field: FieldDef, raw: unknown): unknown {
  switch (field.type) {
    case 'number': {
      const n = Number(raw);
      return Number.isFinite(n) ? Math.trunc(n) : 0;
    }
    case 'boolean':
      return raw === true || raw === 1 || raw === '1' || raw === 'true' ? 1 : 0;
    case 'select': {
      if (field.optionsFrom === 'categories' || field.optionsFrom === 'brands') {
        const n = Number(raw);
        return Number.isFinite(n) && n > 0 ? n : null;
      }
      const allowed = field.options?.map((o) => o.value) ?? [];
      const value = typeof raw === 'string' ? raw : '';
      return allowed.includes(value) ? value : (field.default as string) ?? '';
    }
    case 'kv': {
      const rows = Array.isArray(raw)
        ? raw
        : typeof raw === 'string'
          ? raw
              .split('\n')
              .map((line) => line.split('|'))
              .map(([label, value]) => ({ label: (label ?? '').trim(), value: (value ?? '').trim() }))
          : [];
      const cleaned = (rows as { label?: unknown; value?: unknown }[])
        .map((row) => ({ label: String(row.label ?? '').trim(), value: String(row.value ?? '').trim() }))
        .filter((row) => row.label.length > 0);
      return JSON.stringify(cleaned);
    }
    case 'lines': {
      const rows = Array.isArray(raw)
        ? raw.map((row) => String(row).trim())
        : typeof raw === 'string'
          ? raw.split('\n').map((row) => row.trim())
          : [];
      return JSON.stringify(rows.filter(Boolean));
    }
    default: {
      const value = typeof raw === 'string' ? raw.trim() : raw == null ? '' : String(raw);
      if (field.type === 'slug') return slugify(value);
      if (field.type === 'email') return value.toLowerCase();
      return value;
    }
  }
}

function validatePayload(resource: ResourceDef, body: Record<string, unknown>, isCreate: boolean): Normalised {
  const values: Record<string, unknown> = {};
  const errors: string[] = [];

  for (const field of resource.fields) {
    if (field.name === 'password') continue;
    if (field.readOnly && !isCreate) continue;

    const provided = Object.prototype.hasOwnProperty.call(body, field.name);
    if (!provided && !isCreate) continue;
    if (!provided && isCreate && field.default !== undefined) {
      values[field.name] = normaliseField(field, field.default);
      continue;
    }
    if (!provided && isCreate) {
      if (field.required) errors.push(`${field.label} is required.`);
      else values[field.name] = normaliseField(field, field.type === 'boolean' ? 0 : '');
      continue;
    }

    const value = normaliseField(field, body[field.name]);
    if (field.required && (value === '' || value === null)) {
      errors.push(`${field.label} is required.`);
      continue;
    }
    if (field.type === 'email' && typeof value === 'string' && value && !EMAIL_RE.test(value)) {
      errors.push(`${field.label} must be a valid email address.`);
      continue;
    }
    values[field.name] = value;
  }

  return { values, errors };
}

/* ------------------------------------------------------------ app factory */

export async function createApp(deps: AppDeps): Promise<Hono> {
  const { db, storage } = deps;
  const app = new Hono();

  const settingsRows = await db.all<{ key: string; value: string }>('SELECT key, value FROM settings');
  const settings = new Map(settingsRows.map((row) => [row.key, row.value]));

  let secret = deps.secret || process.env.SESSION_SECRET || '';
  if (!secret) {
    const stored = settings.get('security.session_secret');
    if (stored) {
      secret = stored;
    } else {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      secret = Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      await db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
        'security.session_secret',
        secret,
      ]);
      settings.set('security.session_secret', secret);
    }
  }

  const getSettings = (): SettingsMap => {
    const out: SettingsMap = { ...SETTINGS_DEFAULTS };
    for (const [key, value] of settings) out[key] = value;
    return out;
  };

  /* ---------------------------------------------------------------- guards */

  const requireUser = async (c: Context, minRole: Role = 'editor'): Promise<AdminUser> => {
    const user = await currentUser(c, { db, secret });
    if (!user) throw new HTTPException(401, { message: 'Authentication required.' });
    const rank: Record<Role, number> = { editor: 1, admin: 2 };
    if (rank[user.role] < rank[minRole]) {
      throw new HTTPException(403, { message: 'Your role does not allow this action.' });
    }
    return user;
  };

  const resourceFor = (key: string, role: Role): ResourceDef => {
    const resource = RESOURCES.find((r) => r.key === key);
    if (!resource) throw new HTTPException(404, { message: 'Unknown resource.' });
    const rank: Record<Role, number> = { editor: 1, admin: 2 };
    if (rank[resource.role] > rank[role]) {
      throw new HTTPException(403, { message: 'Your role does not allow this resource.' });
    }
    return resource;
  };

  app.onError((error, c) => {
    if (error instanceof HTTPException) {
      return c.json({ error: error.message }, error.status);
    }
    console.error('[vapeland] unhandled error', error);
    return c.json({ error: 'Something went wrong. Please try again.' }, 500);
  });

  /* ------------------------------------------------------------ health/api */

  app.get('/api/health', (c) => c.json({ status: 'ok', service: 'vapeland', time: new Date().toISOString() }));

  app.get('/api/bootstrap', async (c) => {
    const [banners, sections, categories, brands, featured, faqs, stores] = await Promise.all([
      db.all('SELECT * FROM banners WHERE active = 1 ORDER BY sort_order ASC, id ASC'),
      db.all('SELECT * FROM sections WHERE active = 1 ORDER BY sort_order ASC, id ASC'),
      db.all(
        `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'published') AS product_count
         FROM categories c ORDER BY c.sort_order ASC, c.name ASC`,
      ),
      db.all(
        `SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id AND p.status = 'published') AS product_count
         FROM brands b ORDER BY b.sort_order ASC, b.name ASC`,
      ),
      db.all(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.slug AS brand_slug
         FROM products p LEFT JOIN categories c ON c.id = p.category_id LEFT JOIN brands b ON b.id = p.brand_id
         WHERE p.status = 'published' AND p.featured = 1 ORDER BY p.sort_order ASC LIMIT 6`,
      ),
      db.all('SELECT * FROM faqs WHERE active = 1 ORDER BY sort_order ASC, id ASC'),
      db.all('SELECT * FROM stores WHERE active = 1 ORDER BY sort_order ASC, id ASC'),
    ]);

    return c.json({
      settings: getSettings(),
      banners,
      sections,
      categories,
      brands,
      featured: (featured as Record<string, unknown>[]).map(mapProduct),
      faqs,
      stores,
    });
  });

  app.get('/api/products', async (c) => {
    const q = (c.req.query('q') ?? '').trim();
    const category = (c.req.query('category') ?? '').trim();
    const brand = (c.req.query('brand') ?? '').trim();
    const sort = (c.req.query('sort') ?? 'featured').trim();

    const where: string[] = ["p.status = 'published'"];
    const params: unknown[] = [];
    if (q) {
      where.push('(p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ? OR p.flavor_notes LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (category) {
      where.push('c.slug = ?');
      params.push(category);
    }
    if (brand) {
      where.push('b.slug = ?');
      params.push(brand);
    }

    const order =
      sort === 'name'
        ? 'p.name ASC'
        : sort === 'newest'
          ? 'p.id DESC'
          : sort === 'category'
            ? 'c.sort_order ASC, p.sort_order ASC'
            : 'p.featured DESC, p.sort_order ASC';

    const rows = await db.all(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.slug AS brand_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE ${where.join(' AND ')} ORDER BY ${order}`,
      params,
    );

    return c.json({ products: (rows as Record<string, unknown>[]).map(mapProduct), total: rows.length });
  });

  app.get('/api/products/:slug', async (c) => {
    const row = await db.first<Record<string, unknown>>(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.slug AS brand_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE p.slug = ? AND p.status = 'published'`,
      [c.req.param('slug')],
    );
    if (!row) throw new HTTPException(404, { message: 'Product not found.' });

    const product = mapProduct(row);
    const related = await db.all(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.slug AS brand_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE p.status = 'published' AND p.id != ? AND (p.category_id = ? OR p.brand_id = ?)
       ORDER BY p.sort_order ASC LIMIT 3`,
      [product.id, product.category_id, product.brand_id],
    );

    return c.json({ product, related: (related as Record<string, unknown>[]).map(mapProduct) });
  });

  app.get('/api/categories', async (c) => {
    const rows = await db.all(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'published') AS product_count
       FROM categories c ORDER BY c.sort_order ASC, c.name ASC`,
    );
    return c.json({ categories: rows });
  });

  app.get('/api/brands', async (c) => {
    const rows = await db.all(
      `SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id AND p.status = 'published') AS product_count
       FROM brands b ORDER BY b.sort_order ASC, b.name ASC`,
    );
    return c.json({ brands: rows });
  });

  app.get('/api/brands/:slug', async (c) => {
    const brand = await db.first('SELECT * FROM brands WHERE slug = ?', [c.req.param('slug')]);
    if (!brand) throw new HTTPException(404, { message: 'Brand not found.' });
    const products = await db.all(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.slug AS brand_slug
       FROM products p LEFT JOIN categories c ON c.id = p.category_id LEFT JOIN brands b ON b.id = p.brand_id
       WHERE p.status = 'published' AND p.brand_id = ? ORDER BY p.sort_order ASC`,
      [(brand as { id: number }).id],
    );
    return c.json({ brand, products: (products as Record<string, unknown>[]).map(mapProduct) });
  });

  app.get('/api/stores', async (c) => {
    const rows = await db.all('SELECT * FROM stores WHERE active = 1 ORDER BY sort_order ASC, id ASC');
    return c.json({ stores: rows });
  });

  app.get('/api/faqs', async (c) => {
    const rows = await db.all('SELECT * FROM faqs WHERE active = 1 ORDER BY sort_order ASC, id ASC');
    return c.json({ faqs: rows });
  });

  app.get('/api/pages/:slug', async (c) => {
    const page = await db.first('SELECT * FROM pages WHERE slug = ?', [c.req.param('slug')]);
    if (!page) throw new HTTPException(404, { message: 'Page not found.' });
    return c.json({ page });
  });

  app.get('/api/settings', (c) => c.json({ settings: getSettings() }));

  /* --------------------------------------------------------------- contact */

  const contactAttempts = new Map<string, { count: number; resetAt: number }>();

  app.post('/api/contact', async (c) => {
    const ip = clientIp(c);
    const now = Date.now();
    const bucket = contactAttempts.get(ip);
    if (bucket && bucket.resetAt > now && bucket.count >= 6) {
      throw new HTTPException(429, { message: 'Too many messages. Please try again later.' });
    }
    contactAttempts.set(ip, {
      count: bucket && bucket.resetAt > now ? bucket.count + 1 : 1,
      resetAt: bucket && bucket.resetAt > now ? bucket.resetAt : now + 60 * 60 * 1000,
    });

    let body: Record<string, unknown>;
    try {
      body = (await c.req.json()) as Record<string, unknown>;
    } catch {
      throw new HTTPException(400, { message: 'Invalid request body.' });
    }

    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const subject = String(body.subject ?? '').trim() || 'General enquiry';
    const message = String(body.message ?? '').trim();
    const errors: string[] = [];
    if (name.length < 2 || name.length > 120) errors.push('Please enter your name.');
    if (!EMAIL_RE.test(email)) errors.push('Please enter a valid email address.');
    if (message.length < 10 || message.length > 4000) errors.push('Please enter a message of 10–4000 characters.');
    if (subject.length > 160) errors.push('Subject is too long.');
    if (errors.length) return c.json({ error: errors[0], errors }, 400);

    const result = await db.run(
      'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
      [name, email, subject, message],
    );
    return c.json({ ok: true, id: result.lastRowId }, 201);
  });

  /* ------------------------------------------------------------ media feed */

  app.get('/media/*', async (c) => {
    const key = c.req.path.replace(/^\/media\//, '');
    if (!key || key.includes('..')) return c.text('Not found', 404);
    const object = await storage.get(key);
    if (!object) return c.text('Not found', 404);
    return new Response(object.body as unknown as BodyInit, {
      headers: {
        'content-type': object.contentType,
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
      },
    });
  });

  /* ------------------------------------------------------- seo endpoints */

  app.get('/robots.txt', (c) => {
    const origin = new URL(c.req.url).origin;
    return c.text(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\n\nSitemap: ${origin}/sitemap.xml\n`,
      200,
      { 'content-type': 'text/plain; charset=utf-8' },
    );
  });

  app.get('/sitemap.xml', async (c) => {
    const origin = new URL(c.req.url).origin;
    const [products, brands] = await Promise.all([
      db.all<{ slug: string; updated_at: string }>(
        "SELECT slug, updated_at FROM products WHERE status = 'published' ORDER BY id ASC",
      ),
      db.all<{ slug: string }>('SELECT slug FROM brands ORDER BY id ASC'),
    ]);

    const staticRoutes = [
      ['/', '1.0'],
      ['/about', '0.7'],
      ['/products', '0.9'],
      ['/brands', '0.7'],
      ['/stores', '0.8'],
      ['/contact', '0.6'],
      ['/faqs', '0.6'],
      ['/privacy', '0.4'],
      ['/terms', '0.4'],
    ] as const;

    const urls = [
      ...staticRoutes.map(
        ([path, priority]) =>
          `  <url><loc>${origin}${path}</loc><changefreq>weekly</changefreq><priority>${priority}</priority></url>`,
      ),
      ...products.map(
        (product) =>
          `  <url><loc>${origin}/products/${product.slug}</loc><lastmod>${(product.updated_at ?? '').slice(0, 10)}</lastmod><priority>0.7</priority></url>`,
      ),
      ...brands.map(
        (brand) => `  <url><loc>${origin}/brands#${brand.slug}</loc><priority>0.5</priority></url>`,
      ),
    ];

    return c.text(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      200,
      { 'content-type': 'application/xml; charset=utf-8' },
    );
  });

  /* ---------------------------------------------------------- admin: auth */

  app.post('/api/admin/login', async (c) => {
    const ip = clientIp(c);
    const limit = checkLoginRate(ip);
    if (!limit.allowed) {
      c.header('retry-after', String(limit.retryAfter));
      throw new HTTPException(429, { message: 'Too many attempts. Please try again later.' });
    }

    let body: Record<string, unknown>;
    try {
      body = (await c.req.json()) as Record<string, unknown>;
    } catch {
      throw new HTTPException(400, { message: 'Invalid request body.' });
    }

    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (!EMAIL_RE.test(email) || password.length < 8) {
      throw new HTTPException(400, { message: 'Enter a valid email and password.' });
    }

    const user = await db.first<AdminUser & { password_hash: string; active: number }>(
      'SELECT id, email, name, role, active, created_at, last_login_at, password_hash FROM users WHERE email = ?',
      [email],
    );

    const valid = user ? await verifyPassword(password, user.password_hash) : false;
    if (!user || !valid || !user.active) {
      throw new HTTPException(401, { message: 'Email or password is incorrect.' });
    }

    clearLoginRate(ip);
    await establishSession(c as unknown as Context, user, secret);
    await db.run("UPDATE users SET last_login_at = datetime('now') WHERE id = ?", [user.id]);

    return c.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  });

  app.post('/api/admin/logout', (c) => {
    clearSession(c as unknown as Context);
    return c.json({ ok: true });
  });

  app.get('/api/admin/session', async (c) => {
    const user = await currentUser(c, { db, secret });
    return c.json({ user });
  });

  app.get('/api/admin/schema', async (c) => {
    const user = await requireUser(c);
    const [categories, brands] = await Promise.all([
      db.all<{ id: number; name: string }>('SELECT id, name FROM categories ORDER BY sort_order ASC'),
      db.all<{ id: number; name: string }>('SELECT id, name FROM brands ORDER BY sort_order ASC'),
    ]);
    const pages = await db.all<{ slug: string; title: string }>('SELECT slug, title FROM pages ORDER BY id ASC');

    return c.json({
      resources: RESOURCES.filter((resource) => resource.role !== 'admin' || user.role === 'admin'),
      options: {
        categories: categories.map((row) => ({ value: String(row.id), label: row.name })),
        brands: brands.map((row) => ({ value: String(row.id), label: row.name })),
        roles: [
          { value: 'admin', label: 'Administrator — full access' },
          { value: 'editor', label: 'Editor — content access' },
        ],
        status: [
          { value: 'published', label: 'Published' },
          { value: 'draft', label: 'Draft' },
        ],
      },
      settingsGroups: SETTINGS_GROUPS,
      pages,
    });
  });

  app.get('/api/admin/stats', async (c) => {
    await requireUser(c);
    const count = async (sql: string) => (await db.first<{ c: number }>(sql))?.c ?? 0;

    const [
      products,
      publishedProducts,
      categories,
      brands,
      faqs,
      stores,
      messages,
      newMessages,
      users,
      media,
    ] = await Promise.all([
      count('SELECT COUNT(*) as c FROM products'),
      count("SELECT COUNT(*) as c FROM products WHERE status = 'published'"),
      count('SELECT COUNT(*) as c FROM categories'),
      count('SELECT COUNT(*) as c FROM brands'),
      count('SELECT COUNT(*) as c FROM faqs'),
      count('SELECT COUNT(*) as c FROM stores'),
      count('SELECT COUNT(*) as c FROM contact_messages'),
      count("SELECT COUNT(*) as c FROM contact_messages WHERE status = 'new'"),
      count('SELECT COUNT(*) as c FROM users'),
      count('SELECT COUNT(*) as c FROM media'),
    ]);

    const recentProducts = await db.all(
      'SELECT id, name, status, updated_at FROM products ORDER BY updated_at DESC, id DESC LIMIT 5',
    );
    const recentMessages = await db.all(
      'SELECT id, name, subject, created_at, status FROM contact_messages ORDER BY id DESC LIMIT 5',
    );

    return c.json({
      products,
      publishedProducts,
      drafts: products - publishedProducts,
      categories,
      brands,
      faqs,
      stores,
      messages,
      newMessages,
      users,
      media,
      recentProducts,
      recentMessages,
    });
  });

  /* ------------------------------------------------------ admin: settings */

  app.get('/api/admin/settings', async (c) => {
    await requireUser(c);
    return c.json({ settings: getSettings(), groups: SETTINGS_GROUPS });
  });

  app.put('/api/admin/settings', async (c) => {
    await requireUser(c);
    let body: Record<string, unknown>;
    try {
      body = (await c.req.json()) as Record<string, unknown>;
    } catch {
      throw new HTTPException(400, { message: 'Invalid request body.' });
    }

    const incoming = (body.values ?? body) as Record<string, unknown>;
    const known = new Set(Object.keys(SETTINGS_DEFAULTS));
    for (const group of SETTINGS_GROUPS) for (const field of group.fields) known.add(field.name);

    const updated: string[] = [];
    for (const [key, raw] of Object.entries(incoming)) {
      if (!known.has(key)) continue;
      const value =
        typeof raw === 'boolean' ? (raw ? '1' : '0') : raw == null ? '' : String(raw).slice(0, 4000);
      await db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [
        key,
        value,
      ]);
      settings.set(key, value);
      updated.push(key);
    }

    return c.json({ ok: true, updated: updated.length, settings: getSettings() });
  });

  /* --------------------------------------------------------- admin: media */

  app.get('/api/admin/media', async (c) => {
    await requireUser(c);
    const rows = await db.all('SELECT * FROM media ORDER BY id DESC LIMIT 200');
    return c.json({ media: rows });
  });

  app.post('/api/admin/upload', async (c) => {
    await requireUser(c);
    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      throw new HTTPException(400, { message: 'Expected a multipart upload.' });
    }

    const file = form.get('file');
    if (!(file instanceof File)) throw new HTTPException(400, { message: 'No file supplied.' });
    if (file.size > 6 * 1024 * 1024) throw new HTTPException(413, { message: 'Images must be 6 MB or smaller.' });

    const contentType = file.type || 'application/octet-stream';
    const extension = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!isSupportedImage(contentType, extension)) {
      throw new HTTPException(415, { message: 'Upload a PNG, JPEG, WebP, AVIF, GIF or SVG image.' });
    }

    const safeExt = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'svg'].includes(extension) ? extension : 'png';
    const key = `uploads/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${safeExt}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    await storage.put(key, bytes, contentType);
    const result = await db.run('INSERT INTO media (key, content_type, size) VALUES (?, ?, ?)', [
      key,
      contentType,
      bytes.byteLength,
    ]);

    return c.json({ ok: true, id: result.lastRowId, key, url: `/media/${key}`, contentType, size: bytes.byteLength }, 201);
  });

  app.delete('/api/admin/media/:id', async (c) => {
    await requireUser(c, 'admin');
    const id = Number(c.req.param('id'));
    const row = await db.first<{ key: string }>('SELECT key FROM media WHERE id = ?', [id]);
    if (!row) throw new HTTPException(404, { message: 'Media not found.' });
    await storage.delete(row.key);
    await db.run('DELETE FROM media WHERE id = ?', [id]);
    return c.json({ ok: true });
  });

  /* ------------------------------------------------------ admin: messages */

  app.get('/api/admin/messages', async (c) => {
    await requireUser(c);
    const rows = await db.all('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 200');
    return c.json({ messages: rows });
  });

  app.patch('/api/admin/messages/:id', async (c) => {
    await requireUser(c);
    const id = Number(c.req.param('id'));
    const body = (await c.req.json().catch(() => ({}))) as { status?: string };
    const status = ['new', 'read', 'archived'].includes(String(body.status)) ? String(body.status) : 'read';
    const result = await db.run('UPDATE contact_messages SET status = ? WHERE id = ?', [status, id]);
    if (!result.changes) throw new HTTPException(404, { message: 'Message not found.' });
    return c.json({ ok: true, status });
  });

  app.delete('/api/admin/messages/:id', async (c) => {
    await requireUser(c);
    const id = Number(c.req.param('id'));
    await db.run('DELETE FROM contact_messages WHERE id = ?', [id]);
    return c.json({ ok: true });
  });

  /* ------------------------------------------------ admin: generic CRUD */

  const productSelect = `SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.slug AS brand_slug
    FROM products p LEFT JOIN categories c ON c.id = p.category_id LEFT JOIN brands b ON b.id = p.brand_id`;

  const listQuery = (resource: ResourceDef, q: string) => {
    if (resource.key === 'products') {
      const where = q
        ? `WHERE p.name LIKE ? OR p.slug LIKE ? OR p.short_description LIKE ?`
        : '';
      const params = q ? [`%${q}%`, `%${q}%`, `%${q}%`] : [];
      return { sql: `${productSelect} ${where} ORDER BY p.sort_order ASC, p.name ASC`, params };
    }
    if (resource.key === 'categories') {
      return {
        sql: `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
              FROM categories c ${q ? 'WHERE c.name LIKE ? OR c.slug LIKE ?' : ''} ORDER BY ${resource.orderBy.replace(/(\w+)(?= ASC| DESC|$)/g, 'c.$1')}`,
        params: q ? [`%${q}%`, `%${q}%`] : [],
      };
    }
    if (resource.key === 'brands') {
      return {
        sql: `SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id) AS product_count
              FROM brands b ${q ? 'WHERE b.name LIKE ? OR b.slug LIKE ? OR b.country LIKE ?' : ''} ORDER BY b.sort_order ASC, b.name ASC`,
        params: q ? [`%${q}%`, `%${q}%`, `%${q}%`] : [],
      };
    }
    const search = q
      ? `WHERE ${resource.searchFields.map((field) => `${field} LIKE ?`).join(' OR ')}`
      : '';
    return {
      sql: `SELECT * FROM ${resource.table} ${search} ORDER BY ${resource.orderBy}`,
      params: q ? resource.searchFields.map(() => `%${q}%`) : [],
    };
  };

  app.get('/api/admin/:resource', async (c) => {
    const user = await requireUser(c);
    const resource = resourceFor(c.req.param('resource'), user.role);
    const q = (c.req.query('q') ?? '').trim();
    const { sql, params } = listQuery(resource, q);
    const rows = await db.all<Record<string, unknown>>(sql, params);
    return c.json({
      items: resource.key === 'products' ? rows.map(mapProduct) : rows,
      resource,
    });
  });

  app.get('/api/admin/:resource/:id', async (c) => {
    const user = await requireUser(c);
    const resource = resourceFor(c.req.param('resource'), user.role);
    const id = Number(c.req.param('id'));
    const row =
      resource.key === 'products'
        ? await db.first<Record<string, unknown>>(`${productSelect} WHERE p.id = ?`, [id])
        : await db.first<Record<string, unknown>>(`SELECT * FROM ${resource.table} WHERE id = ?`, [id]);
    if (!row) throw new HTTPException(404, { message: `${resource.singular} not found.` });
    const item = resource.key === 'products' ? mapProduct(row) : row;
    if (resource.key === 'users') delete (item as { password_hash?: string }).password_hash;
    return c.json({ item, resource });
  });

  app.post('/api/admin/:resource', async (c) => {
    const user = await requireUser(c);
    const resource = resourceFor(c.req.param('resource'), user.role);
    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) throw new HTTPException(400, { message: 'Invalid request body.' });

    const { values, errors } = validatePayload(resource, body, true);

    if (resource.key === 'users') {
      const email = String(values.email ?? '');
      const password = String(body.password ?? '');
      if (!EMAIL_RE.test(email)) errors.push('Enter a valid email address.');
      if (password.length < 10) errors.push('Password must be at least 10 characters.');
      if (errors.length) return c.json({ error: errors[0], errors }, 400);
      const existing = await db.first('SELECT id FROM users WHERE email = ?', [email]);
      if (existing) return c.json({ error: 'That email address already has an account.' }, 409);
      const result = await db.run(
        'INSERT INTO users (email, name, password_hash, role, active) VALUES (?, ?, ?, ?, ?)',
        [email, values.name, await hashPassword(password), values.role ?? 'editor', values.active ?? 1],
      );
      return c.json({ ok: true, id: result.lastRowId }, 201);
    }

    if (errors.length) return c.json({ error: errors[0], errors }, 400);

    if (!values.slug && resource.fields.some((f) => f.name === 'slug')) {
      values.slug = slugify(String(values.name ?? values.title ?? 'item'));
    }
    if (values.slug) {
      const clash = await db.first(`SELECT id FROM ${resource.table} WHERE slug = ?`, [values.slug]);
      if (clash) return c.json({ error: 'That URL slug is already in use.' }, 409);
    }

    const columns = Object.keys(values);
    const placeholders = columns.map(() => '?').join(', ');
    const result = await db.run(
      `INSERT INTO ${resource.table} (${columns.join(', ')}) VALUES (${placeholders})`,
      columns.map((column) => values[column]),
    );
    return c.json({ ok: true, id: result.lastRowId }, 201);
  });

  app.put('/api/admin/:resource/:id', async (c) => {
    const user = await requireUser(c);
    const resource = resourceFor(c.req.param('resource'), user.role);
    const id = Number(c.req.param('id'));
    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) throw new HTTPException(400, { message: 'Invalid request body.' });

    const existing = await db.first<Record<string, unknown>>(
      `SELECT * FROM ${resource.table} WHERE id = ?`,
      [id],
    );
    if (!existing) throw new HTTPException(404, { message: `${resource.singular} not found.` });

    const { values, errors } = validatePayload(resource, body, false);

    if (resource.key === 'users') {
      const password = String(body.password ?? '');
      if (password) {
        if (password.length < 10) errors.push('Password must be at least 10 characters.');
        else values.password_hash = await hashPassword(password);
      }
      if (errors.length) return c.json({ error: errors[0], errors }, 400);
      if (id === user.id && values.role && values.role !== user.role) {
        return c.json({ error: 'You cannot change your own role.' }, 400);
      }
      if (id === user.id && values.active === 0) {
        return c.json({ error: 'You cannot deactivate your own account.' }, 400);
      }
      if (existing.role === 'admin' && values.role === 'editor') {
        const admins = await db.first<{ c: number }>(
          "SELECT COUNT(*) as c FROM users WHERE role = 'admin' AND active = 1",
        );
        if ((admins?.c ?? 0) <= 1) return c.json({ error: 'At least one active administrator is required.' }, 400);
      }
    }

    if (errors.length) return c.json({ error: errors[0], errors }, 400);

    if (values.slug) {
      const clash = await db.first(`SELECT id FROM ${resource.table} WHERE slug = ? AND id != ?`, [
        values.slug,
        id,
      ]);
      if (clash) return c.json({ error: 'That URL slug is already in use.' }, 409);
    }

    const columns = Object.keys(values);
    if (!columns.length) return c.json({ ok: true, id });

    const assignments = columns.map((column) => `${column} = ?`).join(', ');
    const timestamp = resource.hasTimestamps ? ", updated_at = datetime('now')" : '';
    await db.run(`UPDATE ${resource.table} SET ${assignments}${timestamp} WHERE id = ?`, [
      ...columns.map((column) => values[column]),
      id,
    ]);

    return c.json({ ok: true, id });
  });

  app.delete('/api/admin/:resource/:id', async (c) => {
    const user = await requireUser(c);
    const resource = resourceFor(c.req.param('resource'), user.role);
    const id = Number(c.req.param('id'));

    if (resource.key === 'users') {
      if (id === user.id) return c.json({ error: 'You cannot delete your own account.' }, 400);
      const target = await db.first<{ role: string }>('SELECT role FROM users WHERE id = ?', [id]);
      if (target?.role === 'admin') {
        const admins = await db.first<{ c: number }>(
          "SELECT COUNT(*) as c FROM users WHERE role = 'admin' AND active = 1",
        );
        if ((admins?.c ?? 0) <= 1) return c.json({ error: 'At least one active administrator is required.' }, 400);
      }
    }

    const result = await db.run(`DELETE FROM ${resource.table} WHERE id = ?`, [id]);
    if (!result.changes) throw new HTTPException(404, { message: `${resource.singular} not found.` });
    return c.json({ ok: true });
  });

  app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404));

  return app;
}

export { encoder };
