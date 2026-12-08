import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Table from './Table.tsx'

// The same page serves both windows: the controls, and with ?table the card table they deal onto.
const isTable = new URLSearchParams(location.search).has('table')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isTable ? <Table /> : <App />}
  </StrictMode>,
)
