import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding subscription plans...');

  // Create subscription plans (exactly like DHAN HQ)
  const plans = [
    {
      name: 'free',
      displayName: 'Free',
      description: 'Get started with basic features',
      price: 0,
      billingCycle: 'monthly',
      features: [
        'Paper trading',
        '1 strategy',
        'Basic backtesting',
        'Email support',
        'Community access',
      ],
      maxStrategies: 1,
      maxDeployments: 0,
      advancedOrders: false,
      apiAccess: false,
      prioritySupport: false,
      sortOrder: 1,
    },
    {
      name: 'basic',
      displayName: 'Basic',
      description: 'Perfect for beginners',
      price: 999,
      billingCycle: 'monthly',
      features: [
        'Everything in Free',
        'Live trading',
        '5 strategies',
        'Advanced backtesting',
        'Real-time data',
        'Email support',
      ],
      maxStrategies: 5,
      maxDeployments: 3,
      advancedOrders: false,
      apiAccess: false,
      prioritySupport: false,
      sortOrder: 2,
    },
    {
      name: 'pro',
      displayName: 'Pro',
      description: 'For serious traders',
      price: 2999,
      billingCycle: 'monthly',
      features: [
        'Everything in Basic',
        'Unlimited strategies',
        'Advanced orders (GTT, Bracket, Cover)',
        'All technical indicators',
        'Priority support',
        'API access',
        'Advanced analytics',
        'Strategy marketplace access',
      ],
      maxStrategies: 999,
      maxDeployments: 20,
      advancedOrders: true,
      apiAccess: true,
      prioritySupport: false,
      sortOrder: 3,
    },
    {
      name: 'premium',
      displayName: 'Premium',
      description: 'For professional traders',
      price: 9999,
      billingCycle: 'monthly',
      features: [
        'Everything in Pro',
        'Unlimited everything',
        'Dedicated account manager',
        'Custom strategy development',
        'White-label option',
        'Priority execution',
        '24/7 phone support',
        'Custom integrations',
      ],
      maxStrategies: 9999,
      maxDeployments: 999,
      advancedOrders: true,
      apiAccess: true,
      prioritySupport: true,
      sortOrder: 4,
    },
  ];

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { name: plan.name },
      update: plan,
      create: plan,
    });
    console.log(`✓ Created/Updated plan: ${plan.displayName}`);
  }

  console.log('✓ Subscription plans seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
