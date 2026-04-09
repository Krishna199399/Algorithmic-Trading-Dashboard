import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupDeletedUsers() {
  console.log('🧹 Starting cleanup of deleted users...');

  try {
    // Find all users marked as deleted
    const deletedUsers = await prisma.user.findMany({
      where: { status: 'deleted' },
      select: { id: true, email: true },
    });

    console.log(`Found ${deletedUsers.length} users marked as deleted`);

    for (const user of deletedUsers) {
      console.log(`\n🗑️  Deleting user: ${user.email} (${user.id})`);

      await prisma.$transaction(async (tx) => {
        // Delete user's notifications
        const notifications = await tx.notification.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${notifications.count} notifications`);

        // Delete user's alerts
        const alerts = await tx.alert.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${alerts.count} alerts`);

        // Delete user's trades
        const trades = await tx.trade.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${trades.count} trades`);

        // Delete user's orders
        const orders = await tx.order.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${orders.count} orders`);

        // Delete user's paper positions
        const paperPortfolios = await tx.paperPortfolio.findMany({
          where: { userId: user.id },
          select: { id: true },
        });

        let paperPositionsCount = 0;
        for (const portfolio of paperPortfolios) {
          const positions = await tx.paperPosition.deleteMany({
            where: { portfolioId: portfolio.id },
          });
          paperPositionsCount += positions.count;
        }
        console.log(`  ✓ Deleted ${paperPositionsCount} paper positions`);

        // Delete user's paper portfolios
        const paperPortfoliosDeleted = await tx.paperPortfolio.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${paperPortfoliosDeleted.count} paper portfolios`);

        // Delete user's positions
        const portfolios = await tx.portfolio.findMany({
          where: { userId: user.id },
          select: { id: true },
        });

        let positionsCount = 0;
        for (const portfolio of portfolios) {
          const positions = await tx.position.deleteMany({
            where: { portfolioId: portfolio.id },
          });
          positionsCount += positions.count;
        }
        console.log(`  ✓ Deleted ${positionsCount} positions`);

        // Delete user's portfolios
        const portfoliosDeleted = await tx.portfolio.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${portfoliosDeleted.count} portfolios`);

        // Delete user's backtest results
        const backtests = await tx.backtest.findMany({
          where: { userId: user.id },
          select: { id: true },
        });

        let backtestResultsCount = 0;
        for (const backtest of backtests) {
          const results = await tx.backtestResult.deleteMany({
            where: { backtestId: backtest.id },
          });
          backtestResultsCount += results.count;
        }
        console.log(`  ✓ Deleted ${backtestResultsCount} backtest results`);

        // Delete user's backtests
        const backtestsDeleted = await tx.backtest.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${backtestsDeleted.count} backtests`);

        // Delete user's strategies
        const strategies = await tx.strategy.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${strategies.count} strategies`);

        // Delete user's refresh tokens
        const tokens = await tx.refreshToken.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${tokens.count} refresh tokens`);

        // Delete user's profile
        const profile = await tx.userProfile.deleteMany({
          where: { userId: user.id },
        });
        console.log(`  ✓ Deleted ${profile.count} profile`);

        // Finally, delete the user
        await tx.user.delete({
          where: { id: user.id },
        });
        console.log(`  ✓ Deleted user account`);
      });

      console.log(`✅ Successfully deleted user: ${user.email}`);
    }

    console.log(`\n🎉 Cleanup completed! Deleted ${deletedUsers.length} users and all their data.`);
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

cleanupDeletedUsers()
  .then(() => {
    console.log('\n✅ Script finished successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });
