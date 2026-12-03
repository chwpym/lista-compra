import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppLayout } from '@/components/AppLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { NAV_ITEMS } from '@/config/navigation';
import { AuthProvider } from '@/contexts/AuthContext';
import { EmpresaProvider } from '@/contexts/EmpresaContext';
import { LoginPage } from '@/pages/LoginPage';
import { PessoasPage } from '@/pages/PessoasPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { ProdutosPage } from '@/pages/ProdutosPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <EmpresaProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route index element={<Navigate to="/lista" replace />} />
                  {NAV_ITEMS.map((item) => {
                    let element = <PlaceholderPage item={item} />;
                    if (item.path === '/pessoas') {
                      element = <PessoasPage />;
                    } else if (item.path === '/produtos') {
                      element = <ProdutosPage />;
                    }
                    return (
                      <Route
                        key={item.path}
                        path={item.path}
                        element={element}
                      />
                    );
                  })}
                  <Route path="*" element={<Navigate to="/lista" replace />} />
                </Route>
              </Route>
            </Routes>
          </EmpresaProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
