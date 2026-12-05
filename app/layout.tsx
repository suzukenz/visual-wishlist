import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'プレゼントのおねがい',
  description: 'ほしいプレゼントをならべて、サンタさんやおたんじょうびにおねがいするアプリ',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>): React.JSX.Element {
  return (
    <html lang="ja">
      <body className="antialiased">{children}</body>
    </html>
  )
}
