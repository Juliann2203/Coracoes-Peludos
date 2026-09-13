import { Layout } from './components/Layout'
import { AnimalPage } from './pages/AnimalPage'
import { AnimalsPage } from './pages/AnimalsPage'
import { DashboardPage } from './pages/DashboardPage'
import { DonationPage } from './pages/DonationPage'
import { ForumPage } from './pages/ForumPage'
import { HomePage } from './pages/HomePage'
import { LoginPage, RecoveryPage, SignupPage } from './pages/AuthPages'
export function App() { const path = window.location.pathname; let page: React.ReactNode = <HomePage/>; if (path === '/animais') page = <AnimalsPage/>; else if (path.startsWith('/animais/')) page = <AnimalPage id={path.split('/')[2]}/>; else if (path === '/login') page = <LoginPage/>; else if (path === '/cadastro') page = <SignupPage/>; else if (path === '/recuperar-senha') page = <RecoveryPage/>; else if (path === '/forum') page = <ForumPage/>; else if (path === '/doacoes') page = <DonationPage/>; else if (path.startsWith('/ong/painel')) page = <DashboardPage organization/>; else if (path.startsWith('/painel')) page = <DashboardPage/>; return <Layout>{page}</Layout> }