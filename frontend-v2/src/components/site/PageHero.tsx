import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { EmblemWatermark } from './Emblem';

interface PageHeroProps {
  title: string;
  description?: string;
  children?: ReactNode;
  /** 附加在标题右侧的内容（如计数徽章） */
  aside?: ReactNode;
  className?: string;
}

/**
 * 内页顶部横幅：白底、团徽水印与衬线标题。
 *
 * 只做视觉包装，不承载业务逻辑，children 通常放筛选标签或统计条。
 */
export function PageHero({
  title,
  description,
  children,
  aside,
  className,
}: PageHeroProps) {
  return (
    <section
      className={cn(
        'relative overflow-hidden border-b border-flare-200/70 bg-white',
        className
      )}
    >
      <EmblemWatermark className='absolute -right-24 -top-28 aspect-square w-[26rem] sm:-right-16 sm:-top-36 sm:w-[34rem] lg:w-[40rem]' />

      <div className='relative z-10 mx-auto max-w-7xl px-4 pb-12 pt-14 sm:px-6 sm:pb-16 sm:pt-20'>
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <h1 className='font-serif text-[2rem] font-bold leading-tight text-ink-900 sm:text-5xl'>
            {title}
          </h1>
          {aside ? <div className='shrink-0'>{aside}</div> : null}
        </div>

        {description ? (
          <p className='mt-5 max-w-3xl text-base leading-8 text-ink-600'>
            {description}
          </p>
        ) : null}

        {children}
      </div>
    </section>
  );
}

export default PageHero;
