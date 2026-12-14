/**
 * 第二套前端的登录页（已注册）；未注册请前往 /register 自助注册。
 */
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, KeyRound, Loader2 } from 'lucide-react';
import PageHero from '@/components/site/PageHero';
import { ApiError } from '@/lib/backendApi';
import { ACCESS_REQUEST_EMAIL, useAuth } from '@/lib/auth';

function explain(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case 'INVALID_CREDENTIALS':
        return '账号或口令不正确，请重新输入。';
      case 'ACCOUNT_EXPIRED':
        return '该账号已到期，请联系协会负责人重新开通。';
      case 'ACCOUNT_REVOKED':
        return '该账号已被停用，请联系协会负责人。';
      case 'TOO_MANY_ATTEMPTS':
        return '尝试次数过多，请稍后再试。';
      case 'NETWORK_ERROR':
        return '无法连接后端服务，请确认已连接 VPN 并稍后重试。';
      default:
        return err.message || '登录失败，请稍后重试。';
    }
  }
  return err instanceof Error ? err.message : '登录失败，请稍后重试。';
}

export default function Login() {
  const { login, refresh, status, account, logout } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await login(username.trim(), password);
      await refresh();
      navigate('/', { replace: true });
    } catch (err) {
      setError(explain(err));
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHero
        title='成员登录'
        description='使用你注册时的邮箱和密码登录；没有账号可以自助注册。'
      />
      <section className='mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16'>
        {status === 'authenticated' ? (
          <div className='rounded-lg border border-flare-200 bg-white p-6'>
            <h2 className='font-serif text-xl font-bold text-ink-900'>你已登录</h2>
            <p className='mt-2 text-sm text-ink-600'>
              {account?.displayName || account?.username}
            </p>
            <div className='mt-5 flex flex-col gap-2'>
              <Link
                to='/account'
                className='inline-flex h-10 items-center justify-center rounded-md bg-flare-700 px-4 text-sm font-medium text-flare-50'
              >
                查看我的账号
              </Link>
              <button
                type='button'
                onClick={() => void logout()}
                className='inline-flex h-10 items-center justify-center rounded-md border border-ink-900/10 px-4 text-sm text-ink-700'
              >
                退出登录
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={submit}
            className='rounded-lg border border-flare-200 bg-white p-6 sm:p-8'
          >
            <div className='flex items-center gap-3'>
              <div className='flex h-10 w-10 items-center justify-center rounded-full bg-flare-50'>
                <KeyRound className='h-4 w-4 text-flare-700' />
              </div>
              <div>
                <h2 className='text-base font-semibold text-ink-900'>账号登录</h2>
                <p className='text-xs text-ink-500'>账号为注册时填写的邮箱</p>
              </div>
            </div>

            <div className='mt-7 space-y-4'>
              <label className='block'>
                <span className='mb-1.5 block text-xs font-medium text-ink-600'>账号（邮箱）</span>
                <input
                  type='text'
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete='username'
                  autoCapitalize='off'
                  spellCheck={false}
                  placeholder='name@example.com'
                  className='h-11 w-full rounded-md border border-ink-900/10 bg-white px-3 text-sm text-ink-900 outline-none placeholder:text-ink-300 focus:border-flare-300'
                />
              </label>
              <label className='block'>
                <span className='mb-1.5 block text-xs font-medium text-ink-600'>密码</span>
                <input
                  type='password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete='current-password'
                  placeholder='请输入密码'
                  className='h-11 w-full rounded-md border border-ink-900/10 bg-white px-3 text-sm text-ink-900 outline-none placeholder:text-ink-300 focus:border-flare-300'
                />
              </label>
            </div>

            {error ? (
              <div className='mt-5 flex items-start gap-2 rounded-md border border-flare-200 bg-flare-50 p-3'>
                <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-flare-700' />
                <p className='text-xs leading-relaxed text-flare-800'>{error}</p>
              </div>
            ) : null}

            <button
              type='submit'
              disabled={busy || !username.trim() || !password}
              className='mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-md bg-flare-700 px-5 text-sm font-medium text-flare-50 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {busy ? <Loader2 className='h-4 w-4 animate-spin' /> : null}
              {busy ? '正在验证…' : '登录'}
            </button>

            <p className='mt-5 text-center text-xs text-ink-500'>
              还没有账号？
              <Link to='/register' className='ml-1 text-flare-700 hover:underline'>
                用邮箱注册
              </Link>
            </p>
          </form>
        )}

        <p className='mt-6 text-center text-xs leading-relaxed text-ink-400'>
          忘记口令？请联系协会负责人
          <a href={`mailto:${ACCESS_REQUEST_EMAIL}`} className='ml-1 text-flare-700 hover:underline'>
            {ACCESS_REQUEST_EMAIL}
          </a>
          <br />
          <Link to='/' className='text-flare-700 hover:underline'>
            返回首页
          </Link>
        </p>
      </section>
    </div>
  );
}
