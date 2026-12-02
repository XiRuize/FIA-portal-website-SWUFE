import { Link } from 'react-router-dom';
import { CalendarDays, Download, ExternalLink, Pin } from 'lucide-react';
import type { Article } from '@/lib/types';
import { cn } from '@/lib/utils';
import SmartImage from './SmartImage';

interface ArticleCardProps {
  article: Article;
  /** 紧凑模式：用于活动回顾等横向列表 */
  variant?: 'default' | 'compact';
  className?: string;
}

const splitTags = (tags: string) =>
  tags
    .split(/[,，]/)
    .map((t) => t.trim())
    .filter(Boolean);

/** 内容卡片：封面 + 标题 + 摘要 + 元信息，点击进入详情页 */
export function ArticleCard({
  article,
  variant = 'default',
  className,
}: ArticleCardProps) {
  const tags = splitTags(article.tags);
  const hasAttachment = !!(article.fileUrl || article.linkUrl);

  if (variant === 'compact') {
    return (
      <Link
        to={`/article/${article.id}`}
        className={cn(
          'group flex gap-4 rounded-lg border border-ink-900/10 bg-white p-3 transition-colors hover:border-flare-300',
          className
        )}
      >
        <div className='h-20 w-28 shrink-0 overflow-hidden rounded-md'>
          <SmartImage
            src={article.cover}
            alt={article.title}
            fallbackText='活动'
            className='h-full w-full'
          />
        </div>
        <div className='min-w-0 flex-1'>
          <h3 className='line-clamp-2 text-[15px] font-semibold text-ink-900 transition-colors group-hover:text-flare-700'>
            {article.title}
          </h3>
          <p className='mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-600'>
            {article.summary || article.subtitle}
          </p>
          {article.eventDate ? (
            <p className='num mt-2 flex items-center gap-1 text-xs text-flare-700'>
              <CalendarDays aria-hidden className='h-3 w-3' />
              {article.eventDate}
            </p>
          ) : null}
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/article/${article.id}`}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-lg border border-ink-900/10 bg-white transition-colors hover:border-flare-300',
        className
      )}
    >
      <div className='relative h-44 overflow-hidden'>
        <SmartImage
          src={article.cover}
          alt={article.title}
          fallbackText={article.title}
          className='h-full w-full'
        />
        {article.pinned ? (
          <span className='absolute left-3 top-3 inline-flex items-center gap-1 rounded-sm bg-flare-700 px-2 py-1 text-xs font-medium text-flare-50'>
            <Pin aria-hidden className='h-3 w-3' />
            置顶
          </span>
        ) : null}
      </div>

      <div className='flex flex-1 flex-col p-5'>
        <h3 className='line-clamp-2 text-base font-semibold leading-snug text-ink-900 transition-colors group-hover:text-flare-700'>
          {article.title}
        </h3>
        {article.subtitle ? (
          <p className='mt-1.5 line-clamp-1 text-[13px] text-flare-700'>
            {article.subtitle}
          </p>
        ) : null}
        <p className='mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-600'>
          {article.summary}
        </p>

        <div className='mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-500'>
          {article.eventDate ? (
            <span className='num inline-flex items-center gap-1 text-flare-700'>
              <CalendarDays aria-hidden className='h-3.5 w-3.5' />
              {article.eventDate}
            </span>
          ) : null}
          {article.author ? <span>{article.author}</span> : null}
          {hasAttachment ? (
            <span className='inline-flex items-center gap-1 text-flare-700'>
              {article.fileUrl ? (
                <Download aria-hidden className='h-3.5 w-3.5' />
              ) : (
                <ExternalLink aria-hidden className='h-3.5 w-3.5' />
              )}
              可下载
            </span>
          ) : null}
        </div>

        {tags.length ? (
          <div className='mt-3 flex flex-wrap gap-1.5'>
            {tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className='rounded-full border border-flare-100 bg-flare-50 px-2 py-0.5 text-xs text-ink-600'
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </Link>
  );
}

export default ArticleCard;
