import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { Article } from '@/lib/types';
import { cn } from '@/lib/utils';
import { usePrefersReducedMotion } from '@/lib/useInView';
import { EmblemWatermark } from './Emblem';

const INTERVAL_MS = 7000;

const CONTROL_BUTTON =
  'inline-flex h-11 w-11 items-center justify-center rounded-md border border-ink-900/10 bg-white text-ink-700 transition-colors hover:border-flare-300 hover:text-flare-700';

const pad = (n: number) => String(n).padStart(2, '0');

interface HeroCarouselProps {
  items: Article[];
}

/**
 * 首页主视觉轮播（白底版）。
 *
 * ## 2026-09-27：删去背景配图
 *
 * 原先每一帧在文案后面压一张 `cover` 大图（交叉淡入 + Ken Burns 推近），
 * 再叠一层由白到透明的渐变保证黑字可读。现按需求**去掉所有背景图**，
 * 只保留文案层与框架（页码、切换、进度条），
 * 章节背景回归纯白，与上下的白色版块自然衔接。
 *
 * 随之删掉的两层：为配图服务的「白底可读性渐变」与「底部融入页面渐变」
 * —— 它们是**配图的辅助层**而非框架，没有配图后只剩装饰噪音。
 *
 * 文案层仍按当前下标重新挂载，从而重放逐条上浮的入场动效。
 *
 * ## 2026-11：策划案版式
 *
 * 背后那枚放大的浅粉团徽取自策划案末页的水印（CSS mask，不是配图）；
 * 右上角的杏色书签取自策划案封面，兼作页码。
 * 换片由进度条动画结束驱动：悬停、键盘聚焦、手动暂停时动画一起暂停，
 * 继续后进度与换片仍然同步；系统开启「减少动态效果」时不自动换片。
 */
