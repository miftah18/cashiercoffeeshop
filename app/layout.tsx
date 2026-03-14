import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BrewStock — Coffee Shop Inventory',
  description: 'Full-featured inventory management for coffee shops',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Lexend+Deca:wght@100;200;300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ fontFamily: "'Lexend Deca', sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
