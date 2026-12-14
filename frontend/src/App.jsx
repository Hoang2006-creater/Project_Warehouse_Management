import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useSessionRestore } from '@/hooks/useSessionRestore';
import { queryClient } from '@/lib/queryClient';
import { AppRouter } from '@/routes/AppRouter';

function AppShell() {
  useSessionRestore();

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
