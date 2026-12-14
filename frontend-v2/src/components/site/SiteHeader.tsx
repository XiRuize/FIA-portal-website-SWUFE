import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Activity, ChevronRight, UserRound, Menu, Settings, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useContent } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { getSetting } from '@/lib/siteConfig';
import { EmblemSeal } from './Emblem';
import { SiteSearch } from './SiteSearch';
import { FrontendSwitch } from './FrontendSwitch';

/**
 * 导航项。
 *
 * `requires` 字段声明进入该项需要的权限：
 * - 无 `requires`：公开；
 * - 有 `requires`：仅在满足时渲染。
 *
 * ⚠️「社团成员产出」**刻意不加 `requires`**，两种做法要分清：
 * - 隐藏入口（`requires`）＝ 访客根本看不到，也就无从知道该功能存在、该找谁申请；
 * - 门禁入口（当前做法）＝ 访客看得到、点得动，被 `RequireAuth` 引导到登录页，
 *   在登录页读到「仅限有权限账号浏览 + 申请邮箱」。
 * 需求要的是后者：入口必须存在，权限判定发生在点击之后。
 *
 * 隐藏入口只是体验优化，不是安全措施 —— 真正的隔离在后端。
 */
export const NAV_ITEMS: Array<{
  to: string;
  label: string;
  end?: boolean;
  requires?: string[];
}> = [
  { to: '/', label: '首页', end: true },
  { to: '/history', label: '历史沿革' },
  { to: '/resources', label: '资料与数据' },
  // 门禁入口：可见 + 点击后由路由守卫引导登录，而非直接隐藏
  { to: '/productions', label: '社团成员产出' },
  { to: '/news', label: '新闻与资讯' },
];

/**
 * 「栏目与网站管理」入口的路径与标签。
 *
 * 单独导出是因为**页脚（`SiteFooter`）也要用同一个入口** ——
 * 早先页脚自己硬编码了 `{ to: '/admin', label: '内容管理' }`，
 * 于是同一个入口在页头和页脚有两个名字。把标签收敛到一处。
 */
export const ADMIN_ENTRY = { to: '/admin', label: '栏目与网站管理' } as const;

/**
 * 主导航末尾的「栏目与网站管理 与 登录」。
 *
 * ## 为什么它不隐藏
 *
 * 这一项**对所有访客可见**，包括未登录的人。理由与「社团成员产出」相同：
 * 一个看不见的入口等于不存在 —— 申请人无从知道该功能，也就不会去申请权限。
 * 因此这里刻意不做 `canAdmin` 判断，把「有没有权限」的判定留给 `/admin`
 * 页面本身（无权限时由 `RequireAuth` 渲染「没有权限，请登录管理员账号」）。
 *
 * ## 三种登录态下的呈现
 *
 * - 未登录：`栏目与网站管理` 与 `登录` 两个入口，中间以「与」相连；
 * - VPN 已识别：`栏目与网站管理` + 角色徽标 + `退出`（此时不再需要「登录」）；
 * - VPN 已识别但无管理权限：入口仍在，点进去看到的是「权限不足」页而不是报错。
 *
 * @param variant `desktop` 走横向导航样式，`mobile` 走抽屉的整行卡片样式
 */
function AdminEntryNav({ variant }: { variant: 'desktop' | 'mobile' }) {
 const { status, account, logout } = useAuth();
 const navigate = useNavigate();
 const signedIn = status === 'authenticated';
 return <div className={variant === 'mobile' ? 'flex flex-col gap-1 py-2' : 'flex shrink-0 items-center gap-1 px-2'}>
  <NavLink
   to='/admin'
   className={({ isActive }) =>
    cn(
     'inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-md px-2 text-sm transition-colors',
     isActive ? 'text-flare-700' : 'text-ink-700 hover:text-flare-700'
    )
   }
  >
   <Settings aria-hidden='true' className='h-4 w-4 shrink-0' />栏目与网站管理
  </NavLink>
  <NavLink
   to={signedIn ? '/account' : '/login'}
   className={({ isActive }) =>
    cn(
     'inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-md px-2 text-sm transition-colors',
     isActive ? 'text-flare-700' : 'text-ink-700 hover:text-flare-700'
    )
   }
  >
   <span className='flex h-8 w-8 items-center justify-center rounded-full border border-flare-200 bg-flare-50'>
    <UserRound aria-hidden='true' className='h-4 w-4 text-ink-500' />
   </span>
   {signedIn ? account?.displayName || '我的账号' : '登录'}
  </NavLink>
  {signedIn ? (
   <button
    type='button'
    onClick={() => { void logout().then(() => navigate('/', { replace: true })); }}
    className='inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-2 text-sm text-ink-600 transition-colors hover:text-flare-700'
   >
    退出
   </button>
  ) : null}
 </div>;
}

