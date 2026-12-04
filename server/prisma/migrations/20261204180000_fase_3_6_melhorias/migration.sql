-- AlterTable
ALTER TABLE "pessoas" ADD COLUMN "codigoErp" TEXT,
ADD COLUMN "cep" TEXT,
ADD COLUMN "logradouro" TEXT,
ADD COLUMN "numero" TEXT,
ADD COLUMN "complemento" TEXT,
ADD COLUMN "bairro" TEXT,
ADD COLUMN "cidade" TEXT,
ADD COLUMN "uf" TEXT;

-- AlterTable
ALTER TABLE "produtos" ADD COLUMN "estoqueMinimo" DECIMAL(14,4);

-- AlterTable
ALTER TABLE "lista_compra_itens" ALTER COLUMN "quantidade" DROP NOT NULL,
ALTER COLUMN "quantidade" DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX "pessoas_codigoErp_key" ON "pessoas"("codigoErp");
