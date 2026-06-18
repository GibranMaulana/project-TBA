'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';


const navItems = [
  {
    href: '/',
    label: 'Dashboard',
  },
  {
    href: '/dfa-testing',
    label: 'DFA Testing',
  },
  {
    href: '/regex-to-nfa',
    label: 'Regex → NFA',
  },
  {
    href: '/nfa-to-regex',
    label: 'NFA → Regex',
  },
  {
    href: '/dfa-minimization',
    label: 'DFA Minimization',
  },
  {
    href: '/dfa-equivalence',
    label: 'DFA Equivalence',
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h1
          style={{
            fontSize: 18,
            fontWeight: 800,
            letterSpacing: '-0.02em',
            margin: 0,
          }}
        >
          <span className="gradient-text">TBA</span>
          <span style={{ color: 'var(--text-secondary)', fontWeight: 500, fontSize: 14, marginLeft: 8 }}>
            Lab
          </span>
        </h1>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
          Teori Bahasa & Automata
        </p>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div style={{
        padding: '16px 20px',
        borderTop: '1px solid var(--border)',
        fontSize: 11,
        color: 'var(--text-muted)',
      }}>
        Next.js 16 • React 19
      </div>
    </aside>
  );
}
