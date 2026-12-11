import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import RiderDemoPage from './pages/RiderDemoPage.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RiderDemoPage />
  </StrictMode>,
)
