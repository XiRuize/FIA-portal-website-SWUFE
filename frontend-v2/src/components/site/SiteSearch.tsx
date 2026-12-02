import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CandlestickChart,
  CornerDownLeft,
  FileText,
  Loader2,
  Newspaper,
  Search,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useContent } from '@/lib/store';
import {
  runSiteSearch,
  SEARCH_GROUP_META,
  type SearchGroup,
  type SearchHit,
} from '@/lib/siteSearch';

/** 每个分组前面的小图标：让「股票 / 文件 / 内容」一眼可分 */
const GROUP_ICON: Record<SearchGroup, typeof Search> = {
  stock: CandlestickChart,
  file: FileText,
  content: Newspaper,
};

/** 分组展示顺序 */
const GROUP_ORDER: SearchGroup[] = ['stock', 'file', 'content'];

/**
 * 页头全局搜索。
 *
 * 一个输入框同时查三类目标：股票 K 线、资料与文件、站内内容。
 * 交互参照命令面板（⌘K / Ctrl+K 唤起，↑↓ 选择，Enter 打开，Esc 关闭），
 * 但**不引入任何第三方组件**，保持与站内其他控件一致的写法。
 *
 * 移动端：页头只留一个放大镜按钮，点开在顶部弹出搜索面板。
 */
