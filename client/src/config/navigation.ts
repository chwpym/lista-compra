import {
  BarChart3,
  Building2,
  ClipboardList,
  FileCode2,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  type LucideIcon,
} from 'lucide-react';

export interface NavItemConfig {
  path: string;
  label: string;
  icon: LucideIcon;
  phase: string;
  summary: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    path: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
    phase: 'Fase 3.7',
    summary:
      'Painel operacional com indicadores em tempo real, itens urgentes da lista, pedidos em andamento e atalhos rápidos.',
  },
  {
    path: '/lista',
    label: 'Lista a Comprar',
    icon: ClipboardList,
    phase: 'Fase 3',
    summary:
      'Caderno digital de balcão para registrar faltas urgentes, peças avulsas ou itens vinculados ao catálogo antes da compra.',
  },
  {
    path: '/pedidos',
    label: 'Pedidos',
    icon: ShoppingCart,
    phase: 'Fase 3',
    summary:
      'Agrupamento de itens da lista por fornecedor, emissão de pedidos de compra e controle de recebimento parcial.',
  },
  {
    path: '/xml',
    label: 'Importar XML',
    icon: FileCode2,
    phase: 'Fase 4',
    summary:
      'Importação de NF-e em XML com vínculo De-Para de códigos de fornecedor, fator de conversão e baixa automática nos pedidos.',
  },
  {
    path: '/produtos',
    label: 'Produtos',
    icon: Package,
    phase: 'Fase 2',
    summary:
      'Catálogo de peças integrado a ERP externo via TXT, busca rápida por código/EAN/aplicação e histórico por fornecedor.',
  },
  {
    path: '/pessoas',
    label: 'Fornecedores',
    icon: Building2,
    phase: 'Fase 2',
    summary:
      'Cadastro unificado de fornecedores PJ/PF e clientes, com validação de CNPJ/CPF e contatos comerciais.',
  },
  {
    path: '/relatorios',
    label: 'Relatórios',
    icon: BarChart3,
    phase: 'Fase 7',
    summary:
      'Relatório consolidado de compras por período e fornecedor, ranking de peças compradas e exportação CSV.',
  },
  {
    path: '/configuracoes',
    label: 'Configurações',
    icon: Settings,
    phase: 'Fase 6',
    summary:
      'Alteração de senha própria, gestão de usuários e administração de empresas e filiais.',
  },
];