/** 站点页头：策划案色带、品牌区、主导航与移动端抽屉 */
export function SiteHeader() {
  const { settings } = useContent();
  const { status: authStatus, capabilities } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const siteName = getSetting(settings, 'site_name');
  const shortName = getSetting(settings, 'site_short_name');

  /** 访问者是否能看见受保护入口（仅 `内容管理` 这类纯后台入口仍走隐藏策略） */
  const canSee = (requires?: string[]) =>
    !requires || requires.every((c) => capabilities.includes(c));

  const visibleNav = NAV_ITEMS.filter((item) => canSee(item.requires));
  const signedIn = authStatus === 'authenticated';

  // 路由切换后自动收起移动端菜单
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // 滚动后给吸顶页头加一道投影，高度保持不变
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // 抽屉打开时锁定页面滚动
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <div className='h-9 bg-flare-700 text-flare-50'>
        <div className='mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6'>
          {/* 策划案每页页眉的英文会名：全站唯一一处大写宽字距，属于品牌标记而非标签 */}
          <p className='truncate font-serif text-[11px] font-bold uppercase tracking-[0.22em] sm:text-xs sm:tracking-[0.3em]'>
            Financial Investment Association
          </p>
          <div className='hidden shrink-0 items-center gap-3 text-xs sm:flex'>
            <Link
              to='/news?tab=finance'
              className='inline-flex items-center gap-1.5 text-flare-50/85 transition-colors hover:text-flare-50 hover:underline hover:underline-offset-4'
            >
              <Activity aria-hidden='true' className='h-3.5 w-3.5' />
              行情看板
            </Link>
            <span aria-hidden='true' className='h-3 w-px bg-flare-50/30' />
            <span>西南财经大学</span>
            {signedIn ? (
              <>
                <span aria-hidden='true' className='h-3 w-px bg-flare-50/30' />
                <span>已登录</span>
              </>
            ) : null}
            <span aria-hidden='true' className='h-3 w-px bg-flare-50/30' />
            <FrontendSwitch variant='topbar' className='text-flare-50/85 hover:text-flare-50 hover:underline hover:underline-offset-4' />
          </div>
        </div>
      </div>

      <header
        className={cn(
          'sticky top-0 z-50 border-b border-flare-200/70 bg-white',
          scrolled && 'shadow-[0_8px_24px_-20px_rgba(58,14,14,0.35)]'
        )}
      >
        <div className='mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px]'>
          <Link to='/' className='group flex shrink-0 items-center gap-3'>
            <EmblemSeal size='sm' alt='' className='h-11 w-11 shrink-0' />
            <span className='min-w-0'>
              <span className='block whitespace-nowrap font-serif text-lg font-bold leading-tight text-ink-900 transition-colors group-hover:text-flare-700'>
                {shortName}
              </span>
              <span className='hidden whitespace-nowrap text-xs text-ink-500 sm:block'>
                {siteName}
              </span>
            </span>
          </Link>

          <nav className='hidden shrink-0 items-center gap-0.5 lg:flex'>
            {visibleNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'group relative inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-md px-2.5 text-[15px] font-medium transition-colors xl:px-3',
                    isActive
                      ? 'text-flare-700'
                      : 'text-ink-700 hover:text-flare-700'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    <span
                      aria-hidden
                      className={cn(
                        'absolute inset-x-3 -bottom-0.5 h-0.5 origin-left bg-flare-700 transition-transform duration-300 ease-smooth',
                        isActive
                          ? 'scale-x-100'
                          : 'scale-x-0 group-hover:scale-x-100'
                      )}
                    />
                  </>
                )}
              </NavLink>
            ))}

            <span aria-hidden='true' className='mx-1 h-4 w-px shrink-0 bg-ink-900/15' />
            <AdminEntryNav variant='desktop' />
          </nav>

          <div className='flex shrink-0 items-center gap-2'>
            <SiteSearch />

            <button
              type='button'
              onClick={() => setOpen((v) => !v)}
              className='inline-flex h-11 w-11 items-center justify-center rounded-md border border-ink-900/10 bg-white text-ink-700 transition-colors hover:bg-flare-50 lg:hidden'
              aria-label={open ? '关闭菜单' : '打开菜单'}
              aria-expanded={open}
            >
              {open ? <X aria-hidden='true' className='h-5 w-5' /> : <Menu aria-hidden='true' className='h-5 w-5' />}
            </button>
          </div>
        </div>

        {/* 移动端抽屉：挂在吸顶页头底边（top-full），不再写死像素偏移 */}
        <div
          className={cn(
            'absolute inset-x-0 top-full z-40 overflow-y-auto border-b border-flare-200 bg-white transition-all duration-300 ease-smooth lg:hidden',
            open
              ? 'pointer-events-auto max-h-[calc(100svh-6.25rem)] opacity-100'
              : 'pointer-events-none max-h-0 opacity-0'
          )}
        >
          <nav className='mx-auto max-w-7xl px-4 sm:px-6'>
            {visibleNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center justify-between border-b border-flare-100 py-3.5 pl-4 pr-2 text-[15px] font-medium transition-colors',
                    isActive
                      ? 'bg-flare-50 text-flare-700 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-flare-700'
                      : 'text-ink-700 hover:bg-flare-50 hover:text-flare-700'
                  )
                }
              >
                {item.label}
                <ChevronRight aria-hidden='true' className='h-4 w-4 text-ink-400' />
              </NavLink>
            ))}

            <div className='py-2'>
              <FrontendSwitch variant='drawer' className='mb-1' />
              <AdminEntryNav variant='mobile' />
            </div>
          </nav>
        </div>
      </header>
    </>
  );
}

export default SiteHeader;
