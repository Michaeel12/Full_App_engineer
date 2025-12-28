import { useState, useEffect } from "react";
import axios from "axios";
import "./Users.css"; // Dodaj plik CSS
import { API_URL } from '../../config/api';

function DisplayUsers(){
    const [users, setUsers] = useState([]);
    const [editMode, setEditMode] = useState(false);
    const [loading, setLoading] = useState(true);
    const [editUserId, setEditUserId] = useState(null);
    const [error, setError] = useState(null);
    const [contextMenu, setContextMenu] = useState({
        visible: false,
        x: 0,
        y: 0,
        userId: null
    });

    const [editFullName, setEditFullName] = useState("");
    const [editUsername, setEditUsername] = useState("");
    const [editMail, setEditMail] = useState("");
    const [editRole, setEditRole] = useState("");
    const [editIsAdmin, setEditIsAdmin] = useState(false);
    const [editPassword, setEditPassword] = useState("");
    const [editStatus, setEditStatus] = useState(true);
    const [editDepartment, setEditDepartment] = useState("");

    // Stany dla modali
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [passwordModalUserId, setPasswordModalUserId] = useState(null);
    const [newPassword, setNewPassword] = useState("");
    const [selectedUserDetails, setSelectedUserDetails] = useState(null);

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

    // Ukryj menu kontekstowe przy kliknięciu gdziekolwiek
    useEffect(() => {
        const handleClick = () => setContextMenu({ ...contextMenu, visible: false });
        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, [contextMenu]);


    const handleContextMenu = (e, userId) => {
        e.preventDefault();
        setContextMenu({
            visible: true,
            x: e.pageX,
            y: e.pageY,
            userId: userId
        });
    };

    const handleEditUser = (userId) => {
        console.log("Edytuj użytkownika:", userId);
        
        const user = users.find(u => u.id === userId);
        if (user) {
            // Jeśli już edytujemy tego samego użytkownika, wyłącz edycję
            if (editUserId === userId && editMode) {
                handleCancelEdit();
            } else {
                // Rozpocznij edycję tego użytkownika
                setEditUserId(userId);
                setEditMode(true);
                setEditFullName(user.full_name || "");
                setEditUsername(user.username || "");
                setEditMail(user.email || "");
                setEditRole(user.role || "");
                setEditIsAdmin(user.is_admin || false);
                setEditPassword("");
                setEditStatus(user.is_active || true);
                setEditDepartment(user.department || "");
            }
        }
        setContextMenu({ ...contextMenu, visible: false });
    };

    // Funkcja sprawdzająca czy użytkownik jest edytowany
    const isUserBeingEdited = (userId) => {
        return editMode && editUserId === userId;
    };

    // Funkcja zapisywania zmian
    const handleSaveEdit = async () => {
        // Walidacja
        if (!editUserId) {
            setError("Błąd: Nie wybrano użytkownika do edycji");
            return;
        }

        try {
            const token = localStorage.getItem("token");
            console.log("Saving user:", editUserId); // Debug
            
            const updateData = {
                username: editUsername,
                email: editMail,
                full_name: editFullName,
                role: editRole,
                is_admin: editIsAdmin,
                is_active: editStatus,
                department: editDepartment
            };

            // Dodaj hasło tylko jeśli zostało wprowadzone
            if (editPassword.trim()) {
                updateData.password = editPassword;
            }

            const response = await axios.put(
                `${API_URL}/users/update-info-for-admin?user_id=${editUserId}`, 
                updateData, 
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            // Zaktualizuj lokalny stan
            setUsers(users.map(user => 
                user.id === editUserId 
                    ? response.data
                    : user
            ));

            handleCancelEdit();
            
        } catch (err) {
            console.error("Błąd aktualizacji użytkownika:", err);
            setError("Błąd podczas aktualizacji użytkownika");
        }
    };

    // Funkcja anulowania edycji
    const handleCancelEdit = () => {
        setEditMode(false);
        setEditUserId(null);
        setEditFullName("");
        setEditUsername("");
        setEditMail("");
        setEditRole("");
        setEditIsAdmin(false);
        setEditPassword("");
        setEditStatus(true);
        setEditDepartment("");
    };

    const handleChangePassword = (userId) => {
        setPasswordModalUserId(userId);
        setNewPassword("");
        setShowPasswordModal(true);
        setContextMenu({ ...contextMenu, visible: false });
    };

    const handlePasswordModalSave = async () => {
        if (!newPassword.trim()) {
            setError("Hasło nie może być puste");
            return;
        }
        
        try {
            await updateUserPassword(passwordModalUserId, newPassword.trim());
            setShowPasswordModal(false);
            setNewPassword("");
            setPasswordModalUserId(null);
        } catch (err) {
            console.error("Błąd zmiany hasła:", err);
        }
    };

    const handlePasswordModalCancel = () => {
        setShowPasswordModal(false);
        setNewPassword("");
        setPasswordModalUserId(null);
    };

    const updateUserPassword = async (userId, newPassword) => {
        try {
            const token = localStorage.getItem("token");
            await axios.put(
                `${API_URL}/users/update-info-for-admin-password?user_id=${userId}`, 
                { password: newPassword },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            alert("Hasło zostało zmienione pomyślnie");
        } catch (err) {
            console.error("Błąd zmiany hasła:", err);
            setError("Błąd podczas zmiany hasła");
        }
    };




    const handleDeleteUser = async (userId) => {
        if (window.confirm("Czy na pewno chcesz usunąć tego użytkownika?")) {
            try {
                const token = localStorage.getItem("token");
                await axios.delete(`${API_URL}/users/${userId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                // Usuń użytkownika z lokalnego stanu
                setUsers(users.filter(user => user.id !== userId));
                
                // Jeśli usuwamy aktualnie edytowanego użytkownika
                if (editUserId === userId) {
                    handleCancelEdit();
                }
            } catch (err) {
                console.error("Błąd usuwania użytkownika:", err);
                setError("Błąd podczas usuwania użytkownika");
            }
        }
        setContextMenu({ ...contextMenu, visible: false });
    };

    const handleViewDetails = (userId) => {
        const user = users.find(u => u.id === userId);
        if (user) {
            setSelectedUserDetails(user);
            setShowDetailsModal(true);
        }
        setContextMenu({ ...contextMenu, visible: false });
    };

    const handleDetailsModalClose = () => {
        setShowDetailsModal(false);
        setSelectedUserDetails(null);
    };

    return (
            <div className="users-container">
        <h2>Lista Użytkowników</h2>
        {loading && <p className="loading">Ładowanie...</p>}
        {error && <p style={{color: 'red'}}>{error}</p>}
        
        <div className="table-container">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Nazwa użytkownika</th>
                        <th>Email</th>
                        <th>Pełna nazwa</th>
                        <th>Dział</th>
                        <th>Rola</th>
                        <th>Status</th>
                        {editMode && (
                            <th>Akcje</th>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {users.map(user => (
                        <tr 
                            key={user.id}
                            onContextMenu={(e) => handleContextMenu(e, user.id)}
                            className={`user-row ${isUserBeingEdited(user.id) ? 'editing' : ''}`}
                        >
                            <td>{user.id}</td>
                            <td>
                                {isUserBeingEdited(user.id) ? (
                                    <input 
                                        type="text" 
                                        value={editUsername} 
                                        onChange={(e) => setEditUsername(e.target.value)}
                                        className="edit-input"
                                    />
                                ) : user.username}
                            </td>
                            <td>
                                {isUserBeingEdited(user.id) ? (
                                    <input 
                                        type="email" 
                                        value={editMail} 
                                        onChange={(e) => setEditMail(e.target.value)}
                                        className="edit-input"
                                    />
                                ) : user.email}
                            </td>
                            <td>
                                {isUserBeingEdited(user.id) ? (
                                    <input 
                                        type="text" 
                                        value={editFullName} 
                                        onChange={(e) => setEditFullName(e.target.value)}
                                        className="edit-input"
                                    />
                                ) : user.full_name}
                            </td>
                            <td>
                                {isUserBeingEdited(user.id) ? (
                                    <input
                                        type="text" 
                                        value={editDepartment} 
                                        onChange={(e) => setEditDepartment(e.target.value)}
                                        className="edit-input"
                                    />
                                ) : user.department}
                            </td>
                            <td>
                                {isUserBeingEdited(user.id) ? (
                                    <input 
                                        type="checkbox" 
                                        checked={editIsAdmin} 
                                        onChange={(e) => setEditIsAdmin(e.target.checked)}
                                    />
                                ) : (
                                    <span className={`status-badge ${user.is_admin ? 'status-admin' : ''}`}>
                                        {user.is_admin ? "Admin" : "User"}
                                    </span>
                                )}
                            </td>
                            <td>
                                {isUserBeingEdited(user.id) ? (
                                    <input 
                                        type="checkbox" 
                                        checked={editStatus} 
                                        onChange={(e) => setEditStatus(e.target.checked)}
                                    />
                                ) : (
                                    <span className={`status-badge ${user.is_active ? 'status-active' : 'status-inactive'}`}>
                                        {user.is_active ? "Aktywny" : "Nieaktywny"}
                                    </span>
                                )}
                            </td>
                            {
                                isUserBeingEdited(user.id) ? (
                                    <td>
                                        <button onClick={handleSaveEdit} className="save-btn-small">
                                            ✅
                                        </button>
                                        <button onClick={handleCancelEdit} className="cancel-btn-small">
                                            ❌
                                        </button>
                                    </td>
                                ) : null
                            }

                        </tr>
                    ))}
                </tbody>
            </table>
        </div>

            {/* Menu kontekstowe */}
            {contextMenu.visible && (
                <div 
                    className="context-menu"
                    style={{
                        position: 'absolute',
                        top: contextMenu.y,
                        left: contextMenu.x,
                        zIndex: 1000
                    }}
                >
                    <div className="context-menu-item" onClick={() => handleViewDetails(contextMenu.userId)}>
                        📋 Pokaż szczegóły
                    </div>
                    <div className="context-menu-item" onClick={() => handleEditUser(contextMenu.userId)}>
                        ✏️ Edytuj użytkownika
                    </div>
                    <div className="context-menu-item" onClick={() => handleChangePassword(contextMenu.userId)}>
                        🔑 Zmień hasło
                    </div>
                    <div className="context-menu-separator"></div>
                    <div className="context-menu-item danger" onClick={() => handleDeleteUser(contextMenu.userId)}>
                        🗑️ Usuń użytkownika
                    </div>
                </div>
            )}

            {/* Modal do zmiany hasła */}
            {showPasswordModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Zmiana hasła</h3>
                        <p>Wprowadź nowe hasło dla użytkownika:</p>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Nowe hasło"
                            className="modal-input"
                        />
                        <div className="modal-buttons">
                            <button onClick={handlePasswordModalSave} className="btn-save">
                                Zapisz
                            </button>
                            <button onClick={handlePasswordModalCancel} className="btn-cancel">
                                Anuluj
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal do wyświetlania szczegółów użytkownika */}
            {showDetailsModal && selectedUserDetails && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Szczegóły użytkownika</h3>
                        <div className="user-details">
                            <p><strong>ID:</strong> {selectedUserDetails.id}</p>
                            <p><strong>Nazwa:</strong> {selectedUserDetails.username}</p>
                            <p><strong>Email:</strong> {selectedUserDetails.email}</p>
                            <p><strong>Pełna nazwa:</strong> {selectedUserDetails.full_name || 'Brak'}</p>
                           
                            <p><strong>Dział:</strong> {selectedUserDetails.department || 'Brak'}</p>
                             
                            <p><strong>Admin:</strong> {selectedUserDetails.is_admin ? 'Tak' : 'Nie'}</p>
                            <p><strong>Aktywny:</strong> {selectedUserDetails.is_active ? 'Tak' : 'Nie'}</p>
                            <p><strong>Grupy:</strong> {
                            selectedUserDetails.groups && selectedUserDetails.groups.length > 0 
                                ? selectedUserDetails.groups.map(g => g.name).join(', ') 
                                : 'Brak'
                            }</p>
                        </div>
                        <div className="modal-buttons">
                            <button onClick={handleDetailsModalClose} className="btn-cancel">
                                Zamknij
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DisplayUsers;