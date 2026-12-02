import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  /** 右侧操作区（如「查看全部」） */
  action?: ReactNode;
  align?: 'left' | 'center';
  className?: string;
}

/** 栏目标题：深红实色指示条 + 衬线标题 + 描述 */
export function SectionHeading({
  title,
  subtitle,
  action,
  align = 'left',
  className,
}: SectionHeadingProps) {
  const centered = align === 'center';
  return (
    <div
      className={cn(
        'mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between',
        centered && 'sm:flex-col sm:items-center',
        className
      )}
    >
      <div className={cn('min-w-0', centered && 'text-center')}>
        <div
          className={cn('flex items-start gap-3', centered && 'justify-center')}
        >
          {/* 标题行高固定 40px，指示条下移 6px 与首行居中；标题折行时仍对齐首行 */}
          <span
            aria-hidden
            className='mt-1.5 h-7 w-1 shrink-0 rounded-sm bg-flare-700'
          />
          <h2 className='font-serif text-[1.75rem] font-bold leading-10 text-ink-900 sm:text-4xl'>
            {title}
          </h2>
        </div>

        {subtitle ? (
          <p
            className={cn(
              'mt-4 max-w-3xl text-base leading-7 text-ink-600',
              centered && 'mx-auto'
            )}
          >
            {subtitle}
          </p>
        ) : null}
      </div>
      {action ? <div className='shrink-0'>{action}</div> : null}
    </div>
  );
}

export default SectionHeading;
