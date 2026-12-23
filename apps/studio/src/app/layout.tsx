import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Maruplanner Studio — Editorial Wedding Foundation',
  description: 'Fase 0 shell for the Maruplanner v1 Quiz Funnel and AI Editorial direction studio.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
