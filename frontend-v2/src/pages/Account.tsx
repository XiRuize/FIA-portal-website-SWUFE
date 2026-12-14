import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserRound, Upload, RefreshCw, Download, Pencil, Trash2 } from 'lucide-react';
import PageHero from '@/components/site/PageHero';
import { useAuth } from '@/lib/auth';

type OwnFile = { id: number; title?: string; name: string; fileName: string; sizeText: string };
const CATEGORIES = ['电子书籍', '数据', '研报', '课程资源', '社团成员产出'];

async function call(url: string, options?: { method?: string; headers?: Record<string, string>; body?: string | File }) {
  const response = await fetch(url, { credentials: 'include', ...options });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.error?.message || '文件操作失败');
  return result.data;
}

export default function Account() {
  const { account, status, refresh } = useAuth();
  const [items, setItems] = useState<OwnFile[]>([]);
  const [category, setCategory] = useState('研报');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const load = useCallback(async () => {
    const data = await call('/api/my/files'); setItems(data.items);
  }, []);
  useEffect(() => { setItems([]); void load().catch(e => setError(String(e.message))); }, [load, account?.id]);
  const run = async (action: () => Promise<void>) => {
    setBusy(true); setError(''); setNotice('');
    try { await action(); await load(); setNotice('已保存'); }
    catch (e) { setError(e instanceof Error ? e.message : '操作失败，请重试'); }
    finally { setBusy(false); }
  };
  const upload = async (file: File) => {
    const query = new URLSearchParams({ fileName: file.name, categoryDir: '成员上传资料', displayCategory: category, accessLevel: 'public' });
    await call(`/api/admin/resources/upload?${query}`, { method: 'POST', body: file });
  };
  return <div>
    <PageHero title='我的账号与文件' description='登录后可管理自己上传的文件；每个账号只能修改或删除自己上传的内容。' />
    <section className='mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 sm:py-14'>
      <div className='flex flex-wrap items-center gap-5 rounded-lg border border-flare-200 bg-white p-6'>
        <span role='img' aria-label='默认空白头像' className='flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-flare-50 ring-1 ring-flare-200'><UserRound className='h-12 w-12 text-flare-300' strokeWidth={1} /></span>
        <div className='min-w-0 flex-1'><h2 className='font-serif text-xl font-bold text-ink-900'>{account?.displayName || (status === 'checking' ? '正在识别账号…' : '尚未登录')}</h2>
          <p className='mt-2 text-sm text-ink-500'>{[account?.grade, account?.department].filter(Boolean).join(' · ') || '账号身份由网站登录态确定'}</p>
        </div>
        <button type='button' disabled={busy} onClick={() => void run(async () => { await refresh(); })} className='inline-flex h-10 items-center gap-1.5 rounded-md border border-ink-900/10 bg-white px-3 text-sm text-ink-700 transition-colors hover:border-flare-300 hover:text-flare-700 disabled:opacity-50'><RefreshCw aria-hidden className='h-4 w-4' />刷新身份</button>
      </div>
      {!account && status !== 'checking' && <p className='rounded-md border border-gold-200 bg-gold-50 p-4 text-sm text-gold-800'>仍可浏览和下载目前开放的板块。上传、修改和删除文件前，请先<Link to='/login' className='mx-1 font-medium text-flare-700 underline'>登录</Link>。</p>}
      <div className='rounded-lg border border-flare-200 bg-white p-6'>
        <h2 className='font-serif text-xl font-bold text-ink-900'>我的文件</h2>
        <p className='mt-2 text-sm leading-6 text-ink-600'>上传的文件对所有访问者可见。你可以修改标题、替换内容或删除自己的文件；历史文件和他人的文件不在此列。单文件上限 200 MB。</p>
        <div className='my-5 flex flex-wrap items-center gap-3'>
          <label className='text-sm text-ink-600'>发布板块与分类 <select value={category} onChange={e => setCategory(e.target.value)} className='ml-2 h-10 rounded-md border border-ink-900/10 bg-white px-3'>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className='inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md bg-flare-700 px-4 text-sm font-medium text-flare-50 transition-colors hover:bg-flare-800 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50'><Upload aria-hidden className='h-4 w-4' />{busy ? '处理中…' : '上传文件'}<input aria-label='上传文件' type='file' className='sr-only' disabled={busy || !account} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) { if (file.size > 200 * 1024 * 1024) { setError('文件超过 200 MB'); return; } void run(() => upload(file)); } }} /></label>
        </div>
        {error && <p role='alert' className='my-3 text-sm text-flare-700'>{error}</p>}
        {notice && <p role='status' className='my-3 text-sm text-ink-600'>{notice}</p>}
        {!items.length && <p className='py-10 text-center text-sm text-ink-500'>你还没有上传文件。</p>}
        <ul className='divide-y divide-flare-100'>{items.map(item => <li key={item.id} className='flex flex-wrap items-center gap-3 py-5'>
          <div className='min-w-0 flex-1'><p className='break-all font-medium text-ink-800'>{item.title || item.name}</p><p className='mt-1 text-xs text-ink-500'>{item.sizeText}</p></div>
          <a href={`/api/resources/${item.id}/download`} className='text-sm text-ink-600'><Download className='mr-1 inline h-4 w-4' />下载</a>
          <button disabled={busy} type='button' onClick={() => { setEditing(item.id); setTitle(item.title || item.name); }} className='text-sm text-ink-600'><Pencil className='mr-1 inline h-4 w-4' />修改标题</button>
          <label className='cursor-pointer text-sm text-ink-600'>替换文件<input aria-label={`替换 ${item.name}`} type='file' className='sr-only' disabled={busy} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file && window.confirm('替换文件内容？文件类型须与原文件相同。')) void run(async () => { await call(`/api/my/files/${item.id}?${new URLSearchParams({ fileName: file.name })}`, { method: 'PUT', body: file }); }); }} /></label>
          <button disabled={busy} type='button' onClick={() => { if (window.confirm(`确认删除「${item.title || item.name}」？`)) void run(async () => { await call(`/api/my/files/${item.id}`, { method: 'DELETE' }); }); }} className='text-sm text-flare-700'><Trash2 className='mr-1 inline h-4 w-4' />删除</button>
          {editing === item.id && <form className='flex w-full gap-2' onSubmit={e => { e.preventDefault(); if (title.trim()) void run(async () => { await call(`/api/admin/resources/${item.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: title.trim() }) }); setEditing(null); }); }}><input aria-label='文件标题' value={title} onChange={e => setTitle(e.target.value)} maxLength={200} required className='min-w-0 flex-1 rounded-md border border-ink-900/10 p-2' /><button disabled={busy} type='submit' className='px-3 text-sm text-flare-700'>保存</button><button type='button' onClick={() => setEditing(null)} className='px-3 text-sm'>取消</button></form>}
        </li>)}</ul>
      </div>
    </section>
  </div>;
}
