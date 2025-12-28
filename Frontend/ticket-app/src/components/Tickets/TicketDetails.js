import { useParams, useNavigate} from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import Comments from './comments';
import './TicketDetails.css';
import { API_URL } from '../../config/api';

function TicketDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [attachments, setAttachments] = useState([]);
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewFile, setPreviewFile] = useState(null);
  const [showPossibleOwners, setShowPossibleOwners] = useState(false);



  // Nowe stany dla edycji statusu
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [isEditingPriority, setIsEditingPriority] = useState(false);
  const [newPriority, setNewPriority] = useState(ticket?.priority || "low");
  const [newStatusValue, setNewStatusValue] = useState("");
  const [newSLAValue, setNewSLAValue] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [userPermissions, setUserPermissions] = useState(null);
  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  

  // Dostępne statusy
  const statusOptions = [
    { value: "open", label: "Otwarte" },
    { value: "in_progress", label: "W trakcie" }, 
    { value: "resolved", label: "Rozwiązane" },
    { value: "closed", label: "Zamknięte" }
  ];



    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(`${API_URL}/users/all`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                
                // Pobierz uprawnienia dla każdego użytkownika
                const usersWithPermissions = await Promise.all(
                    response.data.map(async (user) => {
                        try {
                            const permResponse = await axios.get(`${API_URL}/permissions/${user.id}`, {
                                headers: { Authorization: `Bearer ${token}` }
                            });
                            return { ...user, permissions: permResponse.data };
                        } catch (err) {
                            console.error(`Błąd pobierania uprawnień dla użytkownika ${user.id}:`, err);
                            return { ...user, permissions: null };
                        }
                    })
                );
                
                setUsers(usersWithPermissions);
            } catch (err) {
                setError("Błąd pobierania użytkowników");
            } finally {
                setLoading(false);
            }
        };
        fetchUsers();
    }, []);


  const canEditPriority = (priority) => {
    const validPriorities = ['low', 'medium', 'high'];
    return validPriorities.includes(priority);
  };

  const isValidNewPriority = (priority) => {
    const validPriorities = ['low', 'medium', 'high'];
    return validPriorities.includes(priority);
  };

  const isImage = (filename) => {
    const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'];
    return imageExtensions.some(ext => filename.toLowerCase().endsWith(ext));
  };

  const isPDF = (filename) => {
    return filename.toLowerCase().endsWith('.pdf');
  };

  const handlePreview = (attachment) => {
    setPreviewFile(attachment);
  };
  //Funkcja aktulizacji priorytetu
  const handlePriorityUpdate = async (newPriority) => {
    if (!isValidNewPriority(newPriority) || newPriority === ticket.priority) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.put(`${API_URL}/tickets/${id}`, 
        { priority: newPriority,
          SLA: getSLAValue(newPriority),
          updated_at: new Date().toISOString()
         }, 
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setTicket(prev => ({ ...prev, priority: newPriority }));
      alert("Priorytet został zaktualizowany pomyślnie!");
    } catch (error) {
      console.error("Błąd aktualizacji priorytetu:", error);
      alert("Błąd podczas aktualizacji priorytetu!");
    }
  };

  const cancelPriorityEdit = () => {
    setNewPriority(ticket.priority);
    setIsEditingPriority(false);
  };

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'low': return '#28a745';
      case 'medium': return '#ffc107';
      case 'high': return '#dc3545';
      default: return '#007bff';
    }
  };

  const getPriorityLabel = (priority) => {
  switch (priority?.toLowerCase()) {
    case 'low': return 'Niski';
    case 'medium': return 'Średni';
    case 'high': return 'Wysoki';
    default: return priority;
  }
};

  // Funkcja do aktualizacji statusu
  
  const handleStatusUpdate = async () => {
    if (!newStatusValue || newStatusValue === ticket.status) {
      setIsEditingStatus(false);
      return;
    }

    setStatusUpdateLoading(true);
    try {
      const token = localStorage.getItem("token");
      
      const response = await axios.put(`${API_URL}/tickets/${id}`, 
        { status: newStatusValue,
          updated_at: new Date().toISOString()
         }, 
        {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      // Aktualizuj lokalny stan
      setTicket(prev => ({ ...prev, status: newStatusValue }));
      setIsEditingStatus(false);
      
      alert("Status został zaktualizowany pomyślnie!");
      
    } catch (error) {
      console.error("Błąd aktualizacji statusu:", error);
      alert("Błąd podczas aktualizacji statusu!");
      setNewStatusValue(ticket.status); // Przywróć poprzedni status
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  // Funkcja anulująca edycję statusu
  const cancelStatusEdit = () => {
    setNewStatusValue(ticket.status);
    setIsEditingStatus(false);
  };

  // Funkcja pomocnicza do kolorów statusów
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'open': return '#dc3545';
      case 'in_progress': return '#ffc107';
      case 'resolved': return '#28a745';
      case 'closed': return '#6c757d';
      default: return '#007bff';
    }
  };

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        const token = localStorage.getItem("token");
        
        // Pobierz dane ticketu
        const response = await axios.get(`${API_URL}/tickets/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTicket(response.data);
        setNewStatusValue(response.data.status); // Ustaw aktualny status

        // Pobierz dane użytkownika
        try {
          const userRes = await axios.get(`${API_URL}/users/infoaboutme`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setCurrentUser(userRes.data);
          
          // Pobierz uprawnienia użytkownika
          try {
            const permRes = await axios.get(`${API_URL}/permissions/me`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            setUserPermissions(permRes.data);
          } catch (permErr) {
            console.error("Błąd pobierania uprawnień użytkownika:", permErr);
          }
        } catch (userErr) {
          console.error("Błąd pobierania danych użytkownika:", userErr);
        }
  
        // Pobierz załączniki
        try {
          const attRes = await axios.get(`${API_URL}/ticketattachments/ticket/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setAttachments(attRes.data);
        } catch (attErr) {
         
          if (attErr.response && attErr.response.status === 404) {
            setAttachments([]);
          } else {
          
            setAttachments([]);
          }
        }
      } catch (err) {
        setTicket(null);
        setAttachments([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTicket();
  }, [id]);

  const getSLAValue = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'low':
        return "72 godziny";
      case 'medium':
        return "48 godzin";
      case 'high':
        return "24 godziny";

    }
  };

  const handleAssigneeChange = async (newAssigneeId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API_URL}/tickets/change-assignee`, {
        ticket_id: ticket.id,
        assignee_id: newAssigneeId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTicket(response.data);
      alert("Przypisanie zostało zaktualizowane pomyślnie!");
    } catch (error) {
      console.error("Błąd aktualizacji przypisania:", error);
      alert("Błąd podczas aktualizacji przypisania!");
    }
  };

  const can_be_assigned = (user) => {
    return user.is_admin || (userPermissions && userPermissions.can_assign_ticket);
  }





  if (loading) return <div className="loading-container"><span>Ładowanie...</span><div className="loading-spinner"></div></div>;
  if (!ticket) return <div className="error-container"><div className="error-icon">⚠️</div><p className="error-message">Nie znaleziono zgłoszenia</p></div>;

  return (
    <div className="ticket-details-container">
      <div className="back-button-container">
        <button onClick={() => navigate(-1)} className="back-button">
          Powrót do listy zgłoszeń
        </button>
      </div>
      
      <div className="ticket-content">
        <div className="ticket-header">
          <h2 className="ticket-title">Szczegóły zgłoszenia #{ticket.id}</h2>
        </div>
        
        <div className="info-field">
          <span className="info-label">Tytuł:</span>
          <span className="info-value">{ticket.title}</span>
        </div>
        
        <div className="info-field">
          <span className="info-label">Opis:</span>
          <span className="info-value">{ticket.description}</span>
        </div>
        
        {/* Edytowalny status dla użytkowników z uprawnieniami */}
        <div className="info-field">
          <span className="info-label">Status:</span>
          {(currentUser?.is_admin || userPermissions?.can_edit_ticket) ? (
            isEditingStatus ? (
              <div className="edit-controls">
                <select
                  value={newStatusValue}
                  onChange={(e) => setNewStatusValue(e.target.value)}
                  className="edit-select"
                  disabled={statusUpdateLoading}
                >
                  {statusOptions.map(status => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleStatusUpdate}
                  disabled={statusUpdateLoading}
                  className="btn btn-save"
                >
                  {statusUpdateLoading ? "Zapisywanie..." : "Zapisz"}
                </button>
                <button
                  onClick={cancelStatusEdit}
                  disabled={statusUpdateLoading}
                  className="btn btn-cancel"
                >
                  Anuluj
                </button>
              </div>
            ) : (
              <div className="editable-field">
                <span className={`details-status-badge details-status-${ticket.status?.toLowerCase().replace('_', '-')}`}>
                  {statusOptions.find(s => s.value === ticket.status)?.label || ticket.status}
                </span>
                <button
                  onClick={() => setIsEditingStatus(true)}
                  className="btn btn-edit"
                >
                  Edytuj
                </button>
              </div>
            )
          ) : (
            <span className={`details-status-badge details-status-${ticket.status?.toLowerCase().replace('_', '-')}`}>
              {statusOptions.find(s => s.value === ticket.status)?.label || ticket.status}
            </span>
          )}
        </div>
                
        <div className="info-field">
          <span className="info-label">Priorytet:</span>
          {(currentUser?.is_admin || userPermissions?.can_edit_ticket) ? (
            isEditingPriority ? (
              <div className="edit-controls">
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="edit-select"
                >
                  <option value="low">Niski</option>
                  <option value="medium">Średni</option>
                  <option value="high">Wysoki</option>
                </select>
                <button
                  onClick={async () => {
                    await handlePriorityUpdate(newPriority);
                    setIsEditingPriority(false);
                  }}
                  className="btn btn-save"
                >
                  Zapisz
                </button>
                <button
                  onClick={cancelPriorityEdit}
                  className="btn btn-cancel"
                >
                  Anuluj
                </button>
              </div>
            ) : (
              <div className="editable-field">
                <span className={`details-priority-badge details-priority-${ticket.priority?.toLowerCase()}`}>
                  {getPriorityLabel(ticket.priority)}
                </span>
                <button
                  onClick={() => {
                    setIsEditingPriority(true);
                    setNewPriority(ticket.priority);
                  }}
                  className="btn btn-edit"
                >
                  Edytuj
                </button>
              </div>
            )
          ) : (
            <span className={`details-priority-badge details-priority-${ticket.priority?.toLowerCase()}`}>
              {getPriorityLabel(ticket.priority)}
            </span>
          )}
        </div>
        
        <div className="info-field">
          <span className="info-label">Działy:</span>
          <span className="info-value">{ticket.departments}</span>
        </div>

        <div className="info-field">
          <span className="info-label">SLA:</span>
          <span className="info-value">{ticket.SLA || getSLAValue(ticket.priority)}</span>
        </div>

        {(currentUser?.is_admin || userPermissions?.can_see_IP_address) && (
          <div className="info-field">
            <span className="info-label">IP klienta:</span>
            <span className="info-value">{ticket.client_ip || "Brak"}</span>
          </div>
        )}

        <div className="info-field">
          <span className="info-label">Kategoria:</span>
          <span className="info-value">{ticket.category}</span>
        </div>

       
        <div className="info-field">
          <span className="info-label">Przypisany do:</span>
          <span className="info-value">
            {ticket.assignee_id 
              ? (() => {
                  const assignedUser = users.find(u => u.id === ticket.assignee_id);
                  return assignedUser ? (assignedUser.full_name || assignedUser.username) : `User #${ticket.assignee_id}`;
                })()
              : "Brak"}
          </span>
        </div>


        <div className="info-field">
          <span className="info-label">Akcje:</span>
          {(currentUser?.is_admin || userPermissions?.can_assign_ticket) && (
            <div className="info-value">
              {ticket?.assignee_id == null ? (
                <button
                  onClick={() => handleAssigneeChange(currentUser.id)}
                  className="btn btn-save"
                >
                  Zablokuj
                </button>
              ) : (
                <button
                  onClick={() => handleAssigneeChange(null)}
                  className="btn btn-cancel"
                >
                  Odblokuj
                </button>
              )}
              <button onClick={() => setShowPossibleOwners(true)} className="btn btn-choose-owner">
                Wybierz właściciela
              </button>
              {showPossibleOwners && (
                <div className="possible-owners">
                  <h3>Możliwe osoby do przypisania:</h3>
                  <ul className="owners-list">
                    {users
                      .filter(user => user.is_admin || (user.permissions && user.permissions.can_assign_ticket))
                      .map(user => (
                        <li key={user.id} className="owner-item">
                          {user.full_name || user.username}
                          <button onClick={() => handleAssigneeChange(user.id)} className="btn btn-assign">
                            Przypisz
                          </button>
                        </li>
                      ))
                    }
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="info-field">
          <span className="info-label">Data utworzenia:</span>
          <span className="info-value">{new Date(ticket.created_at).toLocaleString()}</span>
        </div>
        {attachments.length > 0 && (
          <div className="attachments-section">
            <h3 className="attachments-title">Załączniki</h3>
            <div className="attachments-grid">
              {attachments.map((attachment) => (
                <div key={attachment.id} className="attachment-card">
                  <div className="attachment-filename">
                    {attachment.filename}
                  </div>
                  
                  {isImage(attachment.filename) && (
                    <div className="attachment-preview">
                      <img 
                        src={`${API_URL}/ticketattachments/download/${attachment.id}`}
                        alt={attachment.filename}
                        className="attachment-image"
                        onClick={() => handlePreview(attachment)}
                      />
                    </div>
                  )}
                  
                  {isPDF(attachment.filename) && (
                    <div 
                      className="attachment-icon-preview"
                      onClick={() => handlePreview(attachment)}
                    >
                      <div className="attachment-icon">📄</div>
                      <div className="attachment-type-label">Kliknij aby podejrzeć PDF</div>
                    </div>
                  )}
                  
                  {!isImage(attachment.filename) && !isPDF(attachment.filename) && (
                    <div className="attachment-icon-preview">
                      <div className="attachment-icon">📎</div>
                      <div className="attachment-type-label">Plik</div>
                    </div>
                  )}
                  
                  <div className="attachment-actions">
                    <a
                      href={`${API_URL}/ticketattachments/download/${attachment.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="attachment-btn attachment-btn-download"
                    >
                      Pobierz
                    </a>
                    {(isImage(attachment.filename) || isPDF(attachment.filename)) && (
                      <button
                        onClick={() => handlePreview(attachment)}
                        className="attachment-btn attachment-btn-preview"
                      >
                        Podgląd
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Sekcja komentarzy */}
        <div className="comments-section">
          <Comments ticketId={id} />
        </div>
      </div>
      
      {/* Modal podglądu pliku */}
      {previewFile && (
        <div className="preview-modal">
          <div className="preview-content">
            <button
              onClick={() => setPreviewFile(null)}
              className="preview-close"
            >
              ×
            </button>
            
            <h3 className="preview-title">
              {previewFile.filename}
            </h3>
            
            {isImage(previewFile.filename) && (
              <img 
                src={`${API_URL}/ticketattachments/download/${previewFile.id}`}
                alt={previewFile.filename}
                className="preview-image"
              />
            )}
            
            {isPDF(previewFile.filename) && (
              <iframe
                src={`${API_URL}/ticketattachments/download/${previewFile.id}`}
                className="preview-pdf"
                title={previewFile.filename}
              />
            )}
            
            <div className="preview-download">
              <a
                href={`${API_URL}/ticketattachments/download/${previewFile.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="preview-download-btn"
              >
                Pobierz plik
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default TicketDetails;