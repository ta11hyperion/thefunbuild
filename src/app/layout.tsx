import type { Metadata, Viewport } from 'next';
import { Playfair_Display, Source_Serif_4 } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

// The display face of the headings: set as a variable, and used where a stylesheet asks for it.
const display = Playfair_Display({ subsets: ['latin'], weight: ['400', '500'], style: ['normal', 'italic'], variable: '--font-display', display: 'swap' });
// The reading face of running text.
const reading = Source_Serif_4({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--font-reading', display: 'swap' });

export const metadata: Metadata = {
  title: 'The Fun Build',
  description: 'The fun of designing your dream home, together.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`h-full antialiased ${display.variable} ${reading.variable}`}>
      <body className="h-full">{children}</body>
    </html>
  );
}