export function HeroCarousel({ items }: HeroCarouselProps) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const count = items.length;
  const playing = count > 1 && !hovered && !focused && !userPaused && !reducedMotion;

  const go = useCallback(
    (next: number) => {
      if (count === 0) return;
      setIndex(((next % count) + count) % count);
    },
    [count]
  );

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  // 无轮播内容时：水印 + 标语兜底，不留白屏
  if (count === 0) {
    return (
      <section className='relative overflow-hidden bg-white' aria-label='首页主视觉'>
        <HeroWatermarks />
        <div className='relative mx-auto flex min-h-[78svh] max-w-7xl flex-col justify-center px-4 py-20 sm:px-6 lg:min-h-[calc(100svh-108px)]'>
          <div className='max-w-[40rem]'>
            <p className='text-base font-medium text-flare-700 sm:text-lg'>西南财经大学金融投资协会</p>
            <h1 className='mt-5 text-balance font-serif text-[2.5rem] font-bold leading-[1.15] text-ink-900 sm:text-6xl sm:leading-[1.12] lg:text-[4.5rem]'>
              以研究立身 · 以投资会友
            </h1>
            <p className='mt-6 text-sm text-ink-500'>
              首页轮播图待上传，可在「内容管理 → 内容条目 → 首页轮播」中添加。
            </p>
          </div>
        </div>
      </section>
    );
  }

  const active = items[Math.min(index, count - 1)];

  return (
    <section
      className='relative overflow-hidden bg-white'
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      aria-roledescription='轮播'
      aria-label='首页主视觉'
    >
      <HeroWatermarks />

      {/* 策划案封面的杏色书签，兼作页码 */}
      {count > 1 ? (
        <div
          aria-hidden
          className='absolute right-[7%] top-0 hidden w-12 flex-col items-center bg-gold-200 pb-3 pt-10 lg:flex'
        >
          <span className='num text-xl font-semibold leading-none text-flare-700'>{pad(index + 1)}</span>
          <span className='num mt-1.5 text-xs leading-none text-flare-700/70'>/ {pad(count)}</span>
        </div>
      ) : null}

      <div className='relative mx-auto flex min-h-[78svh] max-w-7xl flex-col justify-center px-4 py-20 sm:px-6 lg:min-h-[calc(100svh-108px)]'>
        {/* 文案层：换片时重新挂载以重放动效；自动轮播期间不朗读每次换片 */}
        <div key={active.id} className='max-w-[40rem]' aria-live={playing ? 'off' : 'polite'}>
          {active.subtitle ? (
            <p className='animate-rise text-base font-medium text-flare-700 sm:text-lg'>
              {active.subtitle}
            </p>
          ) : null}

          <h1
            className='animate-rise mt-5 text-balance font-serif text-[2.5rem] font-bold leading-[1.15] text-ink-900 sm:text-6xl sm:leading-[1.12] lg:text-[4.5rem]'
            style={{ animationDelay: '90ms' }}
          >
            {active.title}
          </h1>

          {active.summary ? (
            <p
              className='animate-rise mt-6 max-w-[34rem] text-base leading-8 text-ink-600 sm:text-[17px]'
              style={{ animationDelay: '190ms' }}
            >
              {active.summary}
            </p>
          ) : null}

          <div
            className='animate-rise mt-9 flex flex-wrap items-center gap-3'
            style={{ animationDelay: '290ms' }}
          >
            <HeroLink item={active} />
            <Link to='/news?tab=finance' className='btn-crimson-outline'>
              查看行情终端
            </Link>
          </div>
        </div>

        {count > 1 ? (
          <div className='mt-14 flex flex-wrap items-center gap-x-5 gap-y-2'>
            {/* 进度段：热区 44px 高，视觉条保持 3px */}
            <div className='flex items-center gap-2'>
              {items.map((item, i) => (
                <button
                  key={`dot-${item.id}`}
                  type='button'
                  onClick={() => go(i)}
                  aria-label={`第 ${i + 1} 张`}
                  aria-current={i === index}
                  className='group py-5'
                >
                  <span
                    className={cn(
                      'block h-[3px] overflow-hidden rounded-full bg-flare-200 transition-colors',
                      i === index ? 'w-14' : 'w-6 group-hover:bg-flare-300'
                    )}
                  >
                    <span
                      key={`fill-${index}-${i}`}
                      className={cn('block h-full bg-flare-700', i === index && 'animate-grow')}
                      style={{
                        animationDuration: `${INTERVAL_MS}ms`,
                        animationTimingFunction: 'linear',
                        animationPlayState: playing ? 'running' : 'paused',
                        transformOrigin: 'left',
                        transform: i === index ? undefined : 'scaleX(0)',
                      }}
                      onAnimationEnd={
                        i === index
                          ? () => {
                              if (playing) go(index + 1);
                            }
                          : undefined
                      }
                    />
                  </span>
                </button>
              ))}
            </div>

            <div className='flex items-center gap-2'>
              <button type='button' onClick={() => go(index - 1)} className={CONTROL_BUTTON} aria-label='上一张'>
                <ChevronLeft aria-hidden className='h-5 w-5' />
              </button>
              {!reducedMotion ? (
                <button
                  type='button'
                  onClick={() => setUserPaused((v) => !v)}
                  className={CONTROL_BUTTON}
                  aria-label='暂停自动播放'
                  aria-pressed={userPaused}
                >
                  {userPaused ? (
                    <Play aria-hidden className='h-4 w-4' />
                  ) : (
                    <Pause aria-hidden className='h-4 w-4' />
                  )}
                </button>
              ) : null}
              <button type='button' onClick={() => go(index + 1)} className={CONTROL_BUTTON} aria-label='下一张'>
                <ChevronRight aria-hidden className='h-5 w-5' />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** 策划案末页的放大水印：桌面贴右侧、被视口裁去一角；移动端退到右上角并减淡 */
function HeroWatermarks() {
  return (
    <>
      <EmblemWatermark className='absolute -right-[10%] top-1/2 hidden aspect-square h-[min(92vh,820px)] -translate-y-1/2 lg:block' />
      <EmblemWatermark className='absolute -right-1/3 -top-6 aspect-square w-[115vw] bg-wash/60 lg:hidden' />
    </>
  );
}

/** 主按钮：跟随 banner 的内链 / 外链目标 */
function HeroLink({ item }: { item: Article }) {
  const href = item.linkUrl || `/article/${item.id}`;
  const external = /^https?:\/\//.test(item.linkUrl);

  if (external) {
    return (
      <a href={href} target='_blank' rel='noreferrer' className='btn-crimson'>
        了解详情
      </a>
    );
  }
  return (
    <Link to={href} className='btn-crimson'>
      了解详情
    </Link>
  );
}

export default HeroCarousel;
