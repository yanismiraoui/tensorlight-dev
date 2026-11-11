import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { preloadPath } from './routes'
import './index.css'
import './components.css'
import './styles/guide.css'

function start() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// The prerendered page stays on screen until this route's own chunk has
// arrived, so the first client render is the whole page and not a blank frame.
preloadPath(window.location.pathname).then(start)
