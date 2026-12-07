import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppLayout } from '@/components/AppLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { PwaStatusBar } from '@/components/PwaStatusBar';
import { NAV_ITEMS } from '@/config/navigation';
import { AuthProvider } from '@/contexts/AuthContext';
import { EmpresaProvider } from '@/contexts/EmpresaContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ConfiguracoesPage } from '@/pages/ConfiguracoesPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ListaCompraPage } from '@/pages/ListaCompraPage';
import { LoginPage } from '@/pages/LoginPage';
import { PedidoDetalhePage } from '@/pages/PedidoDetalhePage';
import { PedidosPage } from '@/pages/PedidosPage';
import { PessoasPage } from '@/pages/PessoasPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { ProdutosPage } from '@/pages/ProdutosPage';
import { RelatoriosPage } from '@/pages/RelatoriosPage';
import { XmlConferenciaPage } from '@/pages/XmlConferenciaPage';
import { XmlListPage } from '@/pages/XmlListPage';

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
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            <EmpresaProvider>
              <PwaStatusBar />
              <Routes>
                <Route path="/login" element={<LoginPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route index element={<DashboardPage />} />
                    {NAV_ITEMS.filter((item) => item.path !== '/').map((item) => {
                      let element = <PlaceholderPage item={item} />;
                      if (item.path === '/lista') {
                        element = <ListaCompraPage />;
                      } else if (item.path === '/pedidos') {
                        element = <PedidosPage />;
                      } else if (item.path === '/pessoas') {
                        element = <PessoasPage />;
                      } else if (item.path === '/produtos') {
                        element = <ProdutosPage />;
                      } else if (item.path === '/xml') {
                        element = <XmlListPage />;
                      } else if (item.path === '/relatorios') {
                        element = <RelatoriosPage />;
                      } else if (item.path === '/configuracoes') {
                        element = <ConfiguracoesPage />;
                      }
                      return (
                        <Route
                          key={item.path}
                          path={item.path}
                          element={element}
                        />
                      );
                    })}
                    <Route path="/pedidos/:id" element={<PedidoDetalhePage />} />
                    <Route path="/xml/:id" element={<XmlConferenciaPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Route>
                </Route>
              </Routes>
            </EmpresaProvider>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
