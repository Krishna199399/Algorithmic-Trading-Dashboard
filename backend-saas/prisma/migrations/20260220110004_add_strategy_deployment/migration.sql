-- CreateTable
CREATE TABLE "StrategyDeployment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "strategyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'stopped',
    "mode" TEXT NOT NULL DEFAULT 'manual',
    "brokerId" TEXT,
    "portfolioId" TEXT,
    "schedule" JSONB,
    "nextRunAt" TIMESTAMP(3),
    "lastRunAt" TIMESTAMP(3),
    "dailyLossLimit" DECIMAL(15,2),
    "maxPositions" INTEGER DEFAULT 5,
    "maxOrdersPerDay" INTEGER DEFAULT 50,
    "positionSizeLimit" DECIMAL(15,2),
    "autoExecute" BOOLEAN NOT NULL DEFAULT true,
    "requireApproval" BOOLEAN NOT NULL DEFAULT false,
    "totalSignals" INTEGER NOT NULL DEFAULT 0,
    "totalOrders" INTEGER NOT NULL DEFAULT 0,
    "successfulOrders" INTEGER NOT NULL DEFAULT 0,
    "failedOrders" INTEGER NOT NULL DEFAULT 0,
    "totalPnl" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "deployedAt" TIMESTAMP(3),
    "stoppedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StrategyDeployment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StrategySignal" (
    "id" TEXT NOT NULL,
    "deploymentId" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "signalType" TEXT NOT NULL,
    "quantity" DECIMAL(15,4) NOT NULL,
    "price" DECIMAL(15,4),
    "stopLoss" DECIMAL(15,4),
    "takeProfit" DECIMAL(15,4),
    "confidence" DECIMAL(5,2),
    "indicators" JSONB,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "executedAt" TIMESTAMP(3),
    "orderId" TEXT,
    "executionPrice" DECIMAL(15,4),
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StrategySignal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExecutionLog" (
    "id" TEXT NOT NULL,
    "deploymentId" TEXT NOT NULL,
    "signalId" TEXT,
    "level" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExecutionLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StrategyDeployment_userId_idx" ON "StrategyDeployment"("userId");

-- CreateIndex
CREATE INDEX "StrategyDeployment_strategyId_idx" ON "StrategyDeployment"("strategyId");

-- CreateIndex
CREATE INDEX "StrategyDeployment_status_idx" ON "StrategyDeployment"("status");

-- CreateIndex
CREATE INDEX "StrategySignal_deploymentId_idx" ON "StrategySignal"("deploymentId");

-- CreateIndex
CREATE INDEX "StrategySignal_status_idx" ON "StrategySignal"("status");

-- CreateIndex
CREATE INDEX "StrategySignal_generatedAt_idx" ON "StrategySignal"("generatedAt");

-- CreateIndex
CREATE INDEX "ExecutionLog_deploymentId_idx" ON "ExecutionLog"("deploymentId");

-- CreateIndex
CREATE INDEX "ExecutionLog_createdAt_idx" ON "ExecutionLog"("createdAt");

-- AddForeignKey
ALTER TABLE "StrategyDeployment" ADD CONSTRAINT "StrategyDeployment_strategyId_fkey" FOREIGN KEY ("strategyId") REFERENCES "Strategy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrategySignal" ADD CONSTRAINT "StrategySignal_deploymentId_fkey" FOREIGN KEY ("deploymentId") REFERENCES "StrategyDeployment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecutionLog" ADD CONSTRAINT "ExecutionLog_deploymentId_fkey" FOREIGN KEY ("deploymentId") REFERENCES "StrategyDeployment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecutionLog" ADD CONSTRAINT "ExecutionLog_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "StrategySignal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
