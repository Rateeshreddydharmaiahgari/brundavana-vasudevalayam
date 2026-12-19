import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { LoadingSpinner } from './LoadingState';

export function DevoteeRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner label="Verifying your devotee session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#2D1B10] flex items-center justify-center text-[#FFF9ED]">
        <LoadingSpinner label="Verifying administrator privileges..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FFF9ED] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white border border-red-200 p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-700">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-bold text-[#2D1B10]">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-[#49301D]/80 leading-relaxed">
            Your signed-in account does not hold an active temple administrator role in the
            database. Administrator access can only be granted through a trusted administrative
            process.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={import.meta.env.BASE_URL}
              className="btn-outline-gold rounded-xl px-5 py-2.5 text-sm text-center"
            >
              Return to Website
            </a>
            <button
              type="button"
              onClick={() => signOut()}
              className="btn-primary-brown rounded-xl px-5 py-2.5 text-sm cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
