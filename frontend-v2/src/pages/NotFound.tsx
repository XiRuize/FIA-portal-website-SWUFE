import { Link } from 'react-router-dom';
import { NAV_ITEMS } from '@/components/site/SiteHeader';
import { EmblemWatermark } from '@/components/site/Emblem';

/** 404 页面 */
function NotFound() {
  return (
    <div className='relative flex min-h-[70vh] items-center justify-center overflow-hidden px-4 py-20'>
      <EmblemWatermark className='absolute left-1/2 top-1/2 aspect-square w-[min(92vw,640px)] -translate-x-1/2 -translate-y-1/2 bg-wash/70' />
      <div className='relative max-w-md text-center'>
        <p className='num text-7xl font-semibold text-flare-700 sm:text-8xl'>404</p>
        <h1 className='mt-5 font-serif text-2xl font-bold text-ink-900'>页面不存在</h1>
        <p className='mt-3 text-[15px] leading-relaxed text-ink-600'>
          您访问的页面可能已被移动或删除，试试从下面的栏目重新进入。
        </p>
        <div className='mt-7 flex flex-wrap items-center justify-center gap-2'>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className='inline-flex h-10 items-center rounded-md border border-ink-900/10 bg-white px-3.5 text-sm text-ink-700 transition-colors hover:border-flare-300 hover:text-flare-700'
            >
              {item.label}
            </Link>
          ))}
        </div>
        <Link to='/' className='btn-crimson mt-9'>
          返回首页
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
