import { ClerkProvider } from '@clerk/nextjs';
import type { ReactNode } from 'react';
import './styles/globals.css';

export const metadata = {
  title: 'Print SaaS - Instant Print & Photocopy',
  description: 'Multi-tenant print & photocopy shop platform',
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#0ea5e9',
  openGraph: {
    title: 'Print SaaS',
    description: 'Instant Print & Photocopy Shop Platform',
    url: 'https://print.saas',
    siteName: 'Print SaaS',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Print SaaS Logo',
      },
    ],
  },
};

export default function RootLayout({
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
          colorBackground: '#f8fafc',
          colorTextPrimary: '#1e293b',
          colorTextSecondary: '#64748b',
          borderRadius: '1rem',
          shadowColor: 'rgba(0, 0, 0, 0.1)',
          spacingUnit: '0.5rem',
        },
        themes: {
          default: {
            colors: {
              primaryButton: {
                default: '#0ea5e9',
                text: '#ffffff',
              },
              primaryButtonHover: '#0284c7',
            },
          },
        },
      }}
    >
      <html lang="en">
        <head>
          <link rel="icon" href="/favicon.ico" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        </head>
        <body className="min-h-screen bg-background font-sans text-foreground antialiased">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}