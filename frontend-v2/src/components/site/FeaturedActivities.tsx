/**
 * 「精品活动」——协会五项品牌赛事与常设活动。
 *
 * ## 为什么单独抽成组件
 *
 * 这五项的文本是**史实陈述**（创办年份、届数、参赛规模、主办方），
 * 与首页其它版块（会友去向、合作单位）的呈现逻辑完全不同：
 * 它是纯静态、有序、带编号的列表，不请求后端；配图是随站点打包的五幅单色版画。
 * 数据在 `featuredActivities.data.ts`，视图在这里——复用时只取数据即可。
 *
 * ## 版式：行式排版而不是卡片阵列
 *
 * 五项用「版画 + 编号/名称/定位 + 详述」的行式排版，而非五张卡片。
 * 原因：活动名长短悬殊（「模拟股票期货交易大赛」10 字 vs「名家讲座与财经沙龙」9 字），
 * 卡片阵列会让每张卡高度不一、留白参差；行式排版让文本自然流动，
 * 窄屏折行也不会破版。编号用表格数字并补零；行底色按策划案表格隔行交替。
 * 版画是近白底，靠 `mix-blend-multiply` 融进藕粉行底色。
 *
 * ## 底色为什么是白的
 *
 * 首页各版块靠「白 / 浅红」交替来划分节奏。本版块紧跟在同样有色的
 * 「活动回顾」之后，若也用浅红，两块有色区域会连成一大片，
 * 读者会误以为它们属于同一节。故此处保持白色，让节奏继续交替。
 * 但紧接着的「交流与合作」也是白色，两块白相邻会失去分界，
 * 因此本版块顶部加一条 `border-t` 发丝线作为视觉断点。
 *
 * ## 脚注
 *
 * 原稿在「模拟股票期货交易大赛」后带 [1] 角标，保留为**上标**，
 * 脚注正文集中在版块底部——而不是塞进卡片里，这样读者能一眼看到注在哪。
 */
import { cn } from '@/lib/utils';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';
import { FEATURED_ACTIVITIES, FEATURED_FOOTNOTES } from './featuredActivities.data';

export function FeaturedActivities() {
  return (
    <section className='relative border-t border-flare-200/70 py-20 sm:py-28'>
      <div className='mx-auto max-w-7xl px-4 sm:px-6'>
        <Reveal>
          <SectionHeading
            title='精品活动'
            subtitle='从赛事到日常，协会形成了五项延续多年的品牌活动。'
          />
        </Reveal>

        <ol className='mt-12 overflow-hidden rounded-lg border border-flare-200'>
          {FEATURED_ACTIVITIES.map((act, i) => (
            <Reveal
              as='li'
              key={act.title}
              delay={i * 60}
              className={cn(
                'grid grid-cols-[5.5rem_1fr] items-center gap-x-4 gap-y-4 px-4 py-5 sm:grid-cols-[8rem_1fr] sm:gap-x-6 sm:px-6 lg:grid-cols-[9.5rem_15rem_1fr] lg:gap-x-8 lg:px-8 lg:py-6',
                i > 0 && 'border-t border-flare-200/70',
                i % 2 === 1 ? 'bg-flare-50' : 'bg-white'
              )}
            >
              <img
                src={act.image}
                alt=''
                width={400}
                height={400}
                loading='lazy'
                decoding='async'
                className='h-[5.5rem] w-[5.5rem] mix-blend-multiply sm:row-span-2 sm:h-32 sm:w-32 lg:row-span-1 lg:h-36 lg:w-36'
              />

              <div className='min-w-0'>
                <p className='num text-sm text-flare-600'>{String(i + 1).padStart(2, '0')}</p>
                <h3 className='mt-1 font-serif text-xl font-bold leading-snug text-ink-900'>
                  {act.title}
                  {act.footnote ? (
                    <sup className='num ml-0.5 font-sans text-xs font-normal text-flare-700'>
                      [{act.footnote}]
                    </sup>
                  ) : null}
                </h3>
                <p className='mt-1.5 text-sm text-flare-700'>{act.tagline}</p>
              </div>

              <p className='col-span-2 text-[15px] leading-7 text-ink-600 sm:col-span-1 sm:col-start-2 lg:col-start-3'>
                {act.detail}
              </p>
            </Reveal>
          ))}
        </ol>

        {Object.keys(FEATURED_FOOTNOTES).length ? (
          <Reveal>
            <div className='mt-8 space-y-1.5'>
              {Object.entries(FEATURED_FOOTNOTES).map(([n, text]) => (
                <p key={n} className='text-xs leading-relaxed text-ink-500'>
                  <span className='num mr-1 text-flare-700'>[{n}]</span>
                  {text}
                </p>
              ))}
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}

export default FeaturedActivities;
