import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import "./AllTickets.css";
import { API_URL } from '../../config/api';

function AllTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
 const [allTickets, setAllTickets] = useState([])
  const [showOnlyOpenTickets, setShowOnlyOpenTickets] = useState(true);
  const [showOnlyInProgressTickets, setShowOnlyInProgressTickets] = useState(false);
  const [showOnlyClosedTickets, setShowOnlyClosedTickets] = useState(false);
  const [showAllTickets, setShowAllTickets] = useState(false);
  const [error, setError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState({}); // Mapa użytkowników {user_id: user_data}
  const [groups, setGroups] = useState([]); // Lista grup

  const navigate = useNavigate();

  useEffect(() => {
    fetchCurrentUser();
    fetchAllTickets();
    fetchGroups();
    //fetchAllUsers();
  }, []);

  const fetchAllUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      
      // Pobierz wszystkich użytkowników (potrzebny endpoint /users/ w backend)
      const response = await axios.get(`${API_URL}/users/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Stwórz mapę użytkowników {user_id: user_data}
      const usersMap = {};
      response.data.forEach(user => {
        usersMap[user.id] = user;
      });
      setUsers(usersMap);
      
    } catch (error) {
      console.error("Błąd podczas pobierania użytkowników:", error);
      // Jeśli endpoint nie istnieje, możemy pobrać użytkowników jeden po jednym
      fetchUsersForTickets();
    }
  };

  const showOpenTickets = () => {
    setShowOnlyOpenTickets(true);
    setShowOnlyInProgressTickets(false);
    setShowOnlyClosedTickets(false);
    setShowAllTickets(false);

    const filteredTickets = allTickets.filter(ticket => ticket.status.toLowerCase() === 'open');
    setTickets(filteredTickets);
  }

  const showInProgressTickets = () => {
    setShowOnlyOpenTickets(false);
    setShowOnlyInProgressTickets(true);
    setShowOnlyClosedTickets(false);
    setShowAllTickets(false);
    const filteredTickets = allTickets.filter(ticket => ticket.status.toLowerCase() === 'in_progress');
    setTickets(filteredTickets);
  }
  const showClosedTickets = () => {
    setShowOnlyOpenTickets(false);
    setShowOnlyInProgressTickets(false);
    setShowOnlyClosedTickets(true);
    setShowAllTickets(false);
    const filteredTickets = allTickets.filter(ticket => ticket.status.toLowerCase() === 'closed');
    setTickets(filteredTickets);
  }

  const showAllTicketsE = () => {
    setShowOnlyOpenTickets(false);
    setShowOnlyInProgressTickets(false);
    setShowOnlyClosedTickets(false);
    setShowAllTickets(true);
    setTickets(allTickets); // Pokaż wszystkie tickety
  }

  const fetchUsersForTickets = async (ticketsData = tickets) => {
    try {
      const token = localStorage.getItem("token");
      const usersMap = {};
      
      // Pobierz unikalne user_id z ticketów
      const uniqueUserIds = [...new Set(ticketsData.map(ticket => ticket.user_id))];
      
      // Pobierz dane każdego użytkownika osobno
      for (const userId of uniqueUserIds) {
        if (userId) {
          try {
            const response = await axios.get(`${API_URL}/users/${userId}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            usersMap[userId] = response.data;
          } catch (err) {
            console.error(`Błąd pobierania użytkownika ${userId}:`, err);
          }
        }
      }
      
      setUsers(usersMap);
    } catch (error) {
      console.error("Błąd podczas pobierania danych użytkowników:", error);
    }
  };

  const fetchGetUserFullNamebyId = async () => {
    // Ta funkcja została zastąpiona przez fetchAllUsers i fetchUsersForTickets
  };

  // Funkcja do pobrania nazwy użytkownika
  const getUserFullName = (userId) => {
    const user = users[userId];
    if (!user) return `User ID: ${userId}`;
    return user.full_name || user.username || `User ID: ${userId}`;
  };

  const fetchCurrentUser = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCurrentUser(response.data);
    } catch (error) {
      console.error("Błąd podczas pobierania danych użytkownika:", error);
    }
  };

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

    const GetGroupNameById = (groupId) => {
        const group = groups.find(g => g.id === groupId);
        return group ? group.name : 'Brak';
    }

  const fetchAllTickets = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/tickets/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setAllTickets(response.data);
      const openTickets = response.data.filter(ticket => ticket.status.toLowerCase() === 'open');
      setTickets(openTickets);
      // Po pobraniu ticketów, pobierz użytkowników jeśli jeszcze nie ma
      if (Object.keys(users).length === 0) {
        fetchUsersForTickets(response.data);
      }
    } catch (err) {
      console.error("Błąd pobierania zgłoszeń:", err);
      setError("Błąd pobierania zgłoszeń");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pl-PL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'open': return '#28a745';
      case 'in_progress': return '#ffc107';
      case 'closed': return '#6c757d';
      case 'resolved': return '#17a2b8';
      default: return '#007bff';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high': return '#dc3545';
      case 'medium': return '#fd7e14';
      case 'low': return '#28a745';
      default: return '#6c757d';
    }
  };

  const translateStatus = (status) => {
    const statusTranslations = {
      'open': 'Otwarte',
      'in_progress': 'W trakcie',
      'closed': 'Zamknięte',
      'resolved': 'Rozwiązane'
    };
    return statusTranslations[status?.toLowerCase()] || status;
  };

  const translatePriority = (priority) => {
    const priorityTranslations = {
      'low': 'Niski',
      'medium': 'Średni',
      'high': 'Wysoki',
      'critical': 'Krytyczny'
    };
    return priorityTranslations[priority?.toLowerCase()] || priority;
  };

  if (loading) return (
    <div className="loading-container fade-in">
      Ładowanie zgłoszeń...
      <div className="loading-spinner"></div>
    </div>
  );
  
  if (error) return (
    <div className="error-container fade-in">
      <strong>Błąd:</strong> {error}
    </div>
  );

  // Sprawdzenie czy użytkownik jest adminem
  if (!currentUser?.is_admin) {
    return (
      <div className="access-denied fade-in">
        <h2>Brak uprawnień</h2>
        <p>Tylko administratorzy mogą przeglądać wszystkie zgłoszenia.</p>
      </div>
    );
  }

  return (
    <div className="all-tickets-container fade-in">
      <div className="tickets-header">
        <h1 className="tickets-title">
          Wszystkie zgłoszenia ({tickets.length})
        </h1>

      </div>
      <div className="filter-section slide-in">
        <div className="filter-label">Filtruj zgłoszenia:</div>
        <button 
          onClick={showOpenTickets}
          className={`filter-button filter-open ${showOnlyOpenTickets ? 'active' : 'inactive'}`}
        >
          Otwarte ({allTickets.filter(t => t.status.toLowerCase() === 'open').length})
        </button>
        <button 
          onClick={showInProgressTickets}
          className={`filter-button filter-progress ${showOnlyInProgressTickets ? 'active' : 'inactive'}`}
        >
          W trakcie ({allTickets.filter(t => t.status.toLowerCase() === 'in_progress').length})
        </button>
        <button 
          onClick={showAllTicketsE}
          className={`filter-button filter-all ${showAllTickets ? 'active' : 'inactive'}`}
        >
          Wszystkie ({allTickets.length})
        </button>
        <button 
          onClick={showClosedTickets}
          className={`filter-button filter-closed ${showOnlyClosedTickets ? 'active' : 'inactive'}`}
        >
          Zamknięte ({allTickets.filter(t => t.status.toLowerCase() === 'closed').length})
        </button>
      </div>
      {tickets.length === 0 ? (
        <div className="empty-state fade-in">
          <div className="empty-state-icon">📋</div>
          <p className="empty-state-text">Brak zgłoszeń w systemie.</p>
        </div>
      ) : (
        <div className="table-container slide-in">
          <table className="tickets-table">
            <thead className="table-header">
              <tr>
                <th className="col-id">ID</th>
                <th className="col-title">Tytuł</th>
                <th className="col-status">Status</th>
                <th className="col-priority">Priorytet</th>
                <th className="col-sla">SLA</th>
                <th className="col-department">Dział</th>
                <th className="col-group">Grupa</th>
                <th className="col-category">Kategoria</th>
                <th className="col-author">Autor</th>
                <th className="col-created">Data utworzenia</th>
                <th className="col-updated">Data aktualizacji</th>
              </tr>
            </thead>

            <tbody>
              {tickets.map((ticket, index) => (
                <tr
                  key={ticket.id}
                  className="table-row"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  <td className="table-cell col-id">
                    #{ticket.id}
                  </td>
                  <td className="table-cell col-title">
                    {ticket.title}
                  </td>
                  <td className="table-cell col-status">
                    <span className={`status-badge status-${ticket.status?.toLowerCase().replace('_', '-')}`}>
                      {translateStatus(ticket.status)}
                    </span>
                  </td>
                  <td className="table-cell col-priority">
                    <span className={`priority-badge priority-${ticket.priority?.toLowerCase()}`}>
                      {translatePriority(ticket.priority)}
                    </span>
                  </td>
                  <td className="table-cell col-sla">
                    {ticket.SLA || 'N/A'}
                  </td>                                    
                  <td className="table-cell col-department">
                    {ticket.departments || 'Brak'}
                  </td>
                  <td className="table-cell col-group">
                    {GetGroupNameById(ticket.group_id)}
                  </td>
                  <td className="table-cell col-category">
                    {ticket.category || 'Brak'}
                  </td>
                  <td className="table-cell col-author">
                    {getUserFullName(ticket.user_id)}
                  </td>
                  <td 
                    className="table-cell col-created" 
                    title={new Date(ticket.created_at).toLocaleString('pl-PL')}
                  >
                    {formatDate(ticket.created_at)}
                  </td>
                  <td 
                    className="table-cell col-updated"
                    title={new Date(ticket.updated_at).toLocaleString('pl-PL')}
                  >
                    {formatDate(ticket.updated_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AllTickets;
