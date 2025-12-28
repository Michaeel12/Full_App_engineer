import { useState, useEffect } from "react";
import axios from "axios";
import { API_URL } from '../../config/api';
import './Permission.css';

function Permission() {
    const [users, setUsers] = useState([]);
    const [permissions, setPermissions] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [PermissionView, setPermissionView] = useState(false);
    const [saving, setSaving] = useState(false);
    const [successMessage, setSuccessMessage] = useState(null);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(`${API_URL}/users/all`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setUsers(response.data);
            } catch (err) {
                setError("Błąd pobierania użytkowników");
            } finally {
                setLoading(false);
            }
        };
        fetchUsers();
    }, []);

    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape' && PermissionView) {
                setPermissionView(false);
            }
        };
        window.addEventListener('keydown', handleEscape);
        return () => window.removeEventListener('keydown', handleEscape);
    }, [PermissionView]);

    const handleShowPermissions = async (userId) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_URL}/permissions/${userId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log("Pobrane uprawnienia:", response.data);
            setPermissions(response.data);
            setPermissionView(true);
            setError(null);
            setSuccessMessage(null);
        } catch (err) {
            console.error("Błąd pobierania uprawnień:", err);
            setError("Błąd pobierania uprawnień");
        }
    };

    const handleSavePermissions = async () => {
        if (!permissions || !permissions.user_id) {
            setError("Brak danych użytkownika");
            return;
        }

        setSaving(true);
        setError(null);
        setSuccessMessage(null);

        try {
            const token = localStorage.getItem("token");
            
           
            const { id, user_id, ...permissionsToUpdate } = permissions;
            
            console.log("Wysyłanie uprawnień:", permissionsToUpdate);
            
            const response = await axios.patch(
                `${API_URL}/permissions/${user_id}`, 
                permissionsToUpdate,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );
            
            console.log("Odpowiedź serwera:", response.data);
            setSuccessMessage("Uprawnienia zostały zapisane!");
            
           
            setTimeout(() => {
                setSuccessMessage(null);
            }, 3000);
            
        } catch (err) {
            console.error("Błąd zapisywania uprawnień:", err);
            setError(err.response?.data?.detail || "Błąd zapisywania uprawnień");
        } finally {
            setSaving(false);
        }
    };

    const togglePermission = (key) => {
        setPermissions((prev) => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    const renderPermissions = () => {
        console.log("Renderowanie uprawnień:", permissions);
        
        if (!permissions || Object.keys(permissions).length === 0) {
            return <div className="no-permissions">Brak uprawnień do wyświetlenia</div>;
        }

        const permissionsList = [
            { key: 'can_create_ticket', label: 'Tworzenie ticketów' },
            { key: 'can_view_ticket', label: 'Przeglądanie ticketów' },
            { key: 'can_edit_ticket', label: 'Edycja ticketów' },
            { key: 'can_delete_ticket', label: 'Usuwanie ticketów' },
            { key: 'can_assign_ticket', label: 'Przypisywanie ticketów' },
            { key: 'can_add_guides', label: 'Dodawanie poradników' },
            { key: 'can_change_password', label: 'Zmiana hasła' },
            { key: 'can_change_username', label: 'Zmiana nazwy użytkownika' },
            { key: 'can_see_IP_address', label: 'Widoczność adresu IP' },
            { key: 'can_add_group_tickets', label: 'Dodawanie grupowych ticketów' },
            { key: 'can_view_SLA', label: 'Widoczność SLA' }
        ];

        console.log("Lista uprawnień do wyrenderowania:", permissionsList);

        return (
            <>
                <table className="permissions-table">
                    <thead>
                        <tr>
                            <th>Uprawnienie</th>
                            <th>Stan</th>
                        </tr>
                    </thead>
                    <tbody>
                        {permissionsList.map(perm => {
                            console.log(`Renderowanie wiersza dla: ${perm.key}`);
                            return (
                                <tr key={perm.key}>
                                    <td className="permission-name">{perm.label}</td>
                                    <td>
                                        <button className="btn btn-toggle" onClick={() => togglePermission(perm.key)}>
                                            <span className={`permission-status ${permissions[perm.key] ? 'active' : 'inactive'}`}>
                                                {permissions[perm.key] ? "Tak" : "Nie"}
                                            </span>
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                
                {successMessage && (
                    <div className="success-message">{successMessage}</div>
                )}
                
                <button 
                    className="btn btn-primary btn-save"
                    onClick={handleSavePermissions}
                    disabled={saving}
                    style={{marginTop: '20px', width: '100%'}}
                >
                    {saving ? 'Zapisywanie...' : 'Zapisz zmiany'}
                </button>
            </>
        );
    };

    if (loading) {
        return <div className="loading-message">Ładowanie użytkowników...</div>;
    }
    if (error) {
        return <div className="error-message">{error}</div>;
    }
    return (
        <div className="permission-container">
            <h2>Lista użytkowników</h2>
            <table className="users-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Nazwa</th>
                        <th>Akcje</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map(user => (
                        <tr key={user.id}>
                            <td>{user.id}</td>
                            <td>{user.username}</td>
                            <td>
                                <button 
                                    className="btn btn-primary btn-toggle"
                                    onClick={() => {
                                        handleShowPermissions(user.id);
                                        setPermissionView(!PermissionView);
                                    }}
                                >
                                    {PermissionView ? 'Ukryj uprawnienia' : 'Pokaż uprawnienia'}
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            
            {PermissionView && (
                <div 
                    className="permissions-section"
                    onClick={() => setPermissionView(false)}
                >
                    <div onClick={(e) => e.stopPropagation()}>
                        <button 
                            className="permissions-close-btn"
                            onClick={() => setPermissionView(false)}
                            title="Zamknij"
                        >
                            ×
                        </button>
                        <h3>Uprawnienia użytkownika</h3>
                        {renderPermissions()}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Permission;