import type { Metadata } from 'next';
import { buildTokenCssVariables, getDefaultDesignTokens } from '@/lib/design-tokens';
import { EDITORIAL_FONT_VARIABLE_CLASSES } from '@/lib/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'Maruplanner Editorial: Renderer Foundation',
  description: 'Fase 2 editorial wedding invitation renderer and token layer (maruplanner.my.id).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const tokens = getDefaultDesignTokens();
  const tokenStyle = buildTokenCssVariables(tokens);

  return (
    <html lang={tokens.locale} className={EDITORIAL_FONT_VARIABLE_CLASSES} style={tokenStyle}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
