import logo from './logo.svg';
import './App.css';
import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import DashboardUser from './components/Dashboard/DashboardUser';
import TicketDetails from './components/Tickets/TicketDetails'; // Dodaj ten import

function App() {
  const [currentView, setCurrentView] = useState('login');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const is_admin = localStorage.getItem("is_admin") === "true";

  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem("token");
    localStorage.removeItem("is_admin");
    localStorage.removeItem("username");
  };

  return (
    <Router>
      <Routes>
        <Route path="/" element={
          isLoggedIn ? (
            <div style={{ position: 'relative', minHeight: '100vh' }}>
              {/* Header z przyciskiem wyloguj */}
              <div className="logout-button">
                <button onClick={handleLogout}>Wyloguj</button>
              </div>

              {/* Główna zawartość */}
              <div>
                <DashboardUser />
              </div>
            </div>
          ) : (
            <div>
              <div style={{ 
                textAlign: 'center', 
                marginBottom: 20,
                marginTop: 40,
                padding: '20px 0'
              }}>
                <button 
                  onClick={() => setCurrentView('login')}
                  style={{ 
                    marginRight: 10, 
                    backgroundColor: currentView === 'login' ? '#111827' : '#e5e7eb',
                    color: currentView === 'login' ? 'white' : '#1f2937',
                    padding: '10px 20px',
                    border: 'none',
                    cursor: 'pointer',
                    borderRadius: '6px',
                    fontWeight: '500'
                  }}
                >
                  Logowanie
                </button>
                <button 
                  onClick={() => setCurrentView('register')}
                  style={{ 
                    backgroundColor: currentView === 'register' ? '#111827' : '#e5e7eb',
                    color: currentView === 'register' ? 'white' : '#1f2937',
                    padding: '10px 20px',
                    border: 'none',
                    cursor: 'pointer',
                    borderRadius: '6px',
                    fontWeight: '500'
                  }}
                >
                  Rejestracja
                </button>
              </div>
              {currentView === 'login' && <Login onLogin={handleLogin} />}
              {currentView === 'register' && <Register />}
            </div>
          )
        } />
        <Route path="/tickets/:id" element={<TicketDetails />} /> {/* Dodaj tę trasę */}
      </Routes>
    </Router>
  );
}

export default App;