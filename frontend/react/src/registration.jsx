import React from 'react'
import ReactDOM from 'react-dom/client'
import RegistrationPage from './pages/RegistrationPage.jsx'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import './index.css'

ReactDOM.createRoot(document.getElementById('registration-root')).render(
  <React.StrictMode>
    <RegistrationPage />
  </React.StrictMode>,
)