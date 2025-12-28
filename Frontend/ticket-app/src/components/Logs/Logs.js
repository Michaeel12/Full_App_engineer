import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../../config/api';
import './Logs.css';

function Logs() {
    const [logs, setLogs] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchLogs = async () => {
        setLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem("token");
            const headers = { Authorization: `Bearer ${token}` };
            const response = await axios.get(`${API_URL}/logs/view-log`, { headers });
            setLogs(response.data);
        } catch (error) {
            console.error('Error fetching logs:', error);
            setError("Błąd pobierania logów");
            setLogs('');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    if (loading) {
        return <div className="loading-container">Ładowanie logów...</div>;
    }

    if (error) {
        return (
            <div className="logs-container">
                <h2>Logi</h2>
                <div className="error">{error}</div>
                <button className="refresh-button" onClick={fetchLogs}>Spróbuj ponownie</button>
            </div>
        );
    }

    return (
        <div className="logs-container">
            <h2>Logi</h2>
            <pre className="logs-content">{logs}</pre>
            <button className="refresh-button" onClick={fetchLogs}>
                {loading ? 'Odświeżanie...' : 'Odśwież logi'}
            </button>
        </div>
    );
}

export default Logs;