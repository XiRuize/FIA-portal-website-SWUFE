/**
 * 成员自助注册（账号 = 邮箱）。
 *
 * 连上 VPN 的成员可以自己填邮箱 + 密码 + 昵称；后端立即建号并发送一封
 * 包含「登录地址 / 账号 / 密码」的邮件。注册成功即自动登录。
 */
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Loader2, UserPlus } from 'lucide-react';
import PageHero from '@/components/site/PageHero';
import { ApiError, authApi } from '@/lib/backendApi';
import { useAuth } from '@/lib/auth';

function explain(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case 'INVALID_EMAIL':
        return '请填写有效的邮箱地址。';
      case 'WEAK_PASSWORD':
        return err.message || '密码至少 8 位，且不能是常见密码。';
      case 'USERNAME_TAKEN':
        return '该邮箱已经注册过，请直接登录；忘记口令可联系协会负责人。';
      case 'TOO_MANY_REQUESTS':
        return '提交过于频繁，请稍后再试。';
      case 'NETWORK_ERROR':
        return '无法连接后端服务，请确认已连接 VPN 并稍后重试。';
      default:
        return err.message || '注册失败，请稍后重试。';
    }
  }
  return err instanceof Error ? err.message : '注册失败，请稍后重试。';
}

export function Register() {
  const { refresh } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ emailSent: boolean; emailError: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < 8) {
      setError('密码至少 8 位。');
      return;
    }
    if (password !== confirm) {
      setError('两次输入的密码不一致。');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await authApi.register({
        email: email.trim(),
        password,
        nickname: nickname.trim(),
      });
      await refresh();
      setDone({ emailSent: res.email.sent, emailError: res.email.error });
    } catch (err) {
      setError(explain(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div>
        <PageHero kicker='registration' title='注册成功' description='你的账号已经创建并自动登录。' />
        <section className='mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16'>
          <div className='rounded-2xl border border-ink-900/10 bg-white p-6 shadow-card sm:p-8'>
            <div className='flex items-center gap-3'>
              <div className='flex h-10 w-10 items-center justify-center rounded-full bg-brand-50'>
                <CheckCircle2 className='h-5 w-5 text-brand-600' />
              </div>
              <div>
                <h2 className='text-base font-semibold text-ink-900'>账号创建成功</h2>
                <p className='text-xs text-ink-400'>账号 = 你的邮箱，已自动登录</p>
              </div>
            </div>
            <p className='mt-5 text-sm leading-relaxed text-ink-600'>
              {done.emailSent
                ? '登录信息已发送到你的邮箱，请查收（发件人 researchfia@163.com）。'
                : '注册已完成，但通知邮件暂时没有发出去，请联系协会负责人获取登录信息。'}
            </p>
            {!done.emailSent && done.emailError ? (
              <p className='mt-2 break-words text-xs text-ink-400'>{done.emailError}</p>
            ) : null}
            <button
              type='button'
              onClick={() => navigate('/', { replace: true })}
              className='mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-800'
            >
              进入网站首页
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      <PageHero
        kicker='join the club'
        title='注册成员账号'
        description='使用协会邮箱注册后，可访问受限资料与社团成员产出。已有账号请直接登录。'
      />
      <section className='mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16'>
        <form
          onSubmit={submit}
          className='rounded-2xl border border-ink-900/10 bg-white p-6 shadow-card sm:p-8'
        >
          <div className='flex items-center gap-3'>
            <div className='flex h-10 w-10 items-center justify-center rounded-full bg-brand-50'>
              <UserPlus className='h-4 w-4 text-brand-600' />
            </div>
            <div>
              <h2 className='text-base font-semibold text-ink-900'>邮箱注册</h2>
              <p className='text-xs text-ink-400'>注册成功后，登录信息会发送到你的邮箱</p>
            </div>
          </div>

          <div className='mt-7 space-y-4'>
            <label className='block'>
              <span className='mb-1.5 block text-xs font-medium text-ink-600'>邮箱</span>
              <input
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete='email'
                placeholder='name@example.com'
                className='h-10 w-full rounded-lg border border-ink-900/12 bg-white px-3 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-300 focus:border-brand-400'
              />
            </label>

            <label className='block'>
              <span className='mb-1.5 block text-xs font-medium text-ink-600'>昵称（可选）</span>
              <input
                type='text'
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={40}
                placeholder='网站上显示的名字，如：瑞泽'
                className='h-10 w-full rounded-lg border border-ink-900/12 bg-white px-3 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-300 focus:border-brand-400'
              />
            </label>

            <label className='block'>
              <span className='mb-1.5 block text-xs font-medium text-ink-600'>密码</span>
              <input
                type='password'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete='new-password'
                placeholder='至少 8 位'
                className='h-10 w-full rounded-lg border border-ink-900/12 bg-white px-3 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-300 focus:border-brand-400'
              />
            </label>

            <label className='block'>
              <span className='mb-1.5 block text-xs font-medium text-ink-600'>确认密码</span>
              <input
                type='password'
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete='new-password'
                placeholder='再输入一次'
                className='h-10 w-full rounded-lg border border-ink-900/12 bg-white px-3 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-300 focus:border-brand-400'
              />
            </label>
          </div>

          {error ? (
            <div className='mt-5 flex items-start gap-2 rounded-lg border border-flare-200 bg-flare-50 p-3'>
              <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-flare-600' />
              <p className='text-xs leading-relaxed text-flare-700'>{error}</p>
            </div>
          ) : null}

          <button
            type='submit'
            disabled={busy || !email.trim() || !password || !confirm}
            className='mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50'
          >
            {busy ? <Loader2 className='h-4 w-4 animate-spin' /> : null}
            {busy ? '正在注册…' : '注册'}
          </button>

          <p className='mt-5 text-center text-xs text-ink-400'>
            已有账号？
            <Link to='/login' className='ml-1 text-brand-600 hover:underline'>
              去登录
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}

export default Register;
