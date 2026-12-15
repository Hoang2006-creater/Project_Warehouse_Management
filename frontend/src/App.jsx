import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { loadGoogleIdentityScript } from '@/features/auth/services/googleIdentityService';
import { useSessionRestore } from '@/hooks/useSessionRestore';
import { queryClient } from '@/lib/queryClient';
import { AppRouter } from '@/routes/AppRouter';

function AppShell() {
  useSessionRestore();

  useEffect(() => {
    const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
    if (clientId) {
      // Non-blocking app-level preload of Google Identity Services SDK
      loadGoogleIdentityScript().catch(() => {});
    }
  }, []);

  return (
    <>
      <AppRouter />
      <Toaster position="top-right" richColors closeButton />
    </>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
