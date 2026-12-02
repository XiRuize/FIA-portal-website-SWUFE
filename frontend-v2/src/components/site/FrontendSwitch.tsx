import { ArrowUpRight, Palette } from 'lucide-react';
import { cn } from '@/lib/utils';
import { OTHER_FRONTEND, switchFrontendHref } from '@/lib/frontendSwitch';

/**
 * 「切换到另一套前端」的入口。
 *
 * 两套前端各有独立入口（`/` 与 `/v2/`），共用同一个后端与登录态，
 * 所以这里就是一个普通的整页跳转 —— 不经过 React Router。
 *
 * 三个位置复用同一个组件：
 * - `topbar`：页头最上方细条里的文字链（桌面端）
 * - `pill`：主标题栏里的描边按钮（空间宽裕时用）
 * - `drawer`：移动端抽屉里的整行入口
 */
export function FrontendSwitch({
  variant = 'topbar',
  className,
}: {
  variant?: 'topbar' | 'pill' | 'drawer';
  className?: string;
}) {
  const href = switchFrontendHref();
  const { label, hint } = OTHER_FRONTEND;

  if (variant === 'drawer') {
    return (
      <a
        href={href}
        className={cn(
          'flex items-center justify-between rounded-xl border border-ink-900/[0.07] bg-white px-4 py-3 text-sm font-medium text-ink-700 transition-colors hover:border-flare-200 hover:bg-flare-50 hover:text-flare-700',
          className
        )}
      >
        <span className='inline-flex items-center gap-2'>
          <Palette className='h-4 w-4 opacity-60' />
          切换到{label}
        </span>
        <ArrowUpRight className='h-4 w-4 opacity-40' />
      </a>
    );
  }

  if (variant === 'pill') {
    return (
      <a
        href={href}
        title={hint}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border border-flare-200 bg-flare-50 px-3 py-2 text-xs font-medium text-flare-700 transition-all duration-300 hover:border-flare-300 hover:bg-flare-100',
          className
        )}
      >
        <Palette className='h-3.5 w-3.5' />
        {label}
      </a>
    );
  }

  return (
    <a
      href={href}
      title={hint}
      className={cn(
        'inline-flex items-center gap-1.5 text-ink-500 transition-colors hover:text-flare-600',
        className
      )}
    >
      <Palette className='h-3 w-3' />
      切换到{label}
      <ArrowUpRight className='h-3 w-3' />
    </a>
  );
}

export default FrontendSwitch;
