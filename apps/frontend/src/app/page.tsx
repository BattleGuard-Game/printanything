import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <span className="text-white font-bold">PS</span>
            </div>
            <span className="font-bold text-xl text-slate-900">Print SaaS</span>
          </div>
          <nav className="hidden md:flex items-center space-x-6">
            <Link href="#features" className="text-slate-600 hover:text-slate-900 transition">Features</Link>
            <Link href="#pricing" className="text-slate-600 hover:text-slate-900 transition">Pricing</Link>
            <Link href="#docs" className="text-slate-600 hover:text-slate-900 transition">Docs</Link>
            <Link href="/login">
              <Button variant="outline">Login</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-20 lg:py-32">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-5xl">
            <span className="block">Instant Print & Photocopy,</span>
            <span className="block text-primary-600">Local Shop Mode</span>
          </h1>
          <p className="mt-6 text-lg text-slate-600 max-w-2xl mx-auto">
            Create print jobs instantly. Get OTP verification via email. Track your orders in real-time with our local Windows agent.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/dashboard">
              <Button size="lg" className="w-full sm:w-auto">Get Started</Button>
            </Link>
            <Link href="#features">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* Features */}
      <section id="features" className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold">Key Features</h2>
            <p className="mt-4 text-lg text-slate-600">
              Built for multi-tenant print shops
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: "OTP Verification",
                description: "Secure order verification via Resend email OTP",
                icon: "✉️"
              },
              {
                title: "Real-time Tracking",
                description: "Live status updates via WebSocket",
                icon: "🖥️"
              },
              {
                title: "Windows Agent",
                description: "Local agent with cloudflared tunnel for secure printing",
                icon: "🖨️"
              }
            ].map((feature) => (
              <div key={feature.title} className="border rounded-xl p-6 hover:shadow-lg transition">
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-slate-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}