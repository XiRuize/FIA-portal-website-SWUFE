import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { EmblemWatermark } from './Emblem';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  /** 兜底区域展示的文字（通常传标题） */
  fallbackText?: string;
}

/**
 * 图片组件：加载失败或未配置图片时，降级为团徽水印 + 文字兜底，
 * 避免出现破图，同时让「待补充配图」的条目依然美观。
 */
export function SmartImage({
  src,
  alt,
  className,
  fallbackText,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showFallback = !src || failed;

  if (showFallback) {
    return (
      <div
        role='img'
        aria-label={alt}
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-flare-50 text-center',
          className
        )}
      >
        <EmblemWatermark className='absolute left-1/2 top-1/2 aspect-square w-[70%] max-h-[70%] -translate-x-1/2 -translate-y-1/2' />
        <span aria-hidden='true' className='relative mt-auto px-4 pb-[8%] font-serif text-sm text-flare-700 line-clamp-2'>
          {fallbackText || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading='lazy'
      className={cn('object-cover', className)}
      onError={() => setFailed(true)}
    />
  );
}

export default SmartImage;
