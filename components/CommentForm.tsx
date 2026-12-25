'use client';
import Link from 'next/link';
import { ReviewForm } from './Reviews';

export default function CommentForm({ id }: { id: string }) {
  return <ReviewForm item={{ article_id: id }} title="اترك تعليقاً" thanks={() => ({
    text: 'نُشر تعليقك تحت المقالة. هل تريد أن تختار كتاباً الآن؟',
    cta: <Link className="btn btn-sun" href="/shelf">اذهب إلى رفّ الكتب ←</Link>,
  })} />;
}
