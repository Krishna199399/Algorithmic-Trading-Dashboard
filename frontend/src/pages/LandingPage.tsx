import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Zap,
  Shield,
  BarChart3,
  Rocket,
  CheckCircle,
  ArrowRight,
  Target,
  Brain,
  Clock,
  DollarSign,
  Users,
  Award,
  LineChart,
  Activity,
  Lock,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();

  const handleGetStarted = (_planName?: string) => {
    if (isAuthenticated) {
      // If user is logged in, go to pricing page to select/upgrade plan
      navigate('/pricing');
    } else {
      // If not logged in, go to register page
      navigate('/register');
    }
  };

  const handlePlanSelect = (planName: string) => {
    if (isAuthenticated) {
      // If logged in, go directly to pricing page with plan pre-selected
      navigate('/pricing', { state: { selectedPlan: planName } });
    } else {
      // If not logged in, go to register first
      navigate('/register', { state: { selectedPlan: planName } });
    }
  };
  const features = [
    {
      icon: Rocket,
      title: 'Automated Strategy Deployment',
      description: 'Deploy strategies with one click. Automated execution, risk management, and real-time monitoring - just like DHAN HQ.',
    },
    {
      icon: Target,
      title: 'Advanced Order Types',
      description: 'GTT, Bracket, and Cover orders with automatic execution. Set it and forget it.',
    },
    {
      icon: BarChart3,
      title: 'Professional Backtesting',
      description: 'Test strategies against years of historical data with detailed performance metrics and analytics.',
    },
    {
      icon: Brain,
      title: 'Smart Strategy Builder',
      description: 'Create custom trading strategies with our visual builder. No coding required.',
    },
    {
      icon: Zap,
      title: 'Multi-Broker Support',
      description: 'Connect Zerodha, DHAN, and other brokers. Trade from one unified platform.',
    },
    {
      icon: Shield,
      title: 'Risk Management',
      description: 'Built-in daily loss limits, position sizing, and automatic stop-loss management.',
    },
    {
      icon: Clock,
      title: 'Real-Time Execution',
      description: 'Lightning-fast order execution with real-time market data and live P&L tracking.',
    },
    {
      icon: Activity,
      title: 'Live Trading Dashboard',
      description: 'Professional trading interface with quick order panel, positions monitor, and risk metrics.',
    },
  ];

  const stats = [
    { value: '25-30%', label: 'Cheaper than DHAN HQ' },
    { value: '99.9%', label: 'Uptime Guarantee' },
    { value: '<50ms', label: 'Order Execution' },
    { value: '24/7', label: 'Support Available' },
  ];

  const benefits = [
    {
      icon: DollarSign,
      title: 'Save Money',
      description: '25-30% cheaper than DHAN HQ with more features in lower tiers.',
    },
    {
      icon: Users,
      title: 'Multi-Broker',
      description: 'Connect multiple brokers. Not locked into one broker like DHAN HQ.',
    },
    {
      icon: Award,
      title: 'More Features',
      description: 'Advanced orders, API access, and strategy marketplace in Pro plan.',
    },
    {
      icon: Lock,
      title: 'Secure & Reliable',
      description: 'Bank-grade security with 99.9% uptime. Your data is safe.',
    },
  ];

  const howItWorks = [
    {
      step: '1',
      title: 'Connect Your Broker',
      description: 'Link your Zerodha, DHAN, or other broker account securely via OAuth.',
      icon: Lock,
    },
    {
      step: '2',
      title: 'Create Strategy',
      description: 'Build your trading strategy using our visual builder or templates.',
      icon: Brain,
    },
    {
      step: '3',
      title: 'Backtest & Optimize',
      description: 'Test against historical data and optimize parameters for best results.',
      icon: LineChart,
    },
    {
      step: '4',
      title: 'Deploy & Earn',
      description: 'Deploy to live trading and let the algorithm trade for you automatically.',
      icon: Rocket,
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/90 backdrop-blur-lg border-b border-gray-200 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                AlgoTrading
              </span>
            </div>

            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-gray-700 hover:text-blue-600 font-medium transition-colors">Features</a>
              <a href="#pricing" className="text-gray-700 hover:text-blue-600 font-medium transition-colors">Pricing</a>
              <a href="#how-it-works" className="text-gray-700 hover:text-blue-600 font-medium transition-colors">How It Works</a>
              <Link to="/login" className="text-gray-700 hover:text-blue-600 font-medium transition-colors">Login</Link>
              <Link to="/register" className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all font-semibold">
                Get Started Free
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <div className="inline-block mb-4">
              <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                🚀 25-30% Cheaper than DHAN HQ
              </span>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Algorithmic Trading
              <span className="block bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Made Simple & Affordable
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
              Deploy automated trading strategies with one click. Multi-broker support, advanced orders, and real-time execution - all at 25-30% lower cost than DHAN HQ.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <button
                onClick={() => handleGetStarted()}
                className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:shadow-xl transition-all text-lg font-semibold flex items-center justify-center"
              >
                Start Free Trial
                <ArrowRight className="w-5 h-5 ml-2" />
              </button>
              <Link to="/pricing" className="px-8 py-4 bg-white text-gray-700 rounded-lg hover:shadow-lg transition-all text-lg font-semibold border-2 border-gray-200">
                View Pricing
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-16 max-w-4xl mx-auto">
              {stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Why Choose Us Over DHAN HQ?</h2>
            <p className="text-xl text-gray-600">
              Better features, lower prices, more flexibility
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {benefits.map((benefit, index) => (
              <div key={index} className="text-center p-6 rounded-xl hover:shadow-lg transition-shadow bg-gradient-to-br from-blue-50 to-purple-50">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <benefit.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-2">{benefit.title}</h3>
                <p className="text-gray-600">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Powerful Features</h2>
            <p className="text-xl text-gray-600">
              Everything you need for professional algorithmic trading
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="bg-white p-6 rounded-xl hover:shadow-xl transition-all border border-gray-100">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                <p className="text-gray-600 text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">How It Works</h2>
            <p className="text-xl text-gray-600">
              Start trading in 4 simple steps
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {howItWorks.map((item, index) => (
              <div key={index} className="text-center relative">
                {index < howItWorks.length - 1 && (
                  <div className="hidden lg:block absolute top-16 left-1/2 w-full h-0.5 bg-gradient-to-r from-blue-600 to-purple-600"></div>
                )}
                <div className="relative z-10 w-20 h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <item.icon className="w-10 h-10 text-white" />
                </div>
                <div className="text-sm font-semibold text-blue-600 mb-2">STEP {item.step}</div>
                <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Simple, Transparent Pricing</h2>
            <p className="text-xl text-gray-600 mb-4">
              25-30% cheaper than DHAN HQ with more features
            </p>
            <Link to="/pricing" className="text-blue-600 hover:text-blue-700 font-semibold inline-flex items-center">
              View detailed pricing comparison
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </div>

          <div className="grid md:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {/* Free Plan */}
            <div className="bg-white rounded-2xl p-6 border-2 border-gray-200 hover:shadow-lg transition-all">
              <h3 className="text-2xl font-bold mb-2">Free</h3>
              <div className="mb-4">
                <span className="text-4xl font-bold">₹0</span>
                <span className="text-gray-600">/month</span>
              </div>
              <ul className="space-y-3 mb-6 text-sm">
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>1 strategy</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>Paper trading</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>Basic backtesting</span>
                </li>
              </ul>
              <button
                onClick={() => handlePlanSelect('free')}
                className="block w-full py-3 px-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-center font-semibold"
              >
                Get Started
              </button>
            </div>

            {/* Basic Plan */}
            <div className="bg-white rounded-2xl p-6 border-2 border-blue-200 hover:shadow-lg transition-all">
              <h3 className="text-2xl font-bold mb-2">Basic</h3>
              <div className="mb-4">
                <span className="text-4xl font-bold">₹999</span>
                <span className="text-gray-600">/month</span>
              </div>
              <div className="text-xs text-green-600 font-semibold mb-4">Save ₹500 vs DHAN HQ</div>
              <ul className="space-y-3 mb-6 text-sm">
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>5 strategies</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>Live trading</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>3 deployments</span>
                </li>
              </ul>
              <button
                onClick={() => handlePlanSelect('basic')}
                className="block w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-center font-semibold"
              >
                Start Trial
              </button>
            </div>

            {/* Pro Plan */}
            <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl p-6 border-2 border-purple-400 shadow-xl scale-105 relative">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <span className="bg-yellow-400 text-yellow-900 px-4 py-1 rounded-full text-sm font-bold">
                  MOST POPULAR
                </span>
              </div>
              <h3 className="text-2xl font-bold mb-2 text-white">Pro</h3>
              <div className="mb-4">
                <span className="text-4xl font-bold text-white">₹2,999</span>
                <span className="text-blue-100">/month</span>
              </div>
              <div className="text-xs text-yellow-300 font-semibold mb-4">Save ₹1,000 vs DHAN HQ</div>
              <ul className="space-y-3 mb-6 text-sm text-white">
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-yellow-300 mr-2 flex-shrink-0" />
                  <span>Unlimited strategies</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-yellow-300 mr-2 flex-shrink-0" />
                  <span>Advanced orders</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-yellow-300 mr-2 flex-shrink-0" />
                  <span>API access</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-yellow-300 mr-2 flex-shrink-0" />
                  <span>Priority support</span>
                </li>
              </ul>
              <button
                onClick={() => handlePlanSelect('pro')}
                className="block w-full py-3 px-4 bg-white text-purple-600 rounded-lg hover:bg-gray-100 transition-colors text-center font-semibold"
              >
                Start Trial
              </button>
            </div>

            {/* Premium Plan */}
            <div className="bg-white rounded-2xl p-6 border-2 border-yellow-400 hover:shadow-lg transition-all">
              <h3 className="text-2xl font-bold mb-2">Premium</h3>
              <div className="mb-4">
                <span className="text-4xl font-bold">₹9,999</span>
                <span className="text-gray-600">/month</span>
              </div>
              <div className="text-xs text-green-600 font-semibold mb-4">Save ₹5,000 vs DHAN HQ</div>
              <ul className="space-y-3 mb-6 text-sm">
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>Everything unlimited</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>Dedicated support</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>Custom development</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>White-label option</span>
                </li>
              </ul>
              <button
                onClick={() => handlePlanSelect('premium')}
                className="block w-full py-3 px-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg hover:shadow-lg transition-all text-center font-semibold"
              >
                Contact Sales
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 text-white">Ready to Start Trading?</h2>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of traders using AlgoTrading to automate their strategies
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => handleGetStarted()}
              className="px-8 py-4 bg-white text-blue-600 rounded-lg hover:shadow-xl transition-all text-lg font-semibold inline-flex items-center justify-center"
            >
              Start Free Trial
              <ArrowRight className="w-5 h-5 ml-2" />
            </button>
            <Link to="/pricing" className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-lg hover:bg-white hover:text-blue-600 transition-all text-lg font-semibold">
              View Pricing
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white">AlgoTrading</span>
              </div>
              <p className="text-sm text-gray-400">
                Professional algorithmic trading platform. 25-30% cheaper than DHAN HQ with more features.
              </p>
            </div>

            <div>
              <h4 className="font-bold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-blue-400 transition-colors">Features</a></li>
                <li><Link to="/pricing" className="hover:text-blue-400 transition-colors">Pricing</Link></li>
                <li><a href="#how-it-works" className="hover:text-blue-400 transition-colors">How It Works</a></li>
                <li><Link to="/register" className="hover:text-blue-400 transition-colors">Get Started</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-blue-400 transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Contact</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-blue-400 transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Risk Disclosure</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Refund Policy</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 text-center text-sm">
            <p className="text-gray-400">
              &copy; 2026 AlgoTrading. All rights reserved. | Made with ❤️ in India
            </p>
            <p className="text-xs text-gray-500 mt-2">
              Trading in financial markets involves risk. Past performance is not indicative of future results.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