export function SiteSearch() {
  const { articles } = useContent();
  const navigate = useNavigate();

  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  /** 请求序号：丢弃「先发后到」的过期搜索结果 */
  const seqRef = useRef(0);

  const close = useCallback(() => {
    setOpen(false);
    setActive(0);
  }, []);

  /** 打开面板并聚焦输入框（移动端聚焦面板里的输入框） */
  const openPanel = useCallback(() => {
    setOpen(true);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      mobileInputRef.current?.focus();
    });
  }, []);

  // —— 搜索：220ms 防抖，避免边打边发请求 ——
  useEffect(() => {
    const keyword = q.trim();
    if (!keyword) {
      setHits([]);
      setErrors([]);
      setLoading(false);
      return;
    }

    const seq = ++seqRef.current;
    setLoading(true);
    const timer = window.setTimeout(() => {
      void runSiteSearch(keyword, articles).then((outcome) => {
        if (seqRef.current !== seq) return;
        setHits(outcome.hits);
        setErrors(outcome.errors);
        setLoading(false);
        setActive(0);
      });
    }, 220);

    return () => window.clearTimeout(timer);
  }, [q, articles]);

  // —— 快捷键：⌘K / Ctrl+K 唤起 ——
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openPanel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openPanel]);

  // —— 点击外部关闭 ——
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        // 面板是 fixed 定位，DOM 上仍在外层容器内；这里只处理「点空白处收起」
        const target = event.target as HTMLElement | null;
        if (target?.closest('[data-site-search-panel]')) return;
        close();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open, close]);

  const go = useCallback(
    (hit: SearchHit) => {
      navigate(hit.to);
      close();
      setQ('');
      inputRef.current?.blur();
      mobileInputRef.current?.blur();
    },
    [navigate, close]
  );

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (!hits.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => (index + 1) % hits.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => (index - 1 + hits.length) % hits.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const hit = hits[active];
      if (hit) go(hit);
    }
  };

  /** 当前输入是否已经产生过结果（用于区分「初始提示」与「查无结果」） */
  const keyword = q.trim();
  const hasSearched = Boolean(keyword) && !loading;

  /** 构建「分组 → 条目」的渲染序列，同时保留全局下标以支持键盘上下选择 */
  const rows = useMemo(() => {
    const list: Array<{ type: 'header'; group: SearchGroup } | { type: 'hit'; hit: SearchHit; index: number }> = [];
    let index = 0;
    for (const group of GROUP_ORDER) {
      const items = hits.filter((hit) => hit.group === group);
      if (!items.length) continue;
      list.push({ type: 'header', group });
      for (const hit of items) {
        list.push({ type: 'hit', hit, index });
        index += 1;
      }
    }
    return list;
  }, [hits]);

  return (
    <div ref={wrapperRef} className='relative'>
      {/* 宽屏：常驻搜索框；窄屏收成放大镜，避免挤占导航 */}
      <div className='relative hidden xl:block'>
        <Search
          aria-hidden
          className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400'
        />
        <input
          ref={inputRef}
          type='search'
          value={q}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQ(event.target.value);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder='搜索资料 / 文件 / 股票'
          aria-label='站内搜索'
          className='h-9 w-52 rounded-lg border border-ink-900/10 bg-white pl-9 pr-14 text-sm text-ink-800 placeholder:text-ink-400 transition-colors focus:border-flare-300 focus:outline-none focus:ring-2 focus:ring-flare-100 xl:w-64'
        />
        {q ? (
          <button
            type='button'
            onClick={() => {
              setQ('');
              inputRef.current?.focus();
            }}
            aria-label='清空搜索'
            className='absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 transition-colors hover:text-ink-700'
          >
            <X className='h-3.5 w-3.5' />
          </button>
        ) : (
          <kbd className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-ink-900/10 bg-ink-50 px-1.5 py-0.5 text-[10px] text-ink-400'>
            ⌘K
          </kbd>
        )}
      </div>

      {/* 移动端：放大镜按钮 */}
      <button
        type='button'
        onClick={openPanel}
        aria-label='站内搜索'
        className='inline-flex h-10 w-10 items-center justify-center rounded-lg border border-ink-900/10 bg-white text-ink-700 transition-colors hover:bg-ink-50 xl:hidden'
      >
        <Search className='h-4 w-4' />
      </button>

      {open ? (
        <>
          {/* 移动端遮罩：点空白收起 */}
          <div
            aria-hidden
            className='fixed inset-0 z-40 bg-ink-950/20 backdrop-blur-[1px] lg:hidden'
            onClick={close}
          />

          <div
            data-site-search-panel
            role='dialog'
            aria-label='站内搜索结果'
            className='fixed inset-x-3 top-[6rem] z-50 overflow-hidden rounded-lg border border-flare-200 bg-white shadow-[0_24px_60px_-24px_rgba(58,14,14,0.35)] lg:absolute lg:inset-x-auto lg:right-0 lg:top-full lg:mt-2 lg:w-[30rem]'
          >
            {/* 移动端面板内自带输入框 */}
            <div className='flex items-center gap-2 border-b border-ink-900/[0.07] px-3 py-2 xl:hidden'>
              <Search aria-hidden className='h-4 w-4 text-ink-400' />
              <input
                ref={mobileInputRef}
                type='search'
                value={q}
                onChange={(event) => setQ(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder='搜索资料 / 文件 / 股票'
                aria-label='站内搜索'
                className='h-9 min-w-0 flex-1 bg-transparent text-sm text-ink-800 placeholder:text-ink-400 focus:outline-none'
              />
              <button
                type='button'
                onClick={close}
                aria-label='关闭搜索'
                className='rounded p-1 text-ink-400 transition-colors hover:text-ink-700'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            <div className='max-h-[60vh] overflow-y-auto py-1 xl:max-h-[24rem]'>
              {loading ? (
                <p className='flex items-center gap-2 px-4 py-6 text-sm text-ink-500'>
                  <Loader2 className='h-4 w-4 animate-spin' />
                  正在检索…
                </p>
              ) : rows.length ? (
                rows.map((row) =>
                  row.type === 'header' ? (
                    <p
                      key={`header-${row.group}`}
                      className='px-3 pb-1 pt-2 font-serif text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400'
                    >
                      {SEARCH_GROUP_META[row.group].label}
                    </p>
                  ) : (
                    <SearchRow
                      key={row.hit.key}
                      hit={row.hit}
                      active={row.index === active}
                      onHover={() => setActive(row.index)}
                      onPick={() => go(row.hit)}
                    />
                  )
                )
              ) : hasSearched ? (
                <div className='px-4 py-6'>
                  <p className='text-sm text-ink-600'>
                    没有找到与「{keyword}」相关的内容
                  </p>
                  <p className='mt-1 text-xs text-ink-400'>
                    可以试试股票名称 / 代码，或资料的文件名关键词。
                  </p>
                </div>
              ) : (
                <div className='px-4 py-6'>
                  <p className='text-sm text-ink-600'>搜索资料、文件或某只股票的 K 线</p>
                  <p className='mt-1 text-xs text-ink-400'>
                    支持股票名称、拼音简写、6 位代码，以及资料与文件标题。
                  </p>
                </div>
              )}

              {errors.length ? (
                <div className='mx-3 mb-2 mt-1 rounded-lg bg-gold-50 px-3 py-2 text-[11px] leading-relaxed text-gold-700'>
                  {errors.join('；')}
                </div>
              ) : null}
            </div>

            <div className='hidden items-center justify-between border-t border-ink-900/[0.07] px-3 py-2 text-[11px] text-ink-400 xl:flex'>
              <span className='flex items-center gap-3'>
                <span>↑↓ 选择</span>
                <span className='flex items-center gap-1'>
                  <CornerDownLeft className='h-3 w-3' />
                  打开
                </span>
                <span>Esc 关闭</span>
              </span>
              <span>{loading ? '检索中…' : `共 ${hits.length} 条结果`}</span>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** 单条结果：图标 + 主标题 + 补充说明 */
function SearchRow({
  hit,
  active,
  onHover,
  onPick,
}: {
  hit: SearchHit;
  active: boolean;
  onHover: () => void;
  onPick: () => void;
}) {
  const Icon = GROUP_ICON[hit.group];
  return (
    <button
      type='button'
      onMouseEnter={onHover}
      onClick={onPick}
      className={cn(
        'flex w-full items-start gap-3 px-3 py-2 text-left transition-colors',
        active ? 'bg-flare-50' : 'hover:bg-ink-50'
      )}
    >
      <Icon
        aria-hidden
        className={cn('mt-0.5 h-4 w-4 shrink-0', active ? 'text-flare-500' : 'text-ink-400')}
      />
      <span className='min-w-0 flex-1'>
        <span className='block truncate text-sm text-ink-900'>{hit.title}</span>
        <span className='mt-0.5 block truncate text-xs text-ink-400'>{hit.subtitle}</span>
      </span>
      {active ? <CornerDownLeft className='mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-300' /> : null}
    </button>
  );
}

export default SiteSearch;
