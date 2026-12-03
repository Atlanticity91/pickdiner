import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/700.css'
import '@fontsource/plus-jakarta-sans/800.css'
import './theme/tokens.css'
import './theme/global.css'
import { App } from './App'
import { seedIfEmpty } from './db/seed'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found')
}

void seedIfEmpty().catch((error: unknown) => {
  console.error('Could not load the development sample data', error)
})

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
