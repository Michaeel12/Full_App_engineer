import { useState, useEffect } from "react";
import axios from "axios";
import "./me.css";
import { API_URL } from '../../config/api';

function InfoAboutMe() {
    const [fullName, setFullName] = useState("");
    const [username, setUsername] = useState("");
    const [isAdmin, setIsAdmin] = useState(false);
    const [role, setRole] = useState("");
    const [editUsername, setEditUsername] = useState("");
    const [mail, setMail] = useState("");
    const [departments, setDepartments] = useState("");
    const [userPermissions, setUserPermissions] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editMode, setEditMode] = useState(false);
    const [changePasswordMode, setChangePasswordMode] = useState(false);
    const [user, setUser] = useState(null);
    
    // Stany dla edycji danych
    const [editFullName, setEditFullName] = useState("");
    const [editMail, setEditMail] = useState("");
    
    // Stany dla zmiany hasła
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [userGroups, setUserGroup] = useState([]);

    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
    const fetchUserData = async () => {
        try {
            const token = localStorage.getItem("token");
            const userRes = await axios.get(`${API_URL}/users/infoaboutme`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const user = userRes.data;
            setFullName(user.full_name ?? "Użytkownik");
            setUsername(user.username ?? "brak");
            setIsAdmin(user.is_admin ?? false);
            setUser(user.id ? user : null);
            setRole(user.role ?? "brak");
            setMail(user.email ?? "brak");
            setDepartments(user.department ?? "brak");
            
            // Ustaw wartości dla edycji
            setEditFullName(user.full_name ?? "");
            setEditUsername(user.username ?? "");  
            setEditMail(user.email ?? "");
        } catch (error) {
            console.error("Błąd pobierania danych użytkownika:", error);
            setFullName("Użytkownik");
        } finally {
            setLoading(false);
        }
    };
    fetchUserData();
    fetchUserGroup();
    fetchUserPermissions();
}, []);

    const fetchUserGroup = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log("User data:", response.data);
      
      setUserGroup(response.data.groups || []);
    } catch (error) {
      console.error("Błąd pobierania grup użytkownika:", error);
    }
  };

  const fetchUserPermissions = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/permissions/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log("User permissions:", response.data);
      setUserPermissions(response.data);
    } catch (error) {
      console.error("Błąd pobierania uprawnień użytkownika:", error);
    }
  };

