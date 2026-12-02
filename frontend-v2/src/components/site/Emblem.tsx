import { cn } from '@/lib/utils';
import emblem160 from '@/assets/brand/fia-emblem-160.webp';
import emblem512 from '@/assets/brand/fia-emblem-512.webp';
import emblemMask from '@/assets/brand/fia-emblem-mask.png';

export function EmblemSeal({
  size = 'sm',
  className,
  alt = '西南财经大学金融投资协会会徽',
}: {
  size?: 'sm' | 'lg';
  className?: string;
  alt?: string;
}) {
  const dimension = size === 'sm' ? 160 : 512;

  return (
    <img
      src={size === 'sm' ? emblem160 : emblem512}
      alt={alt}
      width={dimension}
      height={dimension}
      // 大尺寸版只出现在首屏以下（加入我们），延迟加载
      loading={size === 'lg' ? 'lazy' : undefined}
      decoding='async'
      className={cn('rounded-full', className)}
    />
  );
}

export function EmblemWatermark({ className }: { className?: string }) {
  return (
    <div
      aria-hidden='true'
      className={cn('pointer-events-none select-none bg-wash', className)}
      style={{
        maskImage: `url(${emblemMask})`,
        WebkitMaskImage: `url(${emblemMask})`,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
    />
  );
}

export function WaveEdge({ className }: { className?: string }) {
  return (
    <svg
      viewBox='0 0 1440 120'
      preserveAspectRatio='none'
      aria-hidden='true'
      className={cn('block h-16 w-full sm:h-24', className)}
    >
      <path
        className='fill-flare-500/80'
        d='M0 64 C 320 8, 640 8, 960 48 S 1320 112, 1440 40 L1440 120 L0 120 Z'
      />
      <path
        className='fill-flare-700'
        d='M0 88 C 360 24, 720 24, 1040 72 S 1360 120, 1440 64 L1440 120 L0 120 Z'
      />
    </svg>
  );
}
