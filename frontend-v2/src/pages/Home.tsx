import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, LineChart, Target, Users } from 'lucide-react';
import { useContent } from '@/lib/store';
import { getSetting, parseStats } from '@/lib/siteConfig';
import { cn } from '@/lib/utils';
import HeroCarousel from '@/components/site/HeroCarousel';
import MarketStrip from '@/components/site/MarketStrip';
import ScrollManifesto from '@/components/site/ScrollManifesto';
import SectionHeading from '@/components/site/SectionHeading';
import Reveal from '@/components/site/Reveal';
import CountUp from '@/components/site/CountUp';
import FeaturedActivities from '@/components/site/FeaturedActivities';
import ExchangeCooperation from '@/components/site/ExchangeCooperation';
import PartnerLogos from '@/components/site/PartnerLogos';
import { EmblemSeal } from '@/components/site/Emblem';

const HIGHLIGHTS = [
  {
    icon: LineChart,
    title: '行业与公司研究',
    text: '研究部定期产出行业深度与公司研究，覆盖消费、医药、新能源等方向。',
  },
  {
    icon: BookOpen,
    title: '资料与数据共享',
    text: '课程讲义、数据集、电子书与研报 Excel 模板统一整理，成员可随时取用。',
  },
  {
    icon: Target,
    title: '模拟投资赛事',
    text: '年度校园模拟投资大赛，用实盘模拟检验策略，由业界校友评审。',
  },
  {
    icon: Users,
    title: '同伴学习社区',
    text: '读书会、组会与内训常态化，和一群同样对市场好奇的人一起成长。',
  },
];

/**
 * 首页。
 *
 * ## 版块顺序（2026-09-27 调整）
 *
 * 主视觉 → 行情条 → **滚动蒙版章节** → 协会介绍 → 精品活动 →
 * 校内外交流与合作 → 新闻与资讯 → 合作单位与会员去向 → 加入我们
 *
 * 本次删除了「活动回顾」与「组织架构」两个版块。删完后要留意**底色节奏**：
 * 邻接关系变成了「精品活动（白）→ 交流与合作（白）→ 新闻与资讯（浅红）」，
 * 因此 `ExchangeCooperation` 必须保持白色，否则会与新闻版块**双红相贴**。
 */
