// Cover pictures, uploaded by admins (the storage rules refuse anyone else).
import { supabase, SUPABASE_URL } from './supabase';

const COVERS = `${SUPABASE_URL}/storage/v1/object/public/covers/`;

/** Phone photos are huge: shrink to a size that suits the site. */
export async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file), k = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); img.close();
  return new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('image')), 'image/jpeg', .86));
}
/** The public address of the uploaded picture. */
export async function uploadCover(blob: Blob): Promise<string> {
  const name = `${crypto.randomUUID()}.jpg`;
  const { error } = await supabase().storage.from('covers').upload(name, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return COVERS + name;
}
export async function dropCover(url: string | null) {
  if (url?.startsWith(COVERS)) await supabase().storage.from('covers').remove([url.slice(COVERS.length)]);
}
