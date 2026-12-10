/**
 * Object storage contract. Backed by Cloudflare R2 in production and by the
 * local filesystem for the Node runtime / preview environment.
 */
export interface StoredObject {
  body: Uint8Array;
  contentType: string;
}

export interface Storage {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
}

const MIME_BY_EXT: Record<string, string> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
};

export function contentTypeForKey(key: string): string {
  const ext = key.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXT[ext] ?? 'application/octet-stream';
}

export function isSupportedImage(contentType: string, key: string): boolean {
  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/avif', 'image/gif'];
  if (allowed.includes(contentType)) return true;
  const ext = key.split('.').pop()?.toLowerCase() ?? '';
  return ['png', 'jpg', 'jpeg', 'webp', 'svg', 'avif', 'gif'].includes(ext);
}

export async function createFsStorage(rootDir: string): Promise<Storage> {
  const { mkdir, readFile, writeFile, unlink } = await import('node:fs/promises');
  const path = await import('node:path');
  const root = path.resolve(rootDir);
  await mkdir(root, { recursive: true });

  const resolve = (key: string) => {
    const safe = key.replace(/\.\./g, '').replace(/^\/+/, '');
    return path.join(root, safe);
  };

  return {
    async put(key, body) {
      const target = resolve(key);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, body);
    },
    async get(key) {
      try {
        const body = await readFile(resolve(key));
        return { body: new Uint8Array(body), contentType: contentTypeForKey(key) };
      } catch {
        return null;
      }
    },
    async delete(key) {
      try {
        await unlink(resolve(key));
      } catch {
        /* already gone */
      }
    },
  };
}
