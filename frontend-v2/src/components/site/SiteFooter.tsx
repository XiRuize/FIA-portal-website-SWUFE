import { Link } from 'react-router-dom';
import { Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import { useContent } from '@/lib/store';
import { getSetting, getRawSetting } from '@/lib/siteConfig';
import { ADMIN_ENTRY, NAV_ITEMS } from './SiteHeader';
import { EmblemSeal, WaveEdge } from './Emblem';

/** 占位文案：信息尚未收集时统一展示，便于后续替换 */
const PENDING = '信息待补充';

interface ContactRowProps {
  icon: typeof Mail;
  label: string;
  value: string;
}

function ContactRow({ icon: Icon, label, value }: ContactRowProps) {
  const empty = !value.trim();
  return (
    <li className='flex items-start gap-3 text-sm'>
      <Icon className='mt-0.5 h-4 w-4 shrink-0 text-flare-600' />
      <span className='min-w-0'>
        <span className='text-ink-500'>{label}：</span>
        <span className={empty ? 'text-ink-500' : 'break-all text-ink-800'}>
          {empty ? PENDING : value}
        </span>
      </span>
    </li>
  );
}

/** 站点页脚：联系方式集中在此，未收集到的信息展示为占位 */
export function SiteFooter() {
  const { settings } = useContent();
  const siteName = getSetting(settings, 'site_name');
  const shortName = getSetting(settings, 'site_short_name');
  const slogan = getSetting(settings, 'site_slogan');
  const copyright = getSetting(settings, 'copyright');
  const joinUs = getSetting(settings, 'join_us');

  return (
    <footer className='relative border-t border-flare-200/70 bg-white'>
      <div className='mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.3fr_1fr_1fr]'>
        <div>
          <div className='flex items-center gap-3'>
            <EmblemSeal size='sm' alt='' className='h-14 w-14 shrink-0' />
            <div className='min-w-0'>
              <h3 className='font-serif text-xl font-bold text-ink-900'>{shortName}</h3>
              <p className='text-sm text-ink-500'>{siteName}</p>
            </div>
          </div>
          <p className='mt-5 font-serif text-base text-flare-700'>
            {slogan}
          </p>
          <p className='mt-3 max-w-sm text-sm leading-7 text-ink-600'>{joinUs}</p>
        </div>

        <div>
          <h4 className='flex items-center gap-2 font-serif text-base font-bold text-ink-900'>
            <span className='h-4 w-[3px] rounded-sm bg-flare-700' />
            联系方式
          </h4>
          <ul className='mt-4 space-y-3'>
            <ContactRow
              icon={MapPin}
              label='地址'
              value={getRawSetting(settings, 'contact_address')}
            />
            <ContactRow
              icon={Mail}
              label='邮箱'
              value={getRawSetting(settings, 'contact_email')}
            />
            <ContactRow
              icon={Phone}
              label='电话'
              value={getRawSetting(settings, 'contact_phone')}
            />
            <ContactRow
              icon={MessageSquare}
              label='公众号'
              value={getRawSetting(settings, 'contact_wechat')}
            />
            <ContactRow
              icon={MessageSquare}
              label='其他'
              value={getRawSetting(settings, 'contact_extra')}
            />
          </ul>
          <p className='mt-4 text-xs text-ink-500'>
            联系方式待社团确认后补充，可在内容管理中直接编辑。
          </p>
        </div>

        <div>
          <h4 className='flex items-center gap-2 font-serif text-base font-bold text-ink-900'>
            <span className='h-4 w-[3px] rounded-sm bg-flare-700' />
            快速导航
          </h4>
          <ul className='mt-4 grid grid-cols-2 gap-2'>
            {[...NAV_ITEMS, { ...ADMIN_ENTRY, end: false }].map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className='text-[15px] text-ink-700 transition-colors hover:text-flare-700 hover:underline hover:underline-offset-4'
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <WaveEdge />
      <div className='bg-flare-700'>
        <div className='mx-auto flex max-w-7xl flex-col gap-2 px-4 pb-8 pt-2 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:px-6'>
          <span className='text-flare-100'>{copyright}</span>
          <span className='text-flare-200'>
            本站为协会官网 Demo 版本，内容持续完善中。
          </span>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
