import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import '@/index.css'

async function bootstrap() {
  // Load Popover API polyfill only on browsers lacking native support.
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    await import('@oddbird/popover-polyfill')
  }

  const rootElement = document.getElementById('root')
  if (!rootElement) {
    throw new Error('Root element "#root" not found in index.html.')
  }

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void bootstrap()
