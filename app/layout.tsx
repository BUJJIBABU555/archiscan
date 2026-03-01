import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'ArchiScan - Visual Codebase Architecture',
  description: 'Understand any GitHub repository in 10 seconds. Get instant visual architecture maps with AI-powered analysis.',
  keywords: ['codebase analysis', 'github visualization', 'architecture diagram', 'code mapping'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  )
}
