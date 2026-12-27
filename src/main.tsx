import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { init } from './data/store'
import { App } from './ui/App'
import { registerServiceWorker } from './ui/device'
import './ui/styles.css'

void init()
registerServiceWorker()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
