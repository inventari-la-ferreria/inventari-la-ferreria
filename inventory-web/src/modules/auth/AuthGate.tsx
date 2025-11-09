import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import { LoadingOverlay } from '../../shared/loading/LoadingOverlay';

interface AuthGateProps {
  children: ReactNode;
}

export const AuthGate = ({ children }: AuthGateProps) => {
  const { user, loading, isAllowed } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingOverlay />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Evitar bucle: si ya estamos en /not-registered, permitir que esa ruta se renderice
  const isNotRegisteredPath = location.pathname === '/not-registered';

  if (!isAllowed && !isNotRegisteredPath) {
    return <Navigate to="/not-registered" replace state={{ from: location }} />;
  }

  return <>{children}</>;
};
