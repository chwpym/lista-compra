-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PerfilUsuario" AS ENUM ('ADMIN', 'BALCAO');

-- CreateEnum
CREATE TYPE "TipoPessoa" AS ENUM ('PJ', 'PF');

-- CreateEnum
CREATE TYPE "PapelPessoa" AS ENUM ('FORNECEDOR', 'CLIENTE', 'AMBOS');

-- CreateEnum
CREATE TYPE "StatusListaCompra" AS ENUM ('A_COMPRAR', 'EM_PEDIDO', 'CONCLUIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusPedido" AS ENUM ('ABERTO', 'PARCIAL', 'CONCLUIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusPedidoItem" AS ENUM ('PENDENTE', 'PARCIAL', 'RECEBIDO', 'DEVOLVIDO_LISTA', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusXmlImportacao" AS ENUM ('PENDENTE_CONFERENCIA', 'CONFERIDO');

-- CreateTable
CREATE TABLE "empresas" (
    "id" UUID NOT NULL,
    "codigoErp" TEXT NOT NULL,
    "razaoSocial" TEXT NOT NULL,
    "cnpj" TEXT,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "empresas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "perfil" "PerfilUsuario" NOT NULL DEFAULT 'BALCAO',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pessoas" (
    "id" UUID NOT NULL,
    "tipo" "TipoPessoa" NOT NULL,
    "papel" "PapelPessoa" NOT NULL DEFAULT 'FORNECEDOR',
    "documento" TEXT NOT NULL,
    "razaoSocial" TEXT NOT NULL,
    "nomeFantasia" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pessoas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produtos" (
    "id" UUID NOT NULL,
    "codigoErp" TEXT,
    "codigoFabricante" TEXT,
    "ean" TEXT,
    "marca" TEXT,
    "descricao" TEXT NOT NULL,
    "aplicacao" TEXT,
    "unidade" TEXT NOT NULL DEFAULT 'UN',
    "estoqueErp" DECIMAL(14,4),
    "precoVendaErp" DECIMAL(14,4),
    "custoMedioErp" DECIMAL(14,4),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produtos_fornecedores" (
    "id" UUID NOT NULL,
    "produtoId" UUID NOT NULL,
    "fornecedorId" UUID NOT NULL,
    "codigoFornecedor" TEXT NOT NULL,
    "fatorConversao" DECIMAL(14,4) NOT NULL DEFAULT 1,
    "dataUltimaCompra" TIMESTAMP(3),
    "dataUltimaEntrada" TIMESTAMP(3),
    "ultimoValorCompra" DECIMAL(14,4),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "produtos_fornecedores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lista_compra_itens" (
    "id" UUID NOT NULL,
    "empresaId" UUID NOT NULL,
    "produtoId" UUID,
    "codigoLivre" TEXT,
    "marcaLivre" TEXT,
    "descricaoLivre" TEXT,
    "aplicacaoLivre" TEXT,
    "quantidade" DECIMAL(14,4) NOT NULL DEFAULT 1,
    "urgente" BOOLEAN NOT NULL DEFAULT false,
    "observacao" TEXT,
    "status" "StatusListaCompra" NOT NULL DEFAULT 'A_COMPRAR',
    "criadoPorId" UUID NOT NULL,
    "pedidoItemId" UUID,
    "origemPedidoItemId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lista_compra_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedidos" (
    "id" UUID NOT NULL,
    "numero" SERIAL NOT NULL,
    "empresaId" UUID NOT NULL,
    "fornecedorId" UUID NOT NULL,
    "status" "StatusPedido" NOT NULL DEFAULT 'ABERTO',
    "observacao" TEXT,
    "criadoPorId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pedidos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedido_itens" (
    "id" UUID NOT NULL,
    "pedidoId" UUID NOT NULL,
    "produtoId" UUID,
    "descricaoSnapshot" TEXT NOT NULL,
    "quantidadePedida" DECIMAL(14,4) NOT NULL,
    "quantidadeRecebida" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "valorUnitario" DECIMAL(14,4),
    "status" "StatusPedidoItem" NOT NULL DEFAULT 'PENDENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pedido_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "xml_importacoes" (
    "id" UUID NOT NULL,
    "empresaId" UUID NOT NULL,
    "pedidoId" UUID,
    "fornecedorId" UUID NOT NULL,
    "chaveAcesso" TEXT NOT NULL,
    "numeroNf" TEXT NOT NULL,
    "serie" TEXT NOT NULL,
    "dataEmissao" TIMESTAMP(3) NOT NULL,
    "valorTotal" DECIMAL(14,2) NOT NULL,
    "status" "StatusXmlImportacao" NOT NULL DEFAULT 'PENDENTE_CONFERENCIA',
    "importadoPorId" UUID NOT NULL,
    "conferidoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "xml_importacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "xml_importacao_itens" (
    "id" UUID NOT NULL,
    "xmlImportacaoId" UUID NOT NULL,
    "numeroItemXml" INTEGER NOT NULL,
    "cProd" TEXT NOT NULL,
    "cEan" TEXT,
    "xProd" TEXT NOT NULL,
    "uCom" TEXT NOT NULL,
    "qCom" DECIMAL(14,4) NOT NULL,
    "vUnCom" DECIMAL(14,4) NOT NULL,
    "vProd" DECIMAL(14,2) NOT NULL,
    "produtoId" UUID,
    "pedidoItemId" UUID,
    "fatorConversao" DECIMAL(14,4) NOT NULL DEFAULT 1,
    "quantidadeConvertida" DECIMAL(14,4) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "xml_importacao_itens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "empresas_codigoErp_key" ON "empresas"("codigoErp");

-- CreateIndex
CREATE INDEX "empresas_ativa_idx" ON "empresas"("ativa");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "usuarios_ativo_idx" ON "usuarios"("ativo");

-- CreateIndex
CREATE UNIQUE INDEX "pessoas_documento_key" ON "pessoas"("documento");

-- CreateIndex
CREATE INDEX "pessoas_papel_ativo_idx" ON "pessoas"("papel", "ativo");

-- CreateIndex
CREATE INDEX "pessoas_razaoSocial_idx" ON "pessoas"("razaoSocial");

-- CreateIndex
CREATE UNIQUE INDEX "produtos_codigoErp_key" ON "produtos"("codigoErp");

-- CreateIndex
CREATE INDEX "produtos_codigoErp_idx" ON "produtos"("codigoErp");

-- CreateIndex
CREATE INDEX "produtos_codigoFabricante_idx" ON "produtos"("codigoFabricante");

-- CreateIndex
CREATE INDEX "produtos_ean_idx" ON "produtos"("ean");

-- CreateIndex
CREATE INDEX "produtos_descricao_idx" ON "produtos"("descricao");

-- CreateIndex
CREATE INDEX "produtos_fornecedores_produtoId_idx" ON "produtos_fornecedores"("produtoId");

-- CreateIndex
CREATE UNIQUE INDEX "produtos_fornecedores_fornecedorId_codigoFornecedor_key" ON "produtos_fornecedores"("fornecedorId", "codigoFornecedor");

-- CreateIndex
CREATE INDEX "lista_compra_itens_empresaId_status_idx" ON "lista_compra_itens"("empresaId", "status");

-- CreateIndex
CREATE INDEX "lista_compra_itens_produtoId_idx" ON "lista_compra_itens"("produtoId");

-- CreateIndex
CREATE INDEX "lista_compra_itens_pedidoItemId_idx" ON "lista_compra_itens"("pedidoItemId");

-- CreateIndex
CREATE INDEX "lista_compra_itens_origemPedidoItemId_idx" ON "lista_compra_itens"("origemPedidoItemId");

-- CreateIndex
CREATE INDEX "lista_compra_itens_criadoPorId_idx" ON "lista_compra_itens"("criadoPorId");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_numero_key" ON "pedidos"("numero");

-- CreateIndex
CREATE INDEX "pedidos_empresaId_status_idx" ON "pedidos"("empresaId", "status");

-- CreateIndex
CREATE INDEX "pedidos_fornecedorId_idx" ON "pedidos"("fornecedorId");

-- CreateIndex
CREATE INDEX "pedidos_criadoPorId_idx" ON "pedidos"("criadoPorId");

-- CreateIndex
CREATE INDEX "pedido_itens_pedidoId_status_idx" ON "pedido_itens"("pedidoId", "status");

-- CreateIndex
CREATE INDEX "pedido_itens_produtoId_idx" ON "pedido_itens"("produtoId");

-- CreateIndex
CREATE UNIQUE INDEX "xml_importacoes_chaveAcesso_key" ON "xml_importacoes"("chaveAcesso");

-- CreateIndex
CREATE INDEX "xml_importacoes_empresaId_status_idx" ON "xml_importacoes"("empresaId", "status");

-- CreateIndex
CREATE INDEX "xml_importacoes_fornecedorId_idx" ON "xml_importacoes"("fornecedorId");

-- CreateIndex
CREATE INDEX "xml_importacoes_pedidoId_idx" ON "xml_importacoes"("pedidoId");

-- CreateIndex
CREATE INDEX "xml_importacao_itens_xmlImportacaoId_idx" ON "xml_importacao_itens"("xmlImportacaoId");

-- CreateIndex
CREATE INDEX "xml_importacao_itens_produtoId_idx" ON "xml_importacao_itens"("produtoId");

-- CreateIndex
CREATE INDEX "xml_importacao_itens_pedidoItemId_idx" ON "xml_importacao_itens"("pedidoItemId");

-- CreateIndex
CREATE UNIQUE INDEX "xml_importacao_itens_xmlImportacaoId_numeroItemXml_key" ON "xml_importacao_itens"("xmlImportacaoId", "numeroItemXml");

-- AddForeignKey
ALTER TABLE "produtos_fornecedores" ADD CONSTRAINT "produtos_fornecedores_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produtos_fornecedores" ADD CONSTRAINT "produtos_fornecedores_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "pessoas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compra_itens" ADD CONSTRAINT "lista_compra_itens_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compra_itens" ADD CONSTRAINT "lista_compra_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compra_itens" ADD CONSTRAINT "lista_compra_itens_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compra_itens" ADD CONSTRAINT "lista_compra_itens_pedidoItemId_fkey" FOREIGN KEY ("pedidoItemId") REFERENCES "pedido_itens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compra_itens" ADD CONSTRAINT "lista_compra_itens_origemPedidoItemId_fkey" FOREIGN KEY ("origemPedidoItemId") REFERENCES "pedido_itens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "pessoas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_itens" ADD CONSTRAINT "pedido_itens_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_itens" ADD CONSTRAINT "pedido_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "xml_importacoes" ADD CONSTRAINT "xml_importacoes_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "xml_importacoes" ADD CONSTRAINT "xml_importacoes_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "pedidos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "xml_importacoes" ADD CONSTRAINT "xml_importacoes_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "pessoas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "xml_importacoes" ADD CONSTRAINT "xml_importacoes_importadoPorId_fkey" FOREIGN KEY ("importadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "xml_importacao_itens" ADD CONSTRAINT "xml_importacao_itens_xmlImportacaoId_fkey" FOREIGN KEY ("xmlImportacaoId") REFERENCES "xml_importacoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "xml_importacao_itens" ADD CONSTRAINT "xml_importacao_itens_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "xml_importacao_itens" ADD CONSTRAINT "xml_importacao_itens_pedidoItemId_fkey" FOREIGN KEY ("pedidoItemId") REFERENCES "pedido_itens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

