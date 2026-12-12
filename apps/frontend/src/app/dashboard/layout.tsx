import { ReactNode } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { ClerkProvider } from '@clerk/nextjs';
import { SignedIn, SignIn } from '@clerk/nextjs';

export const metadata = {
  title: 'Dashboard - Print SaaS',
  description: 'Print SaaS Admin Dashboard',
};

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!}
      appearance={{
        variables: {
          colorPrimary: '#0ea5e9',
        },
      }}
    >
      <SignedIn>
        <div className="min-h-screen bg-slate-50">
          <Sidebar />
          <div className="md:ml-64">
            <Header />
            <main className="p-6">{children}</main>
          </div>
        </div>
      </SignedIn>
      <SignedIn fallback={null}>
        <SignIn fallbackUI={<div>Loading...</div>} />
      </SignedIn>
    </ClerkProvider>
  );
}