export function Home() {
  const { articles, settings } = useContent();

  const banners = useMemo(
    () => articles.filter((a) => a.category === 'banner'),
    [articles]
  );
  const news = useMemo(
    () => articles.filter((a) => a.category === 'news').slice(0, 4),
    [articles]
  );
  const stats = useMemo(
    () => parseStats(settings.about_stats ?? ''),
    [settings.about_stats]
  );

  return (
    <div>
      <HeroCarousel items={banners} />
      <MarketStrip />

      {/* 滚动蒙版章节：协会精神「领先、卓越、先进」→ 社团荣誉「全国百佳社团」 */}
      <ScrollManifesto />

      {/* 协会介绍 */}
      <section className='relative py-20 sm:py-28'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6'>
          <div className='grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-16'>
            <Reveal>
              <SectionHeading
                title={getSetting(settings, 'about_title', '关于协会')}
                subtitle={getSetting(settings, 'site_slogan')}
              />
              <div className='max-w-[38em] space-y-4 text-base leading-8 text-ink-700'>
                {getSetting(settings, 'about_content')
                  .split('\n')
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
              </div>

              <Link
                to='/history'
                className='mt-9 inline-flex h-11 items-center rounded-md border border-flare-700/35 px-5 text-[15px] font-medium text-flare-700 transition-colors hover:border-flare-700 hover:bg-flare-50'
              >
                查看协会历史沿革
              </Link>
            </Reveal>

            {/* 特色板块：策划案表格式的四格，格线即 1px 间隙露出的藕粉底 */}
            <Reveal delay={90}>
              <div className='grid gap-px overflow-hidden rounded-lg border border-flare-200 bg-flare-200 sm:grid-cols-2'>
                {HIGHLIGHTS.map((item) => (
                  <div key={item.title} className='bg-white p-6'>
                    <item.icon aria-hidden className='h-6 w-6 text-flare-700' />
                    <h3 className='mt-4 font-serif text-lg font-bold text-ink-900'>
                      {item.title}
                    </h3>
                    <p className='mt-2 text-[15px] leading-7 text-ink-600'>{item.text}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          {/*
            数据条：**通栏**，不再挤在左栏里。
            原先它跟在左栏正文之后，左栏明显高于右栏的卡片组，
            于是右栏下方空出一大块。提到通栏后由它收尾整节，
            高度与字号也一并放大，读数更清楚。
            版式取策划案的表格：鲑粉表头写指标名，白格写数值。
          */}
          {stats.length ? (
            <Reveal delay={120}>
              <dl className='mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-flare-300 bg-flare-200 sm:mt-16 sm:grid-cols-4'>
                {stats.map((s) => (
                  <div key={s.label} className='flex flex-col'>
                    <dt className='bg-flare-400 px-4 py-2.5 text-center text-sm font-medium text-ink-900'>
                      {s.label}
                    </dt>
                    <dd className='flex-1 bg-white px-4 py-7 text-center'>
                      <CountUp
                        value={s.value}
                        className='text-4xl font-semibold text-flare-700 lg:text-5xl'
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          ) : null}
        </div>
      </section>

      {/* 精品活动：五大赛事与常设活动（静态内容，无需请求后端） */}
      <FeaturedActivities />

      {/* 校内外交流与合作 */}
      <ExchangeCooperation />

      {/* 新闻与资讯 */}
      <section className='relative border-y border-flare-200/60 bg-flare-50 py-20 sm:py-28'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6'>
          <Reveal>
            <SectionHeading
              title='新闻与资讯'
              subtitle='社团记事与财经时事，了解协会动态与市场观察。'
              action={
                <Link
                  to='/news'
                  className='text-[15px] font-medium text-flare-700 underline-offset-4 hover:underline'
                >
                  进入资讯中心
                </Link>
              }
            />
          </Reveal>

          {news.length ? (
            <div
              className={cn(
                'grid gap-4 sm:grid-cols-2',
                news.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
              )}
            >
              {news.map((n, i) => (
                <Reveal key={n.id} delay={i * 90} className='h-full'>
                  <Link
                    to={`/article/${n.id}`}
                    className='group flex h-full flex-col rounded-lg border border-flare-200/80 bg-white p-5 transition-colors hover:border-flare-400'
                  >
                    <p className='num text-[13px] text-flare-700'>{n.eventDate || '—'}</p>
                    <h3 className='mt-3 line-clamp-2 text-base font-semibold leading-snug text-ink-900 transition-colors group-hover:text-flare-700'>
                      {n.title}
                    </h3>
                    <p className='mt-2 line-clamp-3 text-sm leading-6 text-ink-600'>
                      {n.summary}
                    </p>
                    <span className='mt-auto pt-4 text-[13px] font-medium text-flare-700'>
                      阅读全文
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          ) : (
            <p className='text-[15px] text-ink-500'>资讯内容待补充。</p>
          )}
        </div>
      </section>

      {/* 合作单位与会员去向：多行 logo 网格 + 逐行轮动 */}
      <PartnerLogos />

      {/* 加入我们：左文右徽，团徽外再套一圈细线，像一枚盖好的印 */}
      <section className='relative py-20 sm:py-28'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6'>
          <Reveal>
            <div className='rounded-xl border border-flare-200 bg-flare-50 px-6 py-12 sm:px-12 sm:py-16 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16'>
              <div>
                <h2 className='font-serif text-3xl font-bold text-ink-900 sm:text-4xl'>
                  加入我们
                </h2>
                <p className='mt-5 max-w-2xl text-base leading-8 text-ink-700'>
                  {getSetting(settings, 'join_us')}
                </p>
                <div className='mt-8 flex flex-wrap items-center gap-3'>
                  <Link to='/news' className='btn-crimson'>
                    了解协会动态
                  </Link>
                  <Link to='/resources' className='btn-crimson-outline'>
                    浏览学习资料
                  </Link>
                </div>
                <p className='mt-6 text-[13px] text-ink-500'>
                  招新信息与联系方式待社团确认后发布，也可先在页脚查看联系方式占位。
                </p>
              </div>
              <EmblemSeal
                size='lg'
                className='mt-10 h-44 w-44 ring-1 ring-flare-200 ring-offset-8 ring-offset-flare-50 sm:h-56 sm:w-56 lg:mt-0'
              />
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

export default Home;
