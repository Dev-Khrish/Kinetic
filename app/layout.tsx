import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono, Fraunces } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono-dk' })
const serif = Fraunces({ subsets: ['latin'], variable: '--font-serif-dk' })

export const metadata: Metadata = {
  title: 'KINETIC — Your creator control room',
  description:
    'A flexible, beautifully responsive control room for streaming, audio, music, productivity and your everyday setup.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'KINETIC',
  },
}

export const viewport: Viewport = {
  themeColor: '#05060a',
  colorScheme: 'dark',
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable} ${serif.variable} dark`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
