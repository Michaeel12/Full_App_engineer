import { useState, useEffect } from "react";
import axios from "axios";
import { API_URL } from '../../config/api';
import './TicketTemplate.css';


function TicketTemplate({ onUseTemplate }) {
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState("medium");
    const [status, setStatus] = useState("open");
    const [SLA, setSLA] = useState("");
    const [department, setDepartment] = useState("");
    const [category, setCategory] = useState("");
    const [defaultDescription, setDefaultDescription] = useState("");
    const [allowedDepartments, setAllowedDepartments] = useState("");
    const [allowedRoles, setAllowedRoles] = useState("");
    const [useTemplate, setUseTemplate] = useState(false);
    const [addNewTemplate, setAddNewTemplate] = useState(false);
    const [showTemplates, setShowTemplates] = useState(false);
    const [showTemplateDetails, setShowTemplateDetails] = useState(null);


const fetchTemplates = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_URL}/ticket-templates`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTemplates(response.data);
        } catch (err) {
            setError("Błąd pobierania szablonów");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTemplates();
    }, []);

    const handleUseTemplate = (template) => {
        if (onUseTemplate) {
            onUseTemplate({
                title: template.name,
                description: template.default_description || '',
                priority: template.default_priority,
                category: template.default_category || '',
                SLA: template.default_SLA || ''
            });
        }
    };

    const handleCreateTemplate = async (e) => {
        e.preventDefault();


        const formData = new FormData();
        formData.append("name", title);
        formData.append("description", description);
        formData.append("default_priority", priority);
        formData.append("default_status", status);
        formData.append("default_SLA", SLA); 
        formData.append("default_departments", department);
        formData.append("default_category", category);
        formData.append("default_description", defaultDescription);

        try {
            const token = localStorage.getItem("token");
            await axios.post(`${API_URL}/ticket-templates/create`, formData, {
                headers: { 
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "multipart/form-data"
                }
            });
            alert("Szablon utworzony pomyślnie!");
            setTitle("");
            setDescription("");
            setPriority("medium");
            setStatus("open");
            setSLA("");
            setDepartment("");
            setCategory("");
            setDefaultDescription("");
            fetchTemplates();
        } catch (err) {
            console.error("Błąd tworzenia szablonu:", err);
            console.error("Szczegóły:", err.response?.data);
            setError("Błąd tworzenia szablonu");
        }
    };

    const handleShowTemplateDetails = (template) => {
        if (showTemplateDetails === template.id) {
            setShowTemplateDetails(null);
        } else {
            setShowTemplateDetails(template.id);
        }
    };

    useEffect(() => {
    const getSLAValue = (priority) => {
      switch (priority) {
        case 'low':
          return '72 godziny';
        case 'medium':
          return '24 godziny';
        case 'high':
          return '4 godziny';
        default:
          return '72 godziny';
      }
    };
    
    setSLA(getSLAValue(priority));
  }, [priority]);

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

    if (loading) {
        return <div className="loading-container">Ładowanie szablonów...</div>;
    }
    if (error) {
        return <div className="error-container">{error}</div>;
    }
    return (
        <div className="ticket-template-page">
        <button className="toggle-btn" onClick={() => { setShowTemplates(!showTemplates); setAddNewTemplate(false); }}>
            {showTemplates ? "Ukryj szablony" : "Pokaż szablony"}
        </button>
        {showTemplates && (
        <div className="ticket-templates-container">
            <h2>Dostępne szablony zgłoszeń</h2>
            <ul>
                {templates.map((template) => (
                    <li key={template.id}>
                        <h3>{template.name}</h3> 
                        <span><b>Opis:</b> {template.description}</span>
                        
                        
                        <div className="template-actions">
                            <button 
                                className="use-template-btn" 
                                onClick={(e) => { 
                                    e.stopPropagation(); 
                                    handleUseTemplate(template); 
                                }}
                            >
                                📝 Użyj szablonu
                            </button>
                            
                            <button 
                                className="show-details-btn" 
                                onClick={(e) => { 
                                    e.stopPropagation(); 
                                    handleShowTemplateDetails(template); 
                                }}
                            >
                                {showTemplateDetails === template.id ? "Ukryj szczegóły" : "Pokaż szczegóły"}
                            </button>
                        </div>
                        
                        {showTemplateDetails === template.id && (
                            <div className="template-details">
                                <div className="template-details-grid">
                                    <div className="detail-item">
                                        <strong>Nazwa:</strong>
                                        <span>{template.name}</span>
                                    </div>
                                    <div className="detail-item">
                                        <strong>Opis:</strong>
                                        <span>{template.description || 'Brak opisu'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <strong>Domyślny status:</strong>
                                        <span className={`badge badge-status-${template.default_status}`}>
                                            {translateStatus(template.default_status)}
                                        </span>
                                    </div>
                                    <div className="detail-item">
                                        <strong>Domyślny priorytet:</strong>
                                        <span className={`badge badge-priority-${template.default_priority}`}>
                                            {translatePriority(template.default_priority)}
                                        </span>
                                    </div>
                                    <div className="detail-item">
                                        <strong>SLA:</strong>
                                        <span>{template.default_SLA || 'Nie określono'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <strong>Kategoria:</strong>
                                        <span>{template.default_category || 'Nie określono'}</span>
                                    </div>
                                    {template.default_description && (
                                        <div className="detail-item" style={{gridColumn: '1 / -1'}}>
                                            <strong>Domyślny opis zgłoszenia:</strong>
                                            <span>{template.default_description}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </div>
        )}

        {/* Przycisk dodawania */}
        <div className="add-template-button-container">
            <button className="add-template-btn" onClick={() => {setAddNewTemplate(!addNewTemplate); setShowTemplates(false);}}>
                {addNewTemplate ? "Anuluj" : "Dodaj nowy szablon"}
            </button>
        </div>

        {/* Formularz tworzenia */}
        {addNewTemplate && (
            <div className="create-template-form">
                <h2>Utwórz nowy szablon zgłoszenia</h2>
                <form onSubmit={handleCreateTemplate}>
                    <div className="form-group">
                        <label htmlFor="title">Nazwa szablonu *</label>
                        <input
                            id="title"
                            type="text"
                            placeholder="Wprowadź nazwę szablonu"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                        />
                    </div>
                    
                    <div className="form-group">
                        <label htmlFor="description">Opis szablonu *</label>
                        <textarea
                            id="description"
                            placeholder="Wprowadź opis szablonu"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="priority">Domyślny priorytet *</label>
                            <select
                                id="priority"
                                value={priority}
                                onChange={(e) => setPriority(e.target.value)}
                                required
                            >
                                <option value="low">Niski</option>
                                <option value="medium">Średni</option>
                                <option value="high">Wysoki</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="status">Domyślny status *</label>
                            <select
                                id="status"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                required
                            >
                                <option value="open">Otwarte</option>

                            </select>
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="SLA">SLA</label>
                            <input
                                id="SLA"
                                type="text"
                                value={SLA}
                                onChange={(e) => setSLA(e.target.value)}
                            />
                        </div>

                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="category">Kategoria</label>
                            <input
                                id="category"
                                type="text"
                                placeholder="np. Sprzęt, Oprogramowanie"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="defaultDescription">Domyślny opis zgłoszenia</label>
                        <textarea
                            id="defaultDescription"
                            placeholder="Wstępny opis, który pojawi się w zgłoszeniu"
                            value={defaultDescription}
                            onChange={(e) => setDefaultDescription(e.target.value)}
                        />
                    </div>

                    <button type="submit">Utwórz szablon</button>
                </form>
            </div>
        )}
        </div>
    );
}

export default TicketTemplate;