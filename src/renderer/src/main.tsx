import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/sora'
import '@fontsource-variable/inter'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import App from './App'
import LookGuard from './components/LookGuard'
import Tooltips from './components/Tooltips'
import { applyThemeMode, savedThemeMode } from './lib/themeMode'
import { applyStill, savedStill } from './lib/motion'
import { applyLookAttr, savedLook } from './lib/look'
import './styles/theme.css'
import './styles/app.css'
import './styles/controls.css'
import './styles/look.css'

document.documentElement.dataset.platform = window.api.platform
applyThemeMode(savedThemeMode())
applyStill(savedStill())
applyLookAttr(savedLook())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LookGuard>
      <App />
    </LookGuard>
    <Tooltips />
  </StrictMode>
)
