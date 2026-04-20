import { useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function AppLayout({ children }) {
  const { pathname } = useLocation()
  return (
    <div className="app-wrap">
      <Sidebar />
      <div className="main-content">
        <Topbar pathname={pathname} />
        <div className="page-body">{children}</div>
      </div>
    </div>
  )
}
