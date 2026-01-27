import { useState, useEffect, use } from "react";
import axios from "axios";
import { API_URL } from '../../config/api';
import MyTickets from "../Tickets/MyTickets";
import AllTickets from "../Tickets/AllTickets";
import AddTicket from "../Tickets/AddTicket";
import DisplayUsers from "../Users/Users";
import InfoAboutMe from "../Auth/me";
import Group from "../Group/Group";
import Guide from "../Guide/guide";
import TicketTemplate from "../Tickets/TicketTemplate";
import Stats from "../Stats/Stats";
import Permission from "../Users/Permission";
import Logs from "../Logs/Logs";
import Mailconfig from "../Auth/Mailconfig";
import './DashboardUser.css';

function DashboardUser() {
    const [fullName, setFullName] = useState("");
    const [loading, setLoading] = useState(true);
    const [userInfo, setUserInfo] = useState(null);
    const [currentView, setCurrentView] = useState("my-tickets");
    const [templateData, setTemplateData] = useState(null); 

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.get(`${API_URL}/auth/me`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setUserInfo(response.data);
                setFullName(response.data.full_name || "Użytkownik");
                setLoading(false);
            } catch (error) {
                console.error("Błąd pobierania danych użytkownika:", error);
                setFullName("Użytkownik");
                setLoading(false);
            }
        };

        fetchUserData();
    }, []);

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                Ładowanie...
            </div>
        );
    }

return (
    <div className="dashboard-container">
        <div className="dashboard-header">
            <h2 className="dashboard-title">Panel użytkownika</h2>
            <p className="welcome-message">
                Witaj, {fullName}!
            </p>
        </div>

        <div className="dashboard-navigation">
            <button
                onClick={() => setCurrentView("my-tickets")}
                className={`nav-button ${currentView === "my-tickets" ? 'active' : 'inactive'}`}
            >
                Moje zgłoszenia
            </button>

            {userInfo?.is_admin && (
                <button
                    onClick={() => setCurrentView("all-tickets")}
                    className={`nav-button ${currentView === "all-tickets" ? 'active' : 'inactive'}`}
                >
                    Wszystkie zgłoszenia
                </button>
            )}

            {userInfo?.is_admin && (
                <button
                    onClick={() => setCurrentView("user-management")}
                    className={`nav-button ${currentView === "user-management" ? 'active' : 'inactive'}`}
                >
                    Zarządzanie użytkownikami
                </button>
            )}
            {userInfo?.is_admin && (
                <button
                    onClick={() => setCurrentView("group-management")}
                    className={`nav-button ${currentView === "group-management" ? 'active' : 'inactive'}`}
                >
                    Zarządzanie Grupami
                </button>
            )}

            <button
                onClick={() => setCurrentView("add-ticket")}
                className={`nav-button ${currentView === "add-ticket" ? 'active' : 'inactive'}`}
            >
                Nowe zgłoszenie
            </button>
            <button
                onClick={() => setCurrentView("guide")}
                className={`nav-button ${currentView === "guide" ? 'active' : 'inactive'}`}
            >
                Poradnik
            </button>
            <button
                onClick={() => setCurrentView("profile")}
                className={`nav-button ${currentView === "profile" ? 'active' : 'inactive'}`}
            >
                Profil
            </button>
            {userInfo?.is_admin && ( 
            <button
                onClick={() => setCurrentView("logs")}
                className={`nav-button ${currentView === "logs" ? 'active' : 'inactive'}`}
            >
                Logi
            </button>)}
           
            <button
                onClick={() => setCurrentView("ticket-template")}
                className={`nav-button ${currentView === "ticket-template" ? 'active' : 'inactive'}`}
            >
                Szablony zgłoszeń
            </button>
            {userInfo?.is_admin && (
            <button
                onClick={() => setCurrentView("stats")}
                className={`nav-button ${currentView === "stats" ? 'active' : 'inactive'}`}
            >
                Statystyki
            </button>
            )}
            {userInfo?.is_admin && (
            <button
                onClick={() => setCurrentView("permissions")}
                className={`nav-button ${currentView === "permissions" ? 'active' : 'inactive'}`}
            >
                Uprawnienia
            </button>
            )}
            {userInfo?.is_admin && (            
                <button
                onClick={() => setCurrentView("mail-config")}
                className={`nav-button ${currentView === "mail-config" ? 'active' : 'inactive'}`}
            >
                Konfiguracja Mailowa
            </button>)}


        </div>
        

        <div className="dashboard-content">
            {currentView === "my-tickets" && (
                <div className="content-section">
                    <MyTickets />
                </div>
            )}
            
            {currentView === "all-tickets" && userInfo?.is_admin && (
                <div className="content-section">
                    <AllTickets />
                </div>
            )}
            {currentView === "user-management" && userInfo?.is_admin && (
                <div className="content-section">
                    <DisplayUsers />
                </div>
            )}
            {currentView === "group-management" && userInfo?.is_admin && (
                <div className="content-section">
                    <Group />
                </div>
            )}
            
            {currentView === "add-ticket" && (
                <div className="content-section content-section-centered">
                    <AddTicket templateData={templateData} />
                </div>
            )}
            
            {currentView === "ticket-template" && (
                <div className="content-section content-section-centered">
                    <TicketTemplate 
                        onUseTemplate={(data) => {
                            setTemplateData(data);
                            setCurrentView("add-ticket");
                        }}
                    />
                </div>
            )}            
            
            {currentView === "profile" && (
                <div className="content-section content-section-centered">
                    <InfoAboutMe />
                </div>
            )}
            {currentView === "guide" && (
                <div className="content-section content-section-centered">
                    <Guide />
                </div>
            )}

            {currentView === "stats" && userInfo?.is_admin && (
                <div className="content-section content-section-centered">
                    <Stats />
                </div>
            )}
            {currentView === "permissions" && userInfo?.is_admin && (
                <div className="content-section content-section-centered">
                    <Permission />
                </div>
            )}
            {currentView === "logs" && (
                <div className="content-section content-section-centered">
                    <Logs />
                </div>
            )}
            {currentView === "mail-config" && (
                <div className="content-section content-section-centered">
                    <Mailconfig />
                </div>
            )}
        </div>
    </div>
);
}

export default DashboardUser;