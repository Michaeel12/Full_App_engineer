import { useState, useEffect } from "react";
import axios from "axios";
import "./Group.css";
import { API_URL } from '../../config/api';

function Group() {
    const [groups, setGroups] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [editMode, setEditMode] = useState(false);
    const [editGroupId, setEditGroupId] = useState(null);
    const [editGroupName, setEditGroupName] = useState("");
    const [editGroupDescription, setEditGroupDescription] = useState("");

    const [contextMenu, setContextMenu] = useState({
        visible: false,
        x: 0,
        y: 0,
        groupId: null,
        adjustClass: ''
    });

    const ShowActions = (groupId) => {
        setContextMenu({
            visible: true,
            x: 0,
            y: 0,
            groupId: groupId,
            adjustClass: ''
        });
    };

    const [NewGroupModal, setNewGroupModal] = useState(false);
    const [NewGroupName, setNewGroupName] = useState("");
    const [NewGroupDescription, setNewGroupDescription] = useState("");

    const [AddUserToGroupModal, setAddUserToGroupModal] = useState(false);
    const [SelectedUsers, setSelectedUsers] = useState([]);
    const [AddUserToExistingGroupModal, setAddUserToExistingGroupModal] = useState(false);
    const [currentGroupId, setCurrentGroupId] = useState(null);
    const [ShowUsersModal, setShowUsersModal] = useState(false);

    const [groupUsers, setGroupUsers] = useState([]);


    useEffect(() => {
        const handleClick = () => setContextMenu({ ...contextMenu, visible: false });
        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, [contextMenu]);

    const handleContextMenu = (event, groupId) => {
        event.preventDefault();
        
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;
        const menuWidth = 250; // szacowana szerokość menu
        const menuHeight = 200; // szacowana wysokość menu
        
        let x = event.clientX;
        let y = event.clientY;
        let adjustClass = '';
        
        // Sprawdź, czy menu wychodzi poza prawy brzeg
        if (x + menuWidth > windowWidth) {
            adjustClass += ' adjust-left';
        }
        
        // Sprawdź, czy menu wychodzi poza dolny brzeg
        if (y + menuHeight > windowHeight) {
            adjustClass += ' adjust-up';
        }
        
        setContextMenu({
            visible: true,
            x: x,
            y: y,
            groupId: groupId,
            adjustClass: adjustClass.trim()
        });
    };

    useEffect(() => {
        fetchGroups();
        fetchUsers();
    }, []);

    const fetchGroups = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_URL}/groups`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setGroups(response.data);
        } catch (err) {
            setError("Błąd pobierania grup");
        } finally {
            setLoading(false);
        }
    };
   
    const handleEditGroup = async (id) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.put(`${API_URL}/groups/${id}`, {
                name: editGroupName,
                description: editGroupDescription
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setGroups(groups.map(group => group.id === id ? response.data : group));
        } catch (err) {
            setError("Błąd podczas edycji grupy");
        }
    };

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

     
    const toggleUserSelection = (userId) => {
        setSelectedUsers(prev => 
            prev.includes(userId) 
                ? prev.filter(id => id !== userId) 
                : [...prev, userId] 
        );
    };


    const showEditModal = (id) => {
        const group = groups.find(group => group.id === id);
        if (group) {
            setEditGroupId(id);
            setEditGroupName(group.name);
            setEditGroupDescription(group.description);
            setEditMode(true);
        }
    };



    const isGroupInEditMode = (id) => {
        return editMode && editGroupId === id;
    }

    const handleAddUsersToExistingGroup = async () => {
        if (SelectedUsers.length === 0) {
            setError("Wybierz przynajmniej jednego użytkownika");
            return;
        }

        try {
            const token = localStorage.getItem("token");
            await axios.post(`${API_URL}/groups/${currentGroupId}/add-users`, 
                SelectedUsers,
                {
                    headers: { 
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json' 
                    }
                }
            );
            
            setAddUserToExistingGroupModal(false);
            setSelectedUsers([]);
            setCurrentGroupId(null);
            setError(null);
            
            // Odśwież listę użytkowników grupy jeśli jest wyświetlona
            if (groupUsers.length > 0) {
                await handleShowUserInGroup(currentGroupId);
            }
            
            console.log("Użytkownicy dodani do grupy pomyślnie");
        } catch (err) {
            console.error("Błąd dodawania użytkowników:", err);
            setError("Błąd dodawania użytkowników do grupy");
        }
    };

    const handleShowUserInGroup = async (id) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_URL}/groups/${id}/users`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setGroupUsers(response.data);
            setCurrentGroupId(id);
            setShowUsersModal(true);
            setContextMenu({ ...contextMenu, visible: false });
        } catch (err) {
            console.error("Błąd pobierania użytkowników z grupy:", err);
            setError("Błąd pobierania użytkowników z grupy");
        }
    };

    const removeUserFromGroup = async (groupId, userId) => {
        try {
            const token = localStorage.getItem("token");
            await axios.delete(`${API_URL}/groups/${groupId}/remove-user/${userId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setGroupUsers(prev => prev.filter(user => user.id !== userId));
            setSelectedUsers(prev => prev.filter(id => id !== userId));
        } catch (err) {
            console.error("Błąd usuwania użytkownika z grupy:", err);
            setError("Błąd podczas usuwania użytkownika z grupy");
        }
    };

    const handleDeleteGroup = async (id) => {
       try {
                const token = localStorage.getItem("token");
                await axios.delete(`${API_URL}/groups/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                
                setGroups(groups.filter(group => group.id !== id));
            } catch (err) {
                console.error("Błąd usuwania grupy:", err);
                setError("Błąd podczas usuwania grupy");
            }
        };
 
    const ShowAddGroup = () => {
        setNewGroupModal(true);
    };
    const ShowAddUserToGroup = (id) => {
        setSelectedUsers([]);
        setAddUserToGroupModal(true);
    };

    const ShowAddUserToExistingGroup = (groupId) => {
        setCurrentGroupId(groupId);
        setSelectedUsers([]);
        setAddUserToExistingGroupModal(true);
        setContextMenu({ ...contextMenu, visible: false });
    };


const handleCreateGroup = async () => {
    // Walidacja
    if (!NewGroupName.trim()) {
        setError("Nazwa grupy jest wymagana");
        return;
    }

    try {
        const token = localStorage.getItem("token");
        
        // 1. Utwórz grupę
        const response = await axios.post(`${API_URL}/groups/create`, {
            name: NewGroupName,
            description: NewGroupDescription
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const newGroup = response.data;

        // 2. Dodaj użytkowników do grupy (jeśli wybrani)
        if (SelectedUsers.length > 0) {
            try {
                // POPRAW: endpoint oczekuje tablicy ID użytkowników, nie obiektu z kluczem "users"
                await axios.post(`${API_URL}/groups/${newGroup.id}/add-users`, 
                    SelectedUsers,
                    {
                        headers: { 
                            Authorization: `Bearer ${token}`,
                            'Content-Type': 'application/json' 
                        }
                    }
                );
                console.log("Użytkownicy dodani do grupy pomyślnie");
            } catch (userErr) {
                console.error("Błąd dodawania użytkowników:", userErr);
                setError("Błąd dodawania użytkowników do grupy");
                
            }
        }

        
        setGroups([...groups, newGroup]); 

        

        setNewGroupModal(false);
        setNewGroupName("");
        setNewGroupDescription("");
        setSelectedUsers([]); 
        setError(null); 

        console.log("Grupa utworzona pomyślnie:", newGroup);

    } catch (err) {
        console.error("Błąd tworzenia grupy:", err);
        setError(`Błąd tworzenia grupy: ${err.response?.data?.detail || err.message}`);
    }
}; // POPRAW: dodano brakujący nawias zamykający
    return (
        <>
        <div className="group-container">
            <div className="group-header">
                <h1>Zarządzanie Grupami</h1>
                <button className="add-group-btn" onClick={ShowAddGroup}>
                    Dodaj Nową Grupę
                </button>
            </div>

            {error && <div className="error-display">{error}</div>}
            {loading && <div className="loading-display">Ładowanie...</div>}

            {NewGroupModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>Utwórz Nową Grupę</h2>
                        
                        <div className="form-group">
                            <label>Nazwa grupy:</label>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Wprowadź nazwę grupy"
                                value={NewGroupName}
                                onChange={(e) => setNewGroupName(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label>Opis grupy:</label>
                            <textarea
                                className="form-textarea"
                                placeholder="Wprowadź opis grupy"
                                value={NewGroupDescription}
                                onChange={(e) => setNewGroupDescription(e.target.value)}
                            />
                        </div>

                        {SelectedUsers.length > 0 && (
                            <div className="selected-users-display">
                                <h4>Wybrani użytkownicy ({SelectedUsers.length}):</h4>
                                <div className="selected-users-tags">
                                    {SelectedUsers.map(userId => {
                                        const user = users.find(user => user.id === userId);
                                        return (
                                            <div key={userId} className="user-tag">
                                                {user?.username || `ID: ${userId}`}
                                                <button onClick={() => toggleUserSelection(userId)}>×</button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="form-group">
                            <button className="btn-secondary" onClick={ShowAddUserToGroup}>
                                Wybierz Użytkowników
                            </button>
                        </div>

                        <div className="button-group-end">
                            <button className="btn-create" onClick={handleCreateGroup}>
                                Utwórz Grupę
                            </button>
                            <button className="btn-cancel" onClick={() => setNewGroupModal(false)}>
                                Anuluj
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {AddUserToGroupModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>Wybierz Użytkowników</h2>
                        
                        <div className="user-selection-container">
                            {users.map(user => (
                                <div key={user.id} className="user-checkbox-item">
                                    <input
                                        type="checkbox"
                                        id={`user-${user.id}`}
                                        checked={SelectedUsers.includes(user.id)}
                                        onChange={() => toggleUserSelection(user.id)}
                                    />
                                    <label htmlFor={`user-${user.id}`}>
                                        {user.username}
                                    </label>
                                </div>
                            ))}
                        </div>

                        <div className="button-group-end">
                            <button className="btn-create" onClick={() => setAddUserToGroupModal(false)}>
                                Zatwierdź Wybór
                            </button>
                            <button className="btn-cancel" onClick={() => setAddUserToGroupModal(false)}>
                                Anuluj
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="table-container">
                <table className="groups-table">
                    <thead>
                        
                        <tr>
                            <th>ID</th>
                            <th>Nazwa</th>
                            <th>Opis</th>
                           {editMode && <th>Akcje</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {groups.length === 0 ? (
                            <tr>
                                <td colSpan={editMode ? "4" : "3"} className="no-groups-message">
                                    Brak grup do wyświetlenia
                                </td>
                            </tr>
                        ) : (
                            groups.map(group => (
                                <tr key={group.id} className="table-row-hover"
                                    onContextMenu={(e) => handleContextMenu(e, group.id)}
                                >
                                    <td className="table-cell-border">{group.id}</td>
                                    <td className="table-cell-border">
                                        {isGroupInEditMode(group.id) ? (
                                            <input
                                                type="text"
                                                className="edit-input"
                                                value={editGroupName}
                                                onChange={(e) => setEditGroupName(e.target.value)}
                                            />
                                        ) : (
                                            group.name
                                        )}
                                    </td>
                                    <td className="table-cell-border">
                                        {isGroupInEditMode(group.id) ? (
                                            <input
                                                type="text"
                                                className="edit-input"
                                                value={editGroupDescription}
                                                onChange={(e) => setEditGroupDescription(e.target.value)}
                                            />
                                        ) : (
                                            group.description
                                        )}
                                    </td>
                                    {editMode && (
                                        <td className="table-cell-border">
                                            <div className="actions-cell">
                                                {isGroupInEditMode(group.id) ? (
                                                    <>
                                                        <button className="save-edit-btn" onClick={() => handleEditGroup(group.id)}>
                                                            Zapisz
                                                        </button>
                                                        <button className="cancel-edit-btn" onClick={() => setEditMode(false)}>
                                                            Anuluj
                                                        </button>
                                                    </>
                                                ) : (
                                                    null
                                                )}
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            {contextMenu.visible && (
                <div
                    className={`context-menu ${contextMenu.adjustClass || ''}`}
                    style={{ top: contextMenu.y, left: contextMenu.x }}
                >
                    <div className="context-menu-item" onClick={() => { showEditModal(contextMenu.groupId); setContextMenu({ ...contextMenu, visible: false }); }}>
                        Edytuj Grupę
                    </div>

                    <div className="context-menu-item danger" onClick={() => { handleDeleteGroup(contextMenu.groupId); setContextMenu({ ...contextMenu, visible: false }); }}>
                        Usuń Grupę
                    </div>
                    
                    <div className="context-menu-item success" onClick={() => ShowAddUserToExistingGroup(contextMenu.groupId)}>
                        Dodaj Użytkownika do Grupy
                    </div>
                        
                    <div className="context-menu-item" onClick={() => { handleShowUserInGroup(contextMenu.groupId); setContextMenu({ ...contextMenu, visible: false }); }}>
                        Pokaż Użytkowników w Grupie
                    </div>
                </div>
            )}

            {AddUserToExistingGroupModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>Dodaj Użytkowników do Grupy</h2>
                        
                        <div className="user-selection-container">
                            {users.map(user => (
                                <div key={user.id} className="user-checkbox-item">
                                    <input
                                        type="checkbox"
                                        id={`existing-user-${user.id}`}
                                        checked={SelectedUsers.includes(user.id)}
                                        onChange={() => toggleUserSelection(user.id)}
                                    />
                                    <label htmlFor={`existing-user-${user.id}`}>
                                        {user.username}
                                    </label>
                                </div>
                            ))}
                        </div>

                        <div className="button-group-end">
                            <button className="btn-create" onClick={handleAddUsersToExistingGroup}>
                                Dodaj Użytkowników
                            </button>
                            <button className="btn-cancel" onClick={() => setAddUserToExistingGroupModal(false)}>
                                Anuluj
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {ShowUsersModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>Użytkownicy w Grupie</h2>
                        
                        {groupUsers.length === 0 ? (
                            <div className="no-users-message">
                                Brak użytkowników w tej grupie
                            </div>
                        ) : (
                            <div className="group-users-context-display">
                                <div className="users-list-context">
                                    {groupUsers.map(user => (
                                        <div key={user.id} className="user-item-context">
                                            <div className="user-info-context">
                                                <input
                                                    type="checkbox"
                                                    checked={SelectedUsers.includes(user.id)}
                                                    onChange={() => toggleUserSelection(user.id)}
                                                />
                                                <span className="user-name-context">{user.username}</span>
                                            </div>
                                            <button 
                                                className="remove-user-single-btn"
                                                onClick={() => removeUserFromGroup(currentGroupId, user.id)}
                                            >
                                                Usuń
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                
                                {SelectedUsers.length > 0 && (
                                    <button 
                                        className="remove-selected-users-btn"
                                        onClick={() => {
                                            SelectedUsers.forEach(userId => removeUserFromGroup(currentGroupId, userId));
                                            setSelectedUsers([]);
                                        }}
                                    >
                                        Usuń Wybranych Użytkowników ({SelectedUsers.length})
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="button-group-end">
                            <button className="btn-cancel" onClick={() => {
                                setShowUsersModal(false);
                                setGroupUsers([]);
                                setSelectedUsers([]);
                                setCurrentGroupId(null);
                            }}>
                                Zamknij
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
        </>
    );
}

export default Group;