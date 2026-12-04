/**
 * Motor de casamento De-Para (XML NF-e → Produto do sistema) em 3 níveis.
 * Funções puras: recebem os dados já carregados e devolvem a decisão sugerida.
 */

export type MatchTipo =
  | 'EXATO_FORNECEDOR'
  | 'MANUAL'
  | 'SUGESTAO_EAN'
  | 'SUGESTAO_CODIGO'
  | 'SEM_VINCULO';

export type OrigemSugestao = 'EAN' | 'CODIGO';

export interface VinculoFornecedorRef {
  produtoId: string;
  codigoFornecedor: string;
  fatorConversao: number;
}

export interface ProdutoMatchRef {
  id: string;
  ean: string | null;
  codigoFabricante: string | null;
  codigoErp: string | null;
  ativo: boolean;
}

export interface ItemXmlMatchInput {
  cProd: string;
  cEan: string | null;
}

export interface MatchContexto {
  vinculos: VinculoFornecedorRef[];
  produtos: ProdutoMatchRef[];
}

export interface MatchResultado {
  matchTipo: MatchTipo;
  produtoId: string | null;
  fatorConversao: number;
  sugestaoProdutoId: string | null;
  origemSugestao: OrigemSugestao | null;
}

export function normalizarCodigo(value: string | null | undefined): string {
  return (value ?? '').trim().toUpperCase();
}

export function encontrarVinculoExato(
  cProd: string,
  vinculos: VinculoFornecedorRef[],
): VinculoFornecedorRef | null {
  const alvo = cProd.trim();
  return vinculos.find((v) => v.codigoFornecedor.trim() === alvo) ?? null;
}

/** Nível 2: sugestão por EAN (prioritário) ou por código fabricante/ERP. */
export function encontrarSugestaoProduto(
  item: ItemXmlMatchInput,
  produtos: ProdutoMatchRef[],
): { produtoId: string; origem: OrigemSugestao } | null {
  const ativos = produtos.filter((p) => p.ativo);
  const ean = normalizarCodigo(item.cEan);
  if (ean) {
    const porEan = ativos.find((p) => normalizarCodigo(p.ean) === ean);
    if (porEan) return { produtoId: porEan.id, origem: 'EAN' };
  }

  const codigo = normalizarCodigo(item.cProd);
  if (!codigo) return null;
  const porCodigo =
    ativos.find((p) => normalizarCodigo(p.codigoFabricante) === codigo) ??
    ativos.find((p) => normalizarCodigo(p.codigoErp) === codigo);
  return porCodigo ? { produtoId: porCodigo.id, origem: 'CODIGO' } : null;
}

/** Sugere o vínculo de um item recém-importado (sem decisão prévia do usuário). */
export function sugerirVinculoItem(item: ItemXmlMatchInput, ctx: MatchContexto): MatchResultado {
  const vinculo = encontrarVinculoExato(item.cProd, ctx.vinculos);
  if (vinculo) {
    return {
      matchTipo: 'EXATO_FORNECEDOR',
      produtoId: vinculo.produtoId,
      fatorConversao: vinculo.fatorConversao > 0 ? vinculo.fatorConversao : 1,
      sugestaoProdutoId: null,
      origemSugestao: null,
    };
  }

  const sugestao = encontrarSugestaoProduto(item, ctx.produtos);
  if (sugestao) {
    return {
      matchTipo: sugestao.origem === 'EAN' ? 'SUGESTAO_EAN' : 'SUGESTAO_CODIGO',
      produtoId: null,
      fatorConversao: 1,
      sugestaoProdutoId: sugestao.produtoId,
      origemSugestao: sugestao.origem,
    };
  }

  return {
    matchTipo: 'SEM_VINCULO',
    produtoId: null,
    fatorConversao: 1,
    sugestaoProdutoId: null,
    origemSugestao: null,
  };
}

/** Classifica um item já persistido (com ou sem produto) para exibição na tela de conferência. */
export function classificarItemPersistido(
  item: ItemXmlMatchInput & { produtoId: string | null },
  ctx: MatchContexto,
): MatchResultado {
  if (!item.produtoId) return sugerirVinculoItem(item, ctx);
  const vinculo = encontrarVinculoExato(item.cProd, ctx.vinculos);
  const exato = vinculo !== null && vinculo.produtoId === item.produtoId;
  return {
    matchTipo: exato ? 'EXATO_FORNECEDOR' : 'MANUAL',
    produtoId: item.produtoId,
    fatorConversao: vinculo?.fatorConversao ?? 1,
    sugestaoProdutoId: null,
    origemSugestao: null,
  };
}

export interface PedidoItemMatchRef {
  id: string;
  produtoId: string | null;
  quantidadePedida: number;
  quantidadeRecebida: number;
}

export interface ItemXmlPedidoInput {
  chave: string;
  produtoId: string | null;
  quantidadeConvertida: number;
}

/**
 * Pré-vincula itens do XML (já com produto) aos itens do pedido com o mesmo produto,
 * preferindo itens ainda com saldo pendente (considerando o que já foi alocado nesta NF).
 */
export function autoVincularPedidoItens(
  itens: ItemXmlPedidoInput[],
  pedidoItens: PedidoItemMatchRef[],
): Map<string, string | null> {
  const alocado = new Map<string, number>();
  const resultado = new Map<string, string | null>();

  for (const item of itens) {
    if (!item.produtoId) {
      resultado.set(item.chave, null);
      continue;
    }
    const candidatos = pedidoItens.filter((p) => p.produtoId === item.produtoId);
    const saldo = (p: PedidoItemMatchRef) =>
      p.quantidadePedida - p.quantidadeRecebida - (alocado.get(p.id) ?? 0);
    const escolhido = candidatos.find((p) => saldo(p) > 0) ?? candidatos[0] ?? null;

    if (escolhido) {
      alocado.set(escolhido.id, (alocado.get(escolhido.id) ?? 0) + item.quantidadeConvertida);
    }
    resultado.set(item.chave, escolhido?.id ?? null);
  }

  return resultado;
}
