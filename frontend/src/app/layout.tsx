// =============================================================================
// OncSim — Root Layout
// =============================================================================
// Zone: Shell
// Muted Luxury aesthetic with Cormorant Garamond & Lora serif fonts
// =============================================================================

import type { Metadata } from 'next';
import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/cormorant-garamond/index.css';
import '@fontsource-variable/lora/index.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'OncSim | Interactive Tumor Growth Simulator',
  description:
    'Explore mathematical oncology through interactive 3D simulation. Visualize Gompertz, Logistic, and Exponential tumor growth models. Apply chemotherapy, radiation, and immunotherapy. Educational tool for students and researchers.',
  keywords: [
    'tumor growth',
    'cancer simulation',
    'mathematical oncology',
    'Gompertz model',
    'tumor modeling',
    'cancer education',
    'chemotherapy simulation',
    'radiation therapy',
    '3D visualization',
  ],
  authors: [{ name: 'OncSim Team' }],
  openGraph: {
    title: 'OncSim | Interactive Tumor Growth Simulator',
    description:
      'Explore mathematical oncology through interactive 3D simulation. No downloads. No code. Just science.',
    type: 'website',
    locale: 'en_US',
    siteName: 'OncSim',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OncSim | Interactive Tumor Growth Simulator',
    description:
      'Explore mathematical oncology through interactive 3D simulation.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-cream font-body text-charcoal antialiased">
        <div className="mx-auto max-w-[1920px]">{children}</div>
      </body>
    </html>
  );
}
