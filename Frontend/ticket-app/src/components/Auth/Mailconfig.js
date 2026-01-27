import { useState, useEffect } from "react";
import axios from "axios";
import { API_URL } from '../../config/api';

function Mailconfig() {
    const [smtpServer, setSmtpServer] = useState("");
    const [port, setPort] = useState("");
    const [useTls, setUseTls] = useState(true);
    const [useSsl, setUseSsl] = useState(false);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [senderEmail, setSenderEmail] = useState("");
    const [senderName, setSenderName] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);


    const fetchMailconfig = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_URL}/mailconfig/`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const config = response.data;
            setSmtpServer(config.smtp_server || "");
            setPort(config.smtp_port || "");
            setUseTls(config.use_tls || false);
            setUseSsl(config.use_ssl || false);
            setUsername(config.username || "");
            setPassword(config.password || "");
            setSenderEmail(config.sender_email || "");
            setSenderName(config.sender_name || "");
        } catch (error) {
            console.error("Błąd pobierania konfiguracji mailowej:", error);
            setMessage("Nie można pobrać konfiguracji mailowej lub nie istnieje.");
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        fetchMailconfig();
    }, []);

    const saveMailconfig = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            await axios.post(`${API_URL}/mailconfig/`, {
                smtp_server: smtpServer,
                smtp_port: parseInt(port),
                use_tls: useTls,
                use_ssl: useSsl,
                username: username,
                password: password,
                sender_email: senderEmail,
                sender_name: senderName
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessage("Konfiguracja zapisana pomyślnie.");
        } catch (error) {
            console.error("Błąd zapisywania konfiguracji mailowej:", error);
            setMessage("Błąd zapisywania konfiguracji.");
        } finally {
            setLoading(false);
        }
    };

    const testMailConfig = async () => {
        setLoading(true);
        setMessage(""); // Wyczyść poprzednią wiadomość
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_URL}/mailconfig/test`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessage("Test połączenia SMTP zakończony pomyślnie!");
        } catch (error) {
            console.error("Błąd testowania połączenia SMTP:", error);
            
            // Sprawdź czy to błąd z odpowiedzią serwera
            if (error.response && error.response.data && error.response.data.detail) {
                setMessage(`Błąd testowania połączenia: ${error.response.data.detail}`);
            } else if (error.response && error.response.status === 404) {
                setMessage("Brak konfiguracji mailowej. Zapisz konfigurację przed testem.");
            } else {
                setMessage("Błąd testowania połączenia SMTP. Sprawdź konfigurację.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
        <div className="mailconfig-container">
            <h2>Konfiguracja Mailowa</h2>
            {loading ? (
                <div className="loading-container">Ładowanie konfiguracji...</div>
            ) : (
                <form className="mailconfig-form">
                    <label>
                        Serwer SMTP:
                        <input
                            type="text"
                            value={smtpServer}
                            onChange={(e) => setSmtpServer(e.target.value)}
                        />
                    </label>
                    <label>
                        Port:
                        <input
                            type="text"
                            value={port}
                            onChange={(e) => setPort(e.target.value)}
                        />
                    </label>
                    <label>
                        Nazwa użytkownika:
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                    </label>
                    <label>
                        Hasło:
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </label>
                    <label>
                        E-mail nadawcy:
                        <input
                            type="email"
                            value={senderEmail}
                            onChange={(e) => setSenderEmail(e.target.value)}
                            placeholder="przyklad@example.com"
                        />
                    </label>
                    <label>
                        Nazwa nadawcy (opcjonalnie):
                        <input
                            type="text"
                            value={senderName}
                            onChange={(e) => setSenderName(e.target.value)}
                            placeholder="np. Administrator, Helpdesk, itp."
                        />
                    </label>
                    <label>
                        Użyj TLS:
                        <input
                            type="checkbox"
                            checked={useTls}
                            onChange={(e) => setUseTls(e.target.checked)}
                        />
                    </label>
                    <label>
                        Użyj SSL:
                        <input
                            type="checkbox"
                            checked={useSsl}
                            onChange={(e) => setUseSsl(e.target.checked)}
                        />
                    </label>
                <button type="button" onClick={saveMailconfig} disabled={loading}>
                    Zapisz konfigurację
                </button>
                <button type="button" onClick={testMailConfig} disabled={loading}>
                    Wyślij test mail
                </button>
            </form>
            )}
            
            {message && <div className="message">{message}</div>}
        </div>
        </>
    );
}

export default Mailconfig;