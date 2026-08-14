import React from 'react'
import ReactDOM from 'react-dom/client'
import SupportPage from './pages/SupportPage.jsx'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import './index.css'

ReactDOM.createRoot(document.getElementById('support-root')).render(
  <React.StrictMode>
    <SupportPage />
  </React.StrictMode>,
)