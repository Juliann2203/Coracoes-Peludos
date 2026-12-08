import { Layout } from './components/Layout'
import { AdopterDonationsPage } from './pages/AdopterDonationsPage'
import { AnimalFormPage } from './pages/AnimalFormPage'
import { AnimalPage } from './pages/AnimalPage'
import { AnimalsPage } from './pages/AnimalsPage'
import { AdopterDashboard } from './pages/AdopterDashboard'
import { ConversationsPage } from './pages/ConversationsPage'
import { DonationPage } from './pages/DonationPage'
import { DonationPayPage } from './pages/DonationPayPage'
import { ForumPage } from './pages/ForumPage'
import { HomePage } from './pages/HomePage'
import { InterestPage } from './pages/InterestPage'
import { LoginPage, RecoveryPage, SignupPage } from './pages/AuthPages'
import { OrgAnimalsPage } from './pages/OrgAnimalsPage'
import { OrgDashboard } from './pages/OrgDashboard'
import { OrgDonationsPage } from './pages/OrgDonationsPage'
import { OrgInterestsPage } from './pages/OrgInterestsPage'
import { OrgSettingsPage } from './pages/OrgSettingsPage'

function route(): React.ReactNode {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const parts = path.split('/').filter(Boolean)

  if (path === '/animais') return <AnimalsPage/>
  if (parts[0] === 'animais' && parts[2] === 'interesse') return <InterestPage animalId={parts[1]}/>
  if (parts[0] === 'animais' && parts[1]) return <AnimalPage id={parts[1]}/>
  if (path === '/login') return <LoginPage/>
  if (path === '/cadastro') return <SignupPage/>
  if (path === '/recuperar-senha') return <RecoveryPage/>
  if (path === '/forum') return <ForumPage/>
  if (path === '/doacoes') return <DonationPage/>
  if (path === '/doacoes/pagar') return <DonationPayPage/>

  if (path === '/painel') return <AdopterDashboard/>
  if (path === '/painel/doacoes') return <AdopterDonationsPage/>
  if (parts[0] === 'painel' && parts[1] === 'conversas' && parts.length <= 3) return <ConversationsPage kind="adopter" conversationId={parts[2]}/>

  if (path === '/ong/painel') return <OrgDashboard/>
  if (path === '/ong/painel/animais') return <OrgAnimalsPage/>
  if (path === '/ong/painel/animais/novo') return <AnimalFormPage/>
  if (parts[0] === 'ong' && parts[2] === 'animais' && parts[4] === 'editar') return <AnimalFormPage animalId={parts[3]}/>
  if (path === '/ong/painel/interessados') return <OrgInterestsPage/>
  if (path === '/ong/painel/doacoes') return <OrgDonationsPage/>
  if (path === '/ong/painel/configuracoes') return <OrgSettingsPage/>
  if (parts[0] === 'ong' && parts[1] === 'painel' && parts[2] === 'conversas' && parts.length <= 4) return <ConversationsPage kind="organization" conversationId={parts[3]}/>

  return <HomePage/>
}

export function App() { return <Layout>{route()}</Layout> }
