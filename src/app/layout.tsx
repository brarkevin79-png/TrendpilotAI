import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'TrendPilot AI', description: 'Discover trends. Create videos. Grow automatically.' };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html>; }
