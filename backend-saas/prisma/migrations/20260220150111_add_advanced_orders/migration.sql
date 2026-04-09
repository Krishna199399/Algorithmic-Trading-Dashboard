-- CreateTable
CREATE TABLE "GTTOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "exchange" TEXT NOT NULL,
    "triggerPrice" DECIMAL(15,4) NOT NULL,
    "orderType" TEXT NOT NULL,
    "limitPrice" DECIMAL(15,4),
    "quantity" DECIMAL(15,4) NOT NULL,
    "transactionType" TEXT NOT NULL,
    "product" TEXT NOT NULL,
    "validity" TEXT NOT NULL DEFAULT 'GTT',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "expiryDate" TIMESTAMP(3) NOT NULL,
    "triggeredAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GTTOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BracketOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "exchange" TEXT NOT NULL,
    "quantity" DECIMAL(15,4) NOT NULL,
    "entryPrice" DECIMAL(15,4) NOT NULL,
    "targetPrice" DECIMAL(15,4) NOT NULL,
    "stopLossPrice" DECIMAL(15,4) NOT NULL,
    "transactionType" TEXT NOT NULL,
    "product" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "entryOrderId" TEXT,
    "targetOrderId" TEXT,
    "stopLossOrderId" TEXT,
    "exitedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BracketOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoverOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "exchange" TEXT NOT NULL,
    "quantity" DECIMAL(15,4) NOT NULL,
    "price" DECIMAL(15,4),
    "stopLossPrice" DECIMAL(15,4) NOT NULL,
    "transactionType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "entryOrderId" TEXT,
    "stopLossOrderId" TEXT,
    "exitedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoverOrder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GTTOrder_userId_idx" ON "GTTOrder"("userId");

-- CreateIndex
CREATE INDEX "GTTOrder_status_idx" ON "GTTOrder"("status");

-- CreateIndex
CREATE INDEX "GTTOrder_symbol_idx" ON "GTTOrder"("symbol");

-- CreateIndex
CREATE INDEX "BracketOrder_userId_idx" ON "BracketOrder"("userId");

-- CreateIndex
CREATE INDEX "BracketOrder_status_idx" ON "BracketOrder"("status");

-- CreateIndex
CREATE INDEX "BracketOrder_symbol_idx" ON "BracketOrder"("symbol");

-- CreateIndex
CREATE INDEX "CoverOrder_userId_idx" ON "CoverOrder"("userId");

-- CreateIndex
CREATE INDEX "CoverOrder_status_idx" ON "CoverOrder"("status");

-- CreateIndex
CREATE INDEX "CoverOrder_symbol_idx" ON "CoverOrder"("symbol");
