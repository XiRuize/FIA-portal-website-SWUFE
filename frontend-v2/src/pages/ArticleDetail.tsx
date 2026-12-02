import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Download,
  ExternalLink,
  User,
} from 'lucide-react';
import { useContent } from '@/lib/store';
import { CATEGORY_META } from '@/lib/types';
import SmartImage from '@/components/site/SmartImage';
import ArticleCard from '@/components/site/ArticleCard';
import Reveal from '@/components/site/Reveal';

/** 内容详情页 */
export function ArticleDetail() {
  const { id } = useParams<{ id: string }>();
  const { articles, loading } = useContent();

  const article = useMemo(
    () => articles.find((a) => a.id === id),
    [articles, id]
  );

  const related = useMemo(() => {
    if (!article) return [];
    return articles
      .filter((a) => a.category === article.category && a.id !== article.id)
      .slice(0, 3);
  }, [articles, article]);

  if (loading) {
    return (
      <div className='mx-auto max-w-3xl px-4 py-24 text-center text-[15px] text-ink-500'>
        正在加载…
      </div>
    );
  }

  if (!article) {
    return (
      <div className='mx-auto max-w-3xl px-4 py-24 text-center'>
        <p className='font-serif text-xl font-bold text-ink-900'>内容不存在或已下线</p>
        <Link
          to='/'
          className='mt-5 inline-flex items-center gap-1 text-[15px] font-medium text-flare-700 underline-offset-4 hover:underline'
        >
          返回首页
        </Link>
      </div>
    );
  }

  const tags = article.tags
    .split(/[,，]/)
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <article className='mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14'>
      <button
        type='button'
        onClick={() => window.history.back()}
        className='inline-flex h-10 items-center gap-1.5 rounded-md border border-ink-900/10 bg-white px-3 text-sm text-ink-700 transition-colors hover:border-flare-300 hover:text-flare-700'
      >
        <ArrowLeft aria-hidden className='h-4 w-4' />
        返回
      </button>

      <span className='mt-7 block w-fit rounded-sm border border-flare-200 bg-flare-50 px-2.5 py-1 text-[13px] font-medium text-flare-700'>
        {CATEGORY_META[article.category]?.label ?? '内容'}
      </span>

      <h1 className='mt-4 text-balance font-serif text-[1.75rem] font-bold leading-snug text-ink-900 sm:text-[2.5rem]'>
        {article.title}
      </h1>
      {article.subtitle ? (
        <p className='mt-3 text-base text-flare-700'>{article.subtitle}</p>
      ) : null}

      <div className='num mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-flare-200/70 pb-5 text-[13px] text-ink-500'>
        {article.eventDate ? (
          <span className='inline-flex items-center gap-1'>
            <CalendarDays aria-hidden className='h-3.5 w-3.5' />
            {article.eventDate}
          </span>
        ) : null}
        {article.author ? (
          <span className='inline-flex items-center gap-1'>
            <User aria-hidden className='h-3.5 w-3.5' />
            {article.author}
          </span>
        ) : null}
        {article.source ? <span>来源：{article.source}</span> : null}
      </div>

      {article.cover ? (
        <div className='mt-8 overflow-hidden rounded-lg border border-flare-200'>
          <SmartImage
            src={article.cover}
            alt={article.title}
            className='max-h-[440px] w-full'
          />
        </div>
      ) : null}

      {article.summary ? (
        <p className='mt-8 max-w-[42rem] border-l-[3px] border-flare-700 bg-flare-50 px-5 py-4 text-[15px] leading-7 text-ink-700'>
          {article.summary}
        </p>
      ) : null}

      <div className='mt-8 max-w-[42rem] space-y-5 text-[17px] leading-[1.9] text-ink-800'>
        {article.content
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line, i) => (
            <p key={i}>{line}</p>
          ))}
      </div>

      {article.fileUrl || article.linkUrl ? (
        <div className='mt-10 flex flex-wrap gap-3'>
          {article.fileUrl ? (
            <a href={article.fileUrl} target='_blank' rel='noreferrer' className='btn-crimson'>
              <Download aria-hidden className='h-4 w-4' />
              下载附件 / 资料
            </a>
          ) : null}
          {article.linkUrl ? (
            <a href={article.linkUrl} target='_blank' rel='noreferrer' className='btn-crimson-outline'>
              <ExternalLink aria-hidden className='h-4 w-4' />
              访问外部链接
            </a>
          ) : null}
        </div>
      ) : null}

      {tags.length ? (
        <div className='mt-8 flex flex-wrap gap-2'>
          {tags.map((tag) => (
            <span
              key={tag}
              className='rounded-full border border-flare-100 bg-flare-50 px-3 py-1 text-[13px] text-ink-600'
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      {related.length ? (
        <div className='mt-16 border-t border-flare-200/70 pt-10'>
          <h2 className='flex items-center gap-3 font-serif text-xl font-bold text-ink-900'>
            <span aria-hidden className='h-5 w-1 rounded-sm bg-flare-700' />
            相关内容
          </h2>
          <div className='mt-6 grid gap-6 sm:grid-cols-3'>
            {related.map((a, i) => (
              <Reveal key={a.id} delay={i * 90} className='h-full'>
                <ArticleCard article={a} />
              </Reveal>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}

export default ArticleDetail;
