import type { Metadata } from 'next';
import { buildTokenCssVariables, getDefaultDesignTokens } from '@/lib/design-tokens';
import './globals.css';

export const metadata: Metadata = {
  title: 'Maruplanner Editorial — Renderer Foundation',
  description: 'Fase 0 ISR-ready editorial wedding invitation renderer shell (maruplanner.my.id).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const tokens = getDefaultDesignTokens();
  const tokenStyle = buildTokenCssVariables(tokens);

  return (
    <html lang={tokens.locale} style={tokenStyle}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
