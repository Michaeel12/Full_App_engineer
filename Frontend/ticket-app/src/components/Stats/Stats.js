import React, { useEffect, useState } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import axios from 'axios';
import { API_URL } from '../../config/api';
import './Stats.css';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
const STATUS_COLORS = {
    open: '#3b82f6',
    in_progress: '#f59e0b', 
    closed: '#10b981'
};
const PRIORITY_COLORS = {
    low: '#10b981',
    medium: '#f59e0b',
    high: '#ef4444'
};

const STATUS_TRANSLATIONS = {
    open: 'Otwarty',
    in_progress: 'W trakcie',
    closed: 'Zamknięty'
};

const PRIORITY_TRANSLATIONS = {
    low: 'Niski',
    medium: 'Średni',
    high: 'Wysoki'
};

function Stats() {
    const [statusCounts, setStatusCounts] = useState({});
    const [priorityCounts, setPriorityCounts] = useState({});
    const [ticketsByCategoryCounts, setTicketsByCategoryCounts] = useState({});
    const [openTicketsCount, setOpenTicketsCount] = useState(0);
    const [resolvedTicketsCount, setResolvedTicketsCount] = useState(0);
    const [ticketsPerUser, setTicketsPerUser] = useState({});
    const [assignedTicketsPerUser, setAssignedTicketsPerUser] = useState({});
    const [resolvedTicketsPerUser, setResolvedTicketsPerUser] = useState({});
    const [groupTicketsCount, setGroupTicketsCount] = useState({});
    const [resolvedTimes, setResolvedTimes] = useState({});
    const [inProgressCount, setInProgressCount] = useState(0);
    const [totalGroups, setTotalGroups] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchAllStats();
    }, []);

    const fetchAllStats = async () => {
        try {
            const token = localStorage.getItem("token");
            const headers = { Authorization: `Bearer ${token}` };

            
            const [
                statusRes,
                priorityRes,
                openRes,
                resolvedRes,
                perUserRes,
                assignedRes,
                timesRes,
                byCategoryRes,
                groupTicketsRes,
                resolvedPerUserRes
            ] = await Promise.all([
                axios.get(`${API_URL}/stats/ticket-status-counts`, { headers }),
                axios.get(`${API_URL}/stats/ticket-priority-counts`, { headers }),
                axios.get(`${API_URL}/stats/open-tickets-count`, { headers }),
                axios.get(`${API_URL}/stats/resolved-tickets-count`, { headers }),
                axios.get(`${API_URL}/stats/tickets-per-user`, { headers }),
                axios.get(`${API_URL}/stats/assigned-tickets-per-user`, { headers }),
                axios.get(`${API_URL}/stats/resolved-ticket-times`, { headers }),
                axios.get(`${API_URL}/stats/tickets-by-category`, { headers }),
                axios.get(`${API_URL}/stats/group-tickets-count`, { headers }),
                axios.get(`${API_URL}/stats/resolved-tickets-per-user`, { headers })
            ]);

            setStatusCounts(statusRes.data);
            setPriorityCounts(priorityRes.data);
            setOpenTicketsCount(openRes.data);
            setResolvedTicketsCount(resolvedRes.data);
            setTicketsPerUser(perUserRes.data);
            setAssignedTicketsPerUser(assignedRes.data);
            setResolvedTimes(timesRes.data);
            setTicketsByCategoryCounts(byCategoryRes.data);
            setGroupTicketsCount(groupTicketsRes.data);
            setResolvedTicketsPerUser(resolvedPerUserRes.data);
            setInProgressCount(statusRes.data.in_progress || 0);
            setTotalGroups(Object.keys(groupTicketsRes.data).length);
        } catch (err) {
            console.error("Błąd pobierania statystyk:", err);
            setError("Nie udało się pobrać statystyk");
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="loading">Ładowanie statystyk...</div>;
    if (error) return <div className="error">{error}</div>;

    const statusData = Object.entries(statusCounts).map(([status, count]) => ({
        name: STATUS_TRANSLATIONS[status] || status,
        originalName: status,
        value: count
    }));

    const priorityData = Object.entries(priorityCounts).map(([priority, count]) => ({
        name: PRIORITY_TRANSLATIONS[priority] || priority,
        originalName: priority,
        count
    }));
    const ticketsByCategory = Object.entries(ticketsByCategoryCounts).map(([category, count]) => ({
        category,
        count
    }));

    const userTicketsData = Object.entries(ticketsPerUser).map(([user, count]) => ({
        user,
        created: count,
        assigned: assignedTicketsPerUser[user] || 0,
        resolved: resolvedTicketsPerUser[user] || 0
    }));

    const groupTicketsData = Object.entries(groupTicketsCount).map(([group, count]) => ({
        group,
        count
    }));

    const avgResolutionTime = Object.values(resolvedTimes).length > 0
        ? (Object.values(resolvedTimes).reduce((a, b) => a + b, 0) / Object.values(resolvedTimes).length / 3600).toFixed(2)
        : 0;

    const totalTickets = Object.values(statusCounts).reduce((a, b) => a + b, 0);

    return (
        <div className="stats-dashboard">
            <h2>Dashboard Statystyk</h2>
            
            {/* Kluczowe metryki */}
            <div className="metrics-cards">
                <div className="metric-card blue">
                    <h3>Otwarte tickety</h3>
                    <p className="metric-value">{openTicketsCount}</p>
                </div>
                <div className="metric-card orange">
                    <h3>W trakcie realizacji</h3>
                    <p className="metric-value">{inProgressCount}</p>
                </div>
                <div className="metric-card green">
                    <h3>Rozwiązane tickety</h3>
                    <p className="metric-value">{resolvedTicketsCount}</p>
                </div>
                <div className="metric-card indigo">
                    <h3>Wszystkie tickety</h3>
                    <p className="metric-value">{totalTickets}</p>
                </div>
                <div className="metric-card purple">
                    <h3>Liczba grup</h3>
                    <p className="metric-value">{totalGroups}</p>
                </div>
                <div className="metric-card pink">
                    <h3>Średni czas rozwiązania</h3>
                    <p className="metric-value">{avgResolutionTime}h</p>
                </div>
            </div>

            <div className="charts-grid">
                <div className="chart-container">
                    <h3>Status ticketów</h3>
                    <ResponsiveContainer width="100%" height={320}>
                        <PieChart>
                            <Pie
                                data={statusData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                outerRadius={90}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {statusData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.originalName] || COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value) => [`${value} ticketów`, 'Liczba']} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Priorytety - Bar Chart */}
                <div className="chart-container">
                    <h3>Priorytety ticketów</h3>
                    <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={priorityData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip formatter={(value) => [`${value} ticketów`, 'Liczba']} />
                            <Legend />
                            <Bar dataKey="count" name="Liczba" radius={[8, 8, 0, 0]}>
                                {priorityData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[entry.originalName] || '#8884d8'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <div className="chart-container">
                    <h3>Tickety według kategorii</h3>
                    <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={ticketsByCategory}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="category" angle={-45} textAnchor="end" height={80} />
                            <YAxis />
                            <Tooltip formatter={(value) => [`${value} ticketów`, 'Liczba']} />
                            <Legend />
                            <Bar dataKey="count" name="Liczba" fill="#10b981" radius={[8, 8, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>


                {/* Tickety per użytkownik */}
                <div className="chart-container full-width">
                    <h3>Tickety użytkowników</h3>
                    <ResponsiveContainer width="100%" height={350}>
                        <BarChart data={userTicketsData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="user" angle={-45} textAnchor="end" height={100} />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="created" fill="#3b82f6" name="Utworzone" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="assigned" fill="#f59e0b" name="Przypisane" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="resolved" fill="#10b981" name="Rozwiązane" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Tickety według grup */}
                {groupTicketsData.length > 0 && (
                    <div className="chart-container full-width">
                        <h3>Tickety według grup</h3>
                        <ResponsiveContainer width="100%" height={320}>
                            <BarChart data={groupTicketsData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis dataKey="group" />
                                <YAxis />
                                <Tooltip formatter={(value) => [`${value} ticketów`, 'Liczba']} />
                                <Legend />
                                <Bar dataKey="count" fill="#8b5cf6" name="Liczba ticketów" radius={[8, 8, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Stats;