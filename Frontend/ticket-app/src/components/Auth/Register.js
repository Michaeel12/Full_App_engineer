import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_URL } from '../../config/api';
import './Register.css';

function Register() {
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);
        
        try {
            const response = await axios.post(`${API_URL}/auth/register`, {
                username,
                email,
                password,
                full_name: fullName.trim() === "" ? null : fullName
            });
            setSuccess("Rejestracja zakończona sukcesem! Przesyłamy Cię do logowania...");
            setUsername("");
            setEmail("");
            setPassword("");
            setFullName("");
            setTimeout(() => navigate("/login"), 2000);
        } catch (err) {
            const errorMessage = err.response?.data?.detail || "Błąd rejestracji. Spróbuj ponownie.";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="register-container">

            <div className="register-card">
                <div className="register-header">
                    <h2 className="register-title">Rejestracja</h2>
                    <p className="register-subtitle">Utwórz nowe konto w systemie</p>
                </div>
                
                <form onSubmit={handleSubmit} className="register-form">
                    <div className="form-group">
                        <label htmlFor="username">Nazwa użytkownika</label>
                        <div className="input-wrapper">
                            <input
                                id="username"
                                type="text"
                                placeholder="Wprowadź login"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                                className="register-input"
                                autoComplete="username"
                            />
                        </div>
                    </div>
                    
                    <div className="form-group">
                        <label htmlFor="email">Adres email</label>
                        <div className="input-wrapper">
                            <input
                                id="email"
                                type="email"
                                placeholder="twoj@email.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="register-input"
                                autoComplete="email"
                            />
                        </div>
                    </div>
                    
                    <div className="form-group">
                        <label htmlFor="password">Hasło</label>
                        <div className="input-wrapper">
                            <input
                                id="password"
                                type="password"
                                placeholder="Minimum 6 znaków"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="register-input"
                                autoComplete="new-password"
                                minLength={6}
                            />
                        </div>
                    </div>
                    
                    <div className="form-group">
                        <label htmlFor="fullname">Imię i nazwisko (opcjonalne)</label>
                        <div className="input-wrapper">
                            <input
                                id="fullname"
                                type="text"
                                placeholder="Jan Kowalski"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="register-input"
                                autoComplete="name"
                            />
                        </div>
                    </div>
                    
                    <button 
                        type="submit" 
                        className={`register-button ${loading ? 'loading' : ''}`}
                        disabled={loading}
                    >
                        {loading ? '' : 'Zarejestruj się'}
                    </button>
                </form>
                
                {error && <div className="error-message">{error}</div>}
                {success && <div className="success-message">{success}</div>}
                
                <div className="register-footer">
                    <p className="register-footer-text">Masz już konto?</p>
                    <button 
                        onClick={() => navigate('/login')}
                        className="register-footer-link"
                        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                        Zaloguj się tutaj
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Register;