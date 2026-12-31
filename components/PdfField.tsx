'use client';
import { useRef, useState } from 'react';
import { ar } from '@/lib/data';
import { PDF_LIMIT } from '@/lib/pdfs';

/** What the form holds: a newly picked file, or the address of the one already there, or neither. */
export type Pdf = { file: File | null; url: string | null };

const size = (bytes: number) => bytes < 1024 * 1024 ? `${ar(Math.max(1, Math.round(bytes / 1024)))} ك.ب` : `${ar((bytes / 1024 / 1024).toFixed(1)).replace('.', '٫')} م.ب`;

/** Admin forms: an optional PDF that every reader can open. */
export default function PdfField({ id, value, help, onChange }: { id: string; value: Pdf; help: string; onChange: (v: Pdf) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  function pick(f?: File) {
    if (!f) return;
    const bad = f.type !== 'application/pdf' ? 'اختر ملف PDF.' : f.size > PDF_LIMIT ? 'الملف أكبر من ٥٠ م.ب. جرّب نسخة أصغر.' : '';
    setError(bad);
    if (bad) { if (input.current) input.current.value = ''; } else onChange({ ...value, file: f });
  }
  return (
    <div className="field"><label htmlFor={id}>ملف PDF <span className="opt">(اختياري)</span></label>
      {(value.file || value.url) && <p className="pdf-now">📄 {value.file ? <><bdi>{value.file.name}</bdi> ({size(value.file.size)})</> : <a href={value.url!} target="_blank" rel="noopener noreferrer">افتح الملف الحالي</a>}
        <button type="button" className="text-btn" onClick={() => { if (input.current) input.current.value = ''; setError(''); onChange({ file: null, url: value.file ? value.url : null }); }}>{value.file && value.url ? 'تراجع عن التغيير' : 'إزالة الملف'}</button></p>}
      <input id={id} ref={input} type="file" accept="application/pdf,.pdf" onChange={(e) => pick(e.target.files?.[0])} />
      <p className="help">{help}</p>
      <div className="auth-msg" role="alert" hidden={!error}>{error}</div></div>
  );
}
