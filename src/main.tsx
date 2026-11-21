import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

// Cleanup legacy service worker and stale app caches
try {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      for (const reg of regs) reg.unregister()
    }).catch(() => {})
  }
  if ('caches' in window) {
    caches.keys().then((keys) => {
      for (const k of keys) {
        if (k.startsWith('ride-luxor')) caches.delete(k)
      }
    }).catch(() => {})
  }
} catch {}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>)
