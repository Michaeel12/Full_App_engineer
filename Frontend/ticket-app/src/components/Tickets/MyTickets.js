import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import './MyTickets.css';
import { API_URL } from '../../config/api';

function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userGroup, setUserGroup] = useState(null);
  const [hasGroup, setHasGroup] = useState(false);
  const [groups, setGroups] = useState([]);
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState('my'); // 'my' | 'all' | 'group' 

  useEffect(() => {
    const fetchData = async () => {
      try {
        await fetchTickets();
        await fetchGroups();
        await fetchUserGroup();
      } catch (err) {
        console.error("Błąd podczas ładowania danych:", err);
      }
    };
    
    fetchData();
  }, []);

    const fetchGroups = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_URL}/groups`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setGroups(response.data);
        } catch (err) {
            console.error("Błąd pobierania grup:", err);
        }
    };

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/tickets/myopen`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(response.data);
    } catch (err) {
      console.error("Błąd pobierania zgłoszeń:", err);
      setError("Błąd pobierania zgłoszeń");
    } finally {
      setLoading(false);
    }
  };

  const fetchUserGroup = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log("User data:", response.data);
      
      
      const userGroups = response.data.groups || [];
      setUserGroup(userGroups);

      if (userGroups.length > 0) {
        setHasGroup(true);
        console.log("Użytkownik należy do grup:", userGroups);
      } else {
        setHasGroup(false);
        console.log("Użytkownik nie należy do żadnej grupy");
      }
      
    } catch (err) {
      console.error("Błąd pobierania danych użytkownika:", err);
      setHasGroup(false);
    }
  };



  const handleDeleteTicket = async (id, event) => {
    // Zatrzymaj propagację eventu, aby nie nawigować do ticketu
    if (event) {
      event.stopPropagation();
    }
    
    if (!window.confirm("Czy na pewno chcesz usunąć to zgłoszenie?")) {
      return;
    }
    
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${API_URL}/tickets/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setTickets(prevTickets => prevTickets.filter(ticket => ticket.id !== id));
      

    } catch (err) {
      console.error("Błąd podczas usuwania zgłoszenia:", err);
      setError("Błąd podczas usuwania zgłoszenia");
    }
  };

  const getMyTickets = () => {
    // ✅ Filtruj tickety PRYWATNE (bez group_id)
    const myPrivateTickets = tickets.filter(ticket => 
      ticket.group_id === null || ticket.group_id === undefined
    );
    console.log("Wszystkie tickety:", tickets);
    console.log("Moje prywatne tickety:", myPrivateTickets);
    return myPrivateTickets;
  }

  const getGroupTicketsFiltered = () => {
    // ✅ Filtruj tickety GRUPOWE (z group_id)
    const myGroupTickets = tickets.filter(ticket => 
      ticket.group_id !== null && ticket.group_id !== undefined
    );
    console.log("Moje grupowe tickety:", myGroupTickets);
    return myGroupTickets;
  }

  const getDisplayedTickets = () => {
    let ticketsToShow = [];
    
    switch(activeView) {
      case 'my':
        ticketsToShow = getMyTickets();  // ✅ Prywatne tickety
        break;
      case 'group':
        ticketsToShow = getGroupTicketsFiltered();  // ✅ Grupowe tickety
        break;
      case 'all':
        ticketsToShow = tickets;  // ✅ Wszystkie tickety
        break;
      default:
        ticketsToShow = tickets;
    }
    
    console.log(`Aktywny widok: ${activeView}, Liczba ticketów: ${ticketsToShow.length}`);
    return ticketsToShow;
  };

    const GetGroupNameById = (groupId) => {
        const group = groups.find(g => g.id === groupId);
        return group ? group.name : 'Brak';
    }

    const translateStatus = (status) => {
        const statusTranslations = {
            'open': 'Otwarte',
            'in_progress': 'W trakcie',
            'closed': 'Zamknięte',
            'resolved': 'Rozwiązane'
        };
        return statusTranslations[status?.toLowerCase()] || status;
    };


  if (loading) return <div className="loading">Ładowanie...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div>
      
      <div className="my-tickets-container">
        <h1>Moje zgłoszenia</h1>
        <div className="view-buttons">
          <button 
            className={activeView === 'my' ? 'active' : ''}
            onClick={() => setActiveView('my')}
          >
            Moje zgłoszenia ({getMyTickets().length})
          </button>
          <button 
            className={activeView === 'group' ? 'active' : ''}
            onClick={() => setActiveView('group')}
          >
            Zgłoszenia grupowe ({getGroupTicketsFiltered().length})
          </button>
          <button 
            className={activeView === 'all' ? 'active' : ''}
            onClick={() => setActiveView('all')}
          >
            Wszystkie zgłoszenia ({tickets.length})
          </button>
        </div>
        {getDisplayedTickets().length === 0 ? (
          <p>
            {activeView === 'my' && "Nie masz żadnych prywatnych zgłoszeń."}
            {activeView === 'group' && "Brak zgłoszeń grupowych."}
            {activeView === 'all' && "Brak zgłoszeń."}
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Tytuł</th>
                <th>Status</th>
                <th>Data utworzenia</th>
                <th>Grupa</th>
                <th>Akcje</th>
              </tr>
            </thead>
            <tbody>
              {getDisplayedTickets().map(ticket => (
                <tr
                onClick={() => navigate(`/tickets/${ticket.id}`)}
                style={{cursor: 'pointer', color: 'blue'}} 
                key={ticket.id}>
                  <td>
                    {ticket.id}
                  </td>
                  <td>{ticket.title}</td>
                  <td>{translateStatus(ticket.status)}</td>
                  <td>{new Date(ticket.created_at).toLocaleDateString()}</td>
                  <td>{GetGroupNameById(ticket.group_id) || 'Brak'}</td>
                  <td>
                    <button
                      className="delete-button"
                      onClick={(e) => handleDeleteTicket(ticket.id, e)}
                    >
                      Usuń
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

        </div>
  );
}

export default MyTickets;