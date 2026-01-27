import logo from './logo.svg';
import './App.css';
import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";

import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import DashboardUser from './components/Dashboard/DashboardUser';
import TicketDetails from './components/Tickets/TicketDetails';

function AuthLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentView = location.pathname === '/register' ? 'register' : 'login';

  return (
    <div>
      <div style={{ 
        textAlign: 'center', 
        marginBottom: 20,
        marginTop: 40,
        padding: '20px 0'
      }}>
        <button 
          onClick={() => navigate('/login')}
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
          onClick={() => navigate('/register')}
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
      {children}
    </div>
  );
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem("token"));

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsLoggedIn(!!token);
  }, []);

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
        <Route path="/login" element={
          isLoggedIn ? <Navigate to="/" replace /> : (
            <AuthLayout>
              <Login onLogin={handleLogin} />
            </AuthLayout>
          )
        } />
        
        <Route path="/register" element={
          isLoggedIn ? <Navigate to="/" replace /> : (
            <AuthLayout>
              <Register />
            </AuthLayout>
          )
        } />
        
        <Route path="/" element={
          isLoggedIn ? (
            <div style={{ position: 'relative', minHeight: '100vh' }}>
              <div className="logout-button">
                <button onClick={handleLogout}>Wyloguj</button>
              </div>
              <div>
                <DashboardUser />
              </div>
            </div>
          ) : (
            <Navigate to="/login" replace />
          )
        } />
        
        <Route path="/tickets/:id" element={
          isLoggedIn ? <TicketDetails /> : <Navigate to="/login" replace />
        } />
      </Routes>
    </Router>
  );
}

export default App;