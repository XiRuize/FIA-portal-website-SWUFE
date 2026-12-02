import type { ReactNode } from 'react';
export default function RequireAuth({ children }: { children: ReactNode; required?: string[]; fallback?: ReactNode; denied?: {title?: string;message?: string;actionLabel?: string} }) { return <>{children}</>; }
export { RequireAuth };
