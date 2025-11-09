import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import { LoadingOverlay } from '../../shared/loading/LoadingOverlay';
import type { UserRole } from '../../shared/types';

interface RoleGuardProps {
  allowed: UserRole[];
  children: ReactNode;
}

export const RoleGuard = ({ allowed, children }: RoleGuardProps) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingOverlay />;
  }

  if (!user || !allowed.includes(user.role)) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <>{children}</>;
};
