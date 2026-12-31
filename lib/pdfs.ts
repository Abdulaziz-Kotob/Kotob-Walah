// PDF files, uploaded by admins and open to every reader (the storage rules refuse uploads from anyone else).
import type { Article } from './data';
import { supabase, SUPABASE_URL } from './supabase';

const PUBLIC = `${SUPABASE_URL}/storage/v1/object/public/`;
const bucket = (kind: Article['kind']) => kind === 'story' ? 'story-pdfs' : 'article-pdfs';
export const PDF_LIMIT = 50 * 1024 * 1024; // the bucket refuses anything larger

/** The public address of the uploaded file. */
export async function uploadPdf(kind: Article['kind'], file: File): Promise<string> {
  const name = `${crypto.randomUUID()}.pdf`;
  const { error } = await supabase().storage.from(bucket(kind)).upload(name, file, { contentType: 'application/pdf', cacheControl: '31536000' });
  if (error) throw error;
  return `${PUBLIC}${bucket(kind)}/${name}`;
}
export async function dropPdf(kind: Article['kind'], url: string | null) {
  const start = `${PUBLIC}${bucket(kind)}/`;
  if (url?.startsWith(start)) await supabase().storage.from(bucket(kind)).remove([url.slice(start.length)]);
}
