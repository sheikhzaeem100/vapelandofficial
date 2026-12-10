import { useEffect, useRef, useState } from 'react';
import { api, formatDate } from '../lib/api';
import { AdminPageHeader } from './AdminApp';

interface MediaRow {
  id: number;
  key: string;
  content_type: string;
  size: number;
  created_at: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [media, setMedia] = useState<MediaRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function load() {
    try {
      const result = await api.get<{ media: MediaRow[] }>('/api/admin/media');
      setMedia(result.media);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load the media library.');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function upload(files: FileList) {
    setBusy(true);
    setError(null);
    setNotice(null);
    let uploaded = 0;
    for (const file of Array.from(files)) {
      try {
        await api.upload('/api/admin/upload', file);
        uploaded += 1;
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : 'Upload failed.');
      }
    }
    if (uploaded > 0) setNotice(`${uploaded} image${uploaded === 1 ? '' : 's'} uploaded to object storage.`);
    setBusy(false);
    await load();
  }

  async function remove(id: number) {
    if (!window.confirm('Delete this image from storage? Entries using it will lose the picture.')) return;
    try {
      await api.delete(`/api/admin/media/${id}`);
      setMedia((current) => current.filter((row) => row.id !== id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete the image.');
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setError('Copying to the clipboard is blocked by the browser. Select the URL manually.');
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Media library"
        description="Images are stored in the configured object storage bucket (Cloudflare R2 in production)."
        action={
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="btn-primary text-sm disabled:opacity-60">
            {busy ? 'Uploading…' : 'Upload images'}
          </button>
        }
      />

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml"
        className="hidden"
        onChange={(event) => {
          if (event.target.files?.length) void upload(event.target.files);
          event.target.value = '';
        }}
      />

      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
          {error}
        </p>
      )}
      {notice && (
        <p className="mb-4 rounded-lg border border-mint/30 bg-mint/10 px-3 py-2 text-sm text-mint">{notice}</p>
      )}

      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (event.dataTransfer.files.length) void upload(event.dataTransfer.files);
        }}
        className="mb-6 rounded-2xl border border-dashed border-line/80 bg-white/[0.015] px-4 py-8 text-center"
      >
        <p className="text-sm text-white/45">Drag and drop images here, or use the upload button.</p>
        <p className="mt-1 text-xs text-white/25">PNG, JPEG, WebP, AVIF, GIF or SVG · maximum 6 MB each.</p>
      </div>

      {media.length === 0 ? (
        <p className="panel px-4 py-10 text-center text-sm text-white/35">No uploaded images yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {media.map((row) => (
            <figure key={row.id} className="panel overflow-hidden">
              <div className="aspect-4/3 overflow-hidden bg-ink/70">
                <img src={`/media/${row.key}`} alt="" className="h-full w-full object-cover" loading="lazy" />
              </div>
              <figcaption className="space-y-2 p-3">
                <p className="truncate text-xs text-white/60" title={row.key}>
                  {row.key.split('/').pop()}
                </p>
                <p className="text-[11px] text-white/30">
                  {formatSize(row.size)} · {formatDate(row.created_at)}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void copy(`/media/${row.key}`)}
                    className="flex-1 rounded-md border border-line px-2 py-1 text-[11px] text-white/60 transition hover:border-mint/50 hover:text-mint"
                  >
                    {copied === `/media/${row.key}` ? 'Copied' : 'Copy URL'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(row.id)}
                    className="rounded-md border border-line px-2 py-1 text-[11px] text-white/40 transition hover:border-rose-400/50 hover:text-rose-300"
                  >
                    Delete
                  </button>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