const handleEditSubmit = async () => {
    setError("");
    setSuccess("");
    
    try {
        const token = localStorage.getItem("token");
        const response = await axios.post(`${API_URL}/users/update-info`, {
            email: editMail,
            full_name: editFullName,
            username: editUsername
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        // Aktualizuj wyświetlane dane
        setFullName(response.data.full_name ?? "Użytkownik");
        setMail(response.data.email ?? "brak");
        setUsername(response.data.username ?? "brak");
        
        setEditMode(false);
        setSuccess("Dane zostały zaktualizowane pomyślnie!");
    } catch (error) {
        setError("Błąd podczas aktualizacji danych.");
        console.error("Błąd aktualizacji:", error);
    }
};

const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!oldPassword) {
        setError("Musisz podać stare hasło!");
        return;
    }

    if (!newPassword) {
        setError("Musisz podać nowe hasło!");
        return;
    }
    if (newPassword !== confirmPassword) {
        setError("Nowe hasło i potwierdzenie nie są identyczne!");
        return;
    }

    if (newPassword === oldPassword) {
        setError("Nowe hasło nie może być takie samo jak stare!");
        return;
    }

    if (newPassword.length < 6) {
        setError("Hasło musi mieć co najmniej 6 znaków!");
        return;
    }
    
    try {
        const token = localStorage.getItem("token");
        await axios.post(`${API_URL}/users/change-password`, {}, {
            params: {
                old_password: oldPassword,
                new_password: newPassword
            },
            headers: { Authorization: `Bearer ${token}` }
        });
        
        setChangePasswordMode(false);
        setNewPassword("");
        setConfirmPassword("");
        setSuccess("Hasło zostało zmienione pomyślnie!");
    } catch (error) {
        // Wykorzystanie szczegółowych błędów z backendu
        if (error.response) {
            switch (error.response.status) {
                case 401:
                    
                    setError("Nieprawidłowe aktualne hasło!");
                    break;
                case 400:
                    if (error.response.data.detail?.includes("same")) {
                        setError("Nowe hasło nie może być takie samo jak aktualne!");
                    } else {
                        setError("Błędne dane wejściowe!");
                    }
                    break;
                case 404:
                    setError("Użytkownik nie został znaleziony!");
                    break;
                case 422:
                    setError("Nieprawidłowe dane - sprawdź wszystkie pola!");
                    break;
                default:
                    setError(`Błąd serwera: ${error.response.data.detail || "Nieznany błąd"}`);
            }
        } else {
            setError("Błąd połączenia z serwerem!");
        }
        console.error("Błąd zmiany hasła:", error);
    }
};
    
    if (loading) {
        return <div className="loading fade-in">Ładowanie profilu użytkownika...</div>;
    }
    
    // Funkcja do generowania inicjałów
    const getInitials = (name) => {
        return name.split(' ')
            .map(word => word.charAt(0))
            .join('')
            .toUpperCase()
            .slice(0, 2) || username.charAt(0).toUpperCase();
    };
    
    // Funkcja do tłumaczenia roli
    const translateRole = (roleEn) => {
        const roleTranslations = {
            'employee': 'Pracownik',
            'administrator': 'Administrator',
            'admin': 'Administrator',
            'manager': 'Menedżer',
            'brak': 'Brak'
        };
        return roleTranslations[roleEn?.toLowerCase()] || roleEn;
    };
    
    return (
        <div className="profile-container fade-in">
            <div className="profile-header">
                <div className="profile-avatar">
                    {getInitials(fullName !== "Użytkownik" ? fullName : username)}
                </div>
                <h1 className="profile-name">
                    {fullName !== "Użytkownik" ? fullName : username}
                </h1>
                <div className="profile-email">{mail}</div>
                <div className="profile-badges">
                    <span className={`badge ${isAdmin ? 'admin' : 'employee'}`}>
                        {isAdmin ? 'Administrator' : 'Użytkownik'}
                    </span>
                    <span className="badge active">
                        Aktywny
                    </span>
                    {departments !== "brak" && (
                        <span className="badge">
                            {departments}
                        </span>
                    )}
                </div>
            </div>

            <div className="profile-content">
                {success && (
                    <div style={{ 
                        backgroundColor: '#d4edda', 
                        color: '#155724', 
                        padding: '12px 20px', 
                        borderLeft: '4px solid #28a745',
                        margin: '0'
                    }}>
                        {success}
                    </div>
                )}
                {error && (
                    <div style={{ 
                        backgroundColor: '#f8d7da', 
                        color: '#721c24', 
                        padding: '12px 20px', 
                        borderLeft: '4px solid #dc3545',
                        margin: '0'
                    }}>
                        {error}
                    </div>
                )}

                {!changePasswordMode ? (
                    <div className="profile-tab-content">
                        <div className="info-grid">
                            <div className="info-card slide-up">
                                <h3>
                                    <span className="info-card-icon"></span>
                                    Informacje osobiste
                                </h3>
                                <div className="info-item">
                                    <span className="info-label">Nazwa użytkownika</span>
                                    {editMode && userPermissions?.can_change_username ? (
                                        <input
                                            type="text"
                                            value={editUsername}
                                            onChange={(e) => setEditUsername(e.target.value)}
                                            style={{ 
                                                padding: '8px 12px',
                                                border: '2px solid #dee2e6',
                                                borderRadius: '8px',
                                                fontSize: '14px',
                                                maxWidth: '200px'
                                            }}
                                        />
                                    ) : (
                                        <span className="info-value">{username}</span>
                                    )}                                    
                                </div>
                                    
                                <div className="info-item">
                                    <span className="info-label">Imię i nazwisko</span>
                                    {editMode ? (
                                        <input
                                            type="text"
                                            value={editFullName}
                                            onChange={(e) => setEditFullName(e.target.value)}
                                            style={{ 
                                                padding: '8px 12px',
                                                border: '2px solid #dee2e6',
                                                borderRadius: '8px',
                                                fontSize: '14px',
                                                maxWidth: '200px'
                                            }}
                                        />
                                    ) : (
                                        <span className="info-value">{fullName}</span>
                                    )}
                                </div>
                                <div className="info-item">
                                    <span className="info-label">Email</span>
                                    {editMode ? (
                                        <input
                                            type="email"
                                            value={editMail}
                                            onChange={(e) => setEditMail(e.target.value)}
                                            style={{ 
                                                padding: '8px 12px',
                                                border: '2px solid #dee2e6',
                                                borderRadius: '8px',
                                                fontSize: '14px',
                                                maxWidth: '200px'
                                            }}
                                        />
                                    ) : (
                                        <span className="info-value">{mail}</span>
                                    )}
                                </div>
                                <div className="info-item">
                                    <span className="info-label">Należy do grup</span>
                                    <span className="info-value">
                                        {userGroups.length > 0 ? `Tak (${userGroups.map(group => group.name).join(", ")})` : "Nie"}
                                    </span>
                                </div>

                            </div>

                            <div className="info-card slide-up" style={{ animationDelay: '0.1s' }}>
                                <h3>
                                    <span className="info-card-icon"></span>
                                    Rola organizacyjna
                                </h3>
                                <div className="info-item">
                                    <span className="info-label">Rola</span>
                                    <span className="info-value">{translateRole(role)}</span>
                                </div>
                                <div className="info-item">
                                    <span className="info-label">Status</span>
                                    <span className="info-value">
                                        {isAdmin ? 'Administrator' : 'Użytkownik'}
                                    </span>
                                </div>
                                <div className="info-item">
                                    <span className="info-label">Dział</span>
                                    <span className="info-value">{departments}</span>
                                </div>
                            </div>
                        </div>

                        <div className="action-buttons">
                            {!editMode ? (
                                <>
                                    <button 
                                        className="action-btn primary"
                                        onClick={() => setEditMode(true)}
                                    >
                                        Edytuj dane
                                    </button>
                                    {userPermissions?.can_change_password && (
                                    <button 
                                        className="action-btn secondary"
                                        onClick={() => setChangePasswordMode(true)}
                                    >
                                        Zmień hasło
                                    </button>
                                    )}
                                </>
                            ) : (
                                <>
                                    <button 
                                        className="action-btn primary"
                                        onClick={handleEditSubmit}
                                    >
                                        Zapisz zmiany
                                    </button>
                                    <button 
                                        className="action-btn secondary"
                                        onClick={() => {
                                            setEditMode(false);
                                            setEditFullName(fullName === "Użytkownik" ? "" : fullName);
                                            setEditMail(mail === "brak" ? "" : mail);
                                            setEditUsername(username === "brak" ? "" : username);
                                        }}
                                    >
                                        Anuluj
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="profile-tab-content">
                        <div className="info-card">
                            <h3>
                                <span className="info-card-icon"></span>
                                Zmiana hasła
                            </h3>
                            <form onSubmit={handlePasswordSubmit}>
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ 
                                        display: 'block', 
                                        marginBottom: '8px', 
                                        fontWeight: '600',
                                        color: '#2c3e50' 
                                    }}>
                                        Aktualne hasło:
                                    </label>
                                    <input
                                        type="password"
                                        value={oldPassword}
                                        onChange={(e) => setOldPassword(e.target.value)}
                                        required
                                        style={{
                                            width: '100%',
                                            padding: '12px 16px',
                                            border: '2px solid #dee2e6',
                                            borderRadius: '8px',
                                            fontSize: '14px',
                                            transition: 'border-color 0.3s ease',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                                
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ 
                                        display: 'block', 
                                        marginBottom: '8px', 
                                        fontWeight: '600',
                                        color: '#2c3e50' 
                                    }}>
                                        Nowe hasło:
                                    </label>
                                    <input
                                        type="password"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        required
                                        style={{
                                            width: '100%',
                                            padding: '12px 16px',
                                            border: '2px solid #dee2e6',
                                            borderRadius: '8px',
                                            fontSize: '14px',
                                            transition: 'border-color 0.3s ease',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>
                                
                                <div style={{ marginBottom: '30px' }}>
                                    <label style={{ 
                                        display: 'block', 
                                        marginBottom: '8px', 
                                        fontWeight: '600',
                                        color: '#2c3e50' 
                                    }}>
                                        Potwierdź nowe hasło:
                                    </label>
                                    <input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                        style={{
                                            width: '100%',
                                            padding: '12px 16px',
                                            border: '2px solid #dee2e6',
                                            borderRadius: '8px',
                                            fontSize: '14px',
                                            transition: 'border-color 0.3s ease',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>

                                <div className="action-buttons">
                                    <button type="submit" className="action-btn primary">
                                        Zmień hasło
                                    </button>
                                    <button 
                                        type="button"
                                        className="action-btn secondary"
                                        onClick={() => {
                                            setChangePasswordMode(false);
                                            setOldPassword("");
                                            setNewPassword("");
                                            setConfirmPassword("");
                                        }}
                                    >
                                        Anuluj
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default InfoAboutMe;
