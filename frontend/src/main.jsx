import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'

const savedTheme = localStorage.getItem('agrivision-theme')
document.documentElement.classList.toggle('light', savedTheme === 'light')
document.documentElement.classList.toggle('dark', savedTheme !== 'light')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
