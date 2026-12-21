'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';

const field =
  'mt-1.5 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2.5 text-base dark:border-zinc-700';

export default function NoticeAdminPage() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage('');

    try {
      const response = await fetch('/api/push-demo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-push-demo-token': String(values.get('token') ?? '').trim(),
        },
        body: JSON.stringify({
          kind: 'publish',
          title: values.get('title'),
          body: values.get('body'),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result) {
        throw new Error(
          result?.message ??
            `공지 발송 서버 응답을 확인해 주세요 (HTTP ${response.status}).`
        );
      }

      setMessage(
        `공지 등록 완료 · 푸시 서비스 접수 ${result.accepted}대 · 실패 ${result.failed}대`
      );
      form.reset();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : '공지를 발송하지 못했어요.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto grid w-full max-w-xl gap-5 px-4 py-8 sm:py-12">
      <Link
        href="/notices"
        className="text-sm font-semibold text-blue-700 dark:text-blue-300"
      >
        ← 공지사항
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">테스트 공지 등록</h1>
      <form
        onSubmit={publish}
        className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <label className="text-sm font-medium">
          관리자 테스트 키
          <input
            className={field}
            name="token"
            type="password"
            autoComplete="off"
            required
          />
        </label>
        <label className="text-sm font-medium">
          제목
          <input className={field} name="title" maxLength={70} required />
        </label>
        <label className="text-sm font-medium">
          내용
          <textarea
            className={field}
            name="body"
            maxLength={450}
            rows={4}
            required
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? '발송 중…' : '공지 등록 및 알림 발송'}
        </button>
        {message && (
          <p role="status" className="text-sm">
            {message}
          </p>
        )}
      </form>
    </section>
  );
}
