'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/', label: '🏠 Dashboard' },
  { href: '/conjugaison', label: '🔤 Conjugaison' },
  { href: '/lacunes', label: '✏️ Lacunes' },
  { href: '/dialogue', label: '💬 Dialogue' },
  { href: '/vocabulaire', label: '📚 Vocabulaire' },
  { href: '/profil', label: '👤 Profil' },
]

export default function Navbar() {
  const pathname = usePathname()

  return (
    <nav style={{ background: 'white', borderBottom: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ fontSize: '20px', fontWeight: 'bold', color: '#f97316' }}>🇪🇸 EspañolApp</span>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {links.map(link => (
            <Link
              key={link.href}
              href={link.href}
              style={{
                padding: '7px 12px',
                borderRadius: '10px',
                fontSize: '13px',
                fontWeight: '500',
                textDecoration: 'none',
                background: pathname === link.href ? '#f97316' : 'transparent',
                color: pathname === link.href ? 'white' : '#4b5563',
                transition: 'all 0.15s'
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  )
}