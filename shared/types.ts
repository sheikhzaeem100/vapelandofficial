/**
 * Types shared between the server (Node / Cloudflare Worker) and the React client.
 */

export type Role = 'admin' | 'editor';

export interface SpecRow {
  label: string;
  value: string;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  brand_id: number | null;
  brand_name: string | null;
  brand_slug: string | null;
  short_description: string;
  description: string;
  specs: SpecRow[];
  features: string[];
  flavor_notes: string;
  nicotine_strength: string;
  puff_count: string;
  image_url: string;
  gallery: string[];
  status: 'published' | 'draft';
  featured: number;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  product_count?: number;
}

export interface Brand {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  country: string;
  founded_year: string;
  description: string;
  story: string;
  image_url: string;
  sort_order: number;
  product_count?: number;
}

export interface Banner {
  id: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_url: string;
  image_url: string;
  active: number;
  sort_order: number;
}

export interface SiteSection {
  id: number;
  key: string;
  title: string;
  subtitle: string;
  body: string;
  active: number;
  sort_order: number;
}

export interface Faq {
  id: number;
  question: string;
  answer: string;
  category: string;
  active: number;
  sort_order: number;
}

export interface Store {
  id: number;
  name: string;
  city: string;
  country: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  map_url: string;
  image_url: string;
  active: number;
  sort_order: number;
}

export interface SitePage {
  id: number;
  slug: string;
  title: string;
  intro: string;
  body: string;
  meta_title: string;
  meta_description: string;
  updated_at: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'archived';
  created_at: string;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: Role;
  active: number;
  created_at: string;
  last_login_at: string | null;
}

export type SettingsMap = Record<string, string>;

export interface BootstrapPayload {
  settings: SettingsMap;
  banners: Banner[];
  sections: SiteSection[];
  categories: Category[];
  brands: Brand[];
  featured: Product[];
  faqs: Faq[];
  stores: Store[];
}

export interface AdminStats {
  products: number;
  publishedProducts: number;
  drafts: number;
  categories: number;
  brands: number;
  faqs: number;
  stores: number;
  messages: number;
  newMessages: number;
  users: number;
  media: number;
  recentProducts: { id: number; name: string; status: string; updated_at: string }[];
  recentMessages: { id: number; name: string; subject: string; created_at: string; status: string }[];
}

export type FieldType =
  | 'text'
  | 'textarea'
  | 'longtext'
  | 'number'
  | 'boolean'
  | 'select'
  | 'image'
  | 'slug'
  | 'kv'
  | 'lines'
  | 'email'
  | 'password';

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  optionsFrom?: 'categories' | 'brands' | 'roles' | 'status';
  help?: string;
  default?: unknown;
  group?: string;
  readOnly?: boolean;
}

export interface ResourceDef {
  key: string;
  label: string;
  singular: string;
  table: string;
  fields: FieldDef[];
  listFields: string[];
  orderBy: string;
  searchFields: string[];
  role: Role;
  hasTimestamps?: boolean;
  description?: string;
}

export interface AdminSchema {
  resources: ResourceDef[];
  options: Record<string, { value: string; label: string }[]>;
  settingsGroups: SettingsGroup[];
  pages: { slug: string; title: string }[];
}

export interface SettingsGroup {
  title: string;
  description?: string;
  fields: FieldDef[];
}
