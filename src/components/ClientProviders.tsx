'use client';

import { ReactNode } from 'react';
import ErrorBoundary from '@/components/ErrorBoundary';

interface ClientProvidersProps {
  children: ReactNode;
}

export default function ClientProviders({ children }: ClientProvidersProps) {
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  );
}
