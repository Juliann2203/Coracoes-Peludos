import type { ReactNode } from 'react'
import { signOut } from '../lib/auth'

type Kind = 'adopter' | 'organization'
const menus: Record<Kind, { title: string; links: { href: string; label: string }[]; soon: string[] }> = {
  adopter: {
    title: 'Meu painel',
    links: [
      { href: '/painel', label: 'Meus interesses' },
      { href: '/painel/conversas', label: 'Conversas' },
      { href: '/painel/doacoes', label: 'Minhas doações' },
      { href: '/animais', label: 'Encontrar animais' }
    ],
    soon: []
  },
  organization: {
    title: 'Painel da ONG',
    links: [
      { href: '/ong/painel', label: 'Resumo' },
      { href: '/ong/painel/animais', label: 'Meus animais' },
      { href: '/ong/painel/animais/novo', label: 'Cadastrar animal' },
      { href: '/ong/painel/interessados', label: 'Interessados' },
      { href: '/ong/painel/conversas', label: 'Conversas' },
      { href: '/ong/painel/doacoes', label: 'Doações' },
      { href: '/ong/painel/configuracoes', label: 'Configurações' }
    ],
    soon: ['Posts']
  }
}

export function PanelShell({ kind, children }: { kind: Kind; children: ReactNode }) {
  const path = window.location.pathname.replace(/\/+$/, '')
  const menu = menus[kind]
  const exact = menu.links.find(l => l.href === path)
  const roots = ['/painel', '/ong/painel']
  // página exata vence; senão o item cujo caminho é prefixo (ex.: /painel/conversas/ID, /ong/painel/animais/ID/editar)
  const isActive = (href: string) => (exact ? exact.href === href : !roots.includes(href) && path.startsWith(href + '/'))
  return <section className="section dashboard">
    <aside>
      <p className="eyebrow">ÁREA PRIVADA</p>
      <h2>{menu.title}</h2>
      {menu.links.map(link => <a key={link.href} href={link.href} className={isActive(link.href) ? 'pa-active' : ''}>{link.label}</a>)}
      {menu.soon.map(label => <span key={label} className="pa-soon">{label}<small>em breve</small></span>)}
      <button type="button" className="pa-logout" onClick={signOut}>Sair</button>
    </aside>
    <div className="pa-main">{children}</div>
  </section>
}

export function StatusPill({ tone, children }: { tone: string; children: ReactNode }) { return <span className={`pa-pill ${tone}`}>{children}</span> }
