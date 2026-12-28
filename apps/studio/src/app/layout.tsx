import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import { DEFAULT_DESIGN_TOKENS_V1, generateCssVariables } from '@maruplanner/design-tokens';
import { Studio } from './studio';
import './globals.css';
const heading = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-cormorant-garamond',
});
const body = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-plus-jakarta-sans' });
export const metadata = { title: 'Maruplanner Studio', referrer: 'no-referrer' as const };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body
        style={generateCssVariables(DEFAULT_DESIGN_TOKENS_V1) as React.CSSProperties}
        className={heading.variable + ' ' + body.variable}
      >
        <Studio>{children}</Studio>
      </body>
    </html>
  );
}
