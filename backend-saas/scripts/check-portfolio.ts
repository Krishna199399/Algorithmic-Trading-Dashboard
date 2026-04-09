import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const portfolioId = 'fabe89c5-8b66-4a69-8711-d601e5c8514e';
  
  console.log('Checking portfolio:', portfolioId);
  
  const portfolio = await prisma.paperPortfolio.findUnique({
    where: { id: portfolioId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
        },
      },
      positions: true,
    },
  });
  
  if (!portfolio) {
    console.log('Portfolio not found!');
  } else {
    console.log('Portfolio found:');
    console.log('- Name:', portfolio.name);
    console.log('- User ID:', portfolio.userId);
    console.log('- User Email:', portfolio.user.email);
    console.log('- Positions:', portfolio.positions.length);
    console.log('- Initial Capital:', portfolio.initialCapital.toString());
    console.log('- Current Capital:', portfolio.currentCapital.toString());
  }
  
  // Also check all portfolios
  const allPortfolios = await prisma.paperPortfolio.findMany({
    include: {
      user: {
        select: {
          email: true,
        },
      },
    },
  });
  
  console.log('\nAll portfolios:');
  allPortfolios.forEach(p => {
    console.log(`- ${p.id}: ${p.name} (${p.user.email})`);
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
