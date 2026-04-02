import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/Navbar'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'EspañolApp',
  description: 'Apprends l\'espagnol intelligemment',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr">
      <body className={inter.className}>
        <div style={{ backgroundColor: '#f9fafb', minHeight: '100vh', color: '#171717' }}>
          <Navbar />
          <main style={{ maxWidth: '64rem', margin: '0 auto', padding: '2rem 1.5rem' }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}