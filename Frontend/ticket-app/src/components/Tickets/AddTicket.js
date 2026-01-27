import { useState, useEffect, use } from "react";
import axios from "axios";
import "./AddTicket.css";
import { API_URL } from '../../config/api';


function AddTicket({ templateData }) {
  const [title, setTitle] = useState("");
  const [userDepartment, setUserDepartment] = useState("");
  const [description, setDescription] = useState("");
  const [departments, setDepartments] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("low");
  const [is_group_ticket, setIsGroupTicket] = useState(false);
  const [SLA, setSLA] = useState("72 godziny");
  const [userGroups, setUserGroups] = useState([]);
  const [hasGroups, setHasGroups] = useState(false);
  const [choosenGroup, setChoosenGroup] = useState(null);

  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    if (templateData) {
      if (templateData.title) setTitle(templateData.title);
      if (templateData.description) setDescription(templateData.description);
      if (templateData.priority) setPriority(templateData.priority);
      if (templateData.category) setCategory(templateData.category);
      if (templateData.SLA) setSLA(templateData.SLA);
    }
  }, [templateData]);


  
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        await fetchUserGroup();
        await fetchUserDepartment();
      } catch (err) {
        console.error("Błąd podczas ładowania danych:", err);
      }
    };
    fetchData();
    
  }, []);

    const fetchUserGroup = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log("User data:", response.data);

      const userGroups = response.data.groups || [];
      setUserGroups(userGroups);

      if (userGroups.length > 0) {
        setHasGroups(true);
        setChoosenGroup(userGroups[0].id);
      } else {
        setHasGroups(false);
        console.log("Użytkownik nie należy do żadnej grupy");
      }
      
    } catch (err) {
      console.error("Błąd pobierania danych użytkownika:", err);
      setHasGroups(false);
    }
  };

  const fetchUserDepartment = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUserDepartment(response.data.department || "");
    } catch (error) {
      console.error("Błąd pobierania działu użytkownika:", error);
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(prevFiles => [...prevFiles, ...selectedFiles]);
  };


  const getUserGroups = () => {
    if (hasGroups) {
      return userGroups;
    }
    return [];
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };


  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

    const removeFile = (index) => {
      setFiles((prevFiles) => prevFiles.filter((_, i) => i !== index));
    };

  const formatFilesSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles(prevFiles => [...prevFiles, ...droppedFiles]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("departments", userDepartment);
      formData.append("category", category);
      formData.append("priority", priority);
      formData.append("SLA", SLA);
      formData.append("is_group_ticket", is_group_ticket);
      if (is_group_ticket && hasGroups && choosenGroup) {
        formData.append("group_id", choosenGroup);
      }
      
      files.forEach((file, index) => {
        formData.append(`files`, file);
      });

      await axios.post(`${API_URL}/tickets/create_with_attachment`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });
      setSuccess("Zgłoszenie zostało dodane pomyślnie!");
      setTitle("");
      setDescription("");
      setDepartments("");
      setCategory("");
      setPriority("low");
      setFiles([]);
    } catch (err) {
      setError("Błąd podczas dodawania zgłoszenia. Spróbuj ponownie.");

      if (err.response?.status === 403) {
        setError("Nie masz uprawnień do dodawania zgłoszeń.");
      } else if (err.response?.status === 400) {
        setError("Niepoprawne dane zgłoszenia.");
      }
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

  return (
    <div className="add-ticket-container">
      <h2>Dodaj nowe zgłoszenie</h2>
      
      {templateData && (
        <div className="template-info-banner">
          Formularz wypełniony szablonem. Możesz edytować pola przed zapisem.
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="add-ticket-form" encType="multipart/form-data">
        
        
        <div className="form-group">
          <label className="form-label">Tytuł zgłoszenia</label>
          <input
            type="text"
            placeholder="Wprowadź tytuł zgłoszenia"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="form-input"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Opis problemu</label>
          <textarea
            placeholder="Opisz szczegółowo problem lub zgłoszenie"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            className="form-textarea"
          />
        </div>
        
        <div className="form-group">
          <div className="form-label">Czy to zgłoszenie jest grupowe?</div>
          <button type="button" onClick={() => setIsGroupTicket(true)}>
            {"Zgłoszenie grupowe"}
          </button>
          <button type="button" onClick={() => setIsGroupTicket(false)}>
            {"Zgłoszenie indywidualne"}
          </button>
          {is_group_ticket && hasGroups && (
            <div>
              <form className="group-select-form">
                <label className="form-label">Wybierz grupę:</label>
                <select
                  value={choosenGroup}
                  onChange={(e) => setChoosenGroup(e.target.value)}
                  className="form-select"
                >
                  {userGroups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </form>
              <div className="group-info">
                To zgłoszenie zostanie przypisane do Twojej grupy (ID grupy: {choosenGroup}).
              </div>
            </div>
          )}


          {is_group_ticket && !hasGroups && (
            <div className="group-warning">
              Nie możesz utworzyć zgłoszenia grupowego, ponieważ nie należysz do żadnej grupy.
            </div>
          )}
        </div>

        
        <div className="form-group">
          <label className="form-label">Kategoria</label>
          <input
            type="text"
            placeholder="Kategoria zgłoszenia"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Dział</label>
          <input
              type="text"
              placeholder="Dział odpowiedzialny za zgłoszenie"
              value={userDepartment}
              readOnly
              className="form-input"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Priorytet</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="form-select priority-select"
          >
            <option value="low">🟢 Niski</option>
            <option value="medium">🟡 Średni</option>
            <option value="high">🔴 Wysoki</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">SLA</label>
          <input
            type="text"
            value={SLA} 
            readOnly
            className="form-input"
          />
        </div>
        <div className="form-group">
          <label className="form-label">Załączniki</label>
          <div
            className={`file-drop-zone ${isDragOver ? 'drag-over' : ''} ${files.length > 0 ? 'has-file' : ''}`}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-input').click()}
          >
            {files.length === 0 ? (
              <div className="drop-content">
                {isDragOver ? (
                  <div className="drop-icon-box"></div>
                ) : (
                  <div className="drop-icon">📁</div>
                )}
                <div className="drop-text">
                  {isDragOver 
                    ? 'Upuść pliki!' 
                    : 'Przeciągnij pliki lub kliknij'
                  }
                </div>
                <div className="drop-hint">
                  {isDragOver 
                    ? 'Puść aby dodać wiele plików'
                    : 'PNG, JPG, PDF, DOC (max 10MB każdy)'
                  }
                </div>
              </div>
            ) : (
              <div className="file-preview">
                <div className="file-preview-header">
                  <div className="file-preview-title">Wybrane pliki ({files.length})</div>
                  <button
                    type="button"
                    onClick={() => document.getElementById('file-input').click()}
                    className="add-more-files-btn"
                  >
                    + Dodaj więcej
                  </button>
                </div>
                {files.map((file, index) => (
                  <div key={index} className="file-item">
                    <div className="file-info">
                      <div className="file-name">{file?.name}</div>
                      <div className="file-size">{formatFilesSize(file?.size)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(index);
                      }}
                      className="remove-file"
                      title="Usuń plik"
                    >
                      X
                    </button>
                  </div>
                ))}
              </div>
            )}
            <input
              id="file-input"
              type="file"
              onChange={handleFileChange}
              accept=".png,.jpg,.jpeg,.pdf,.doc,.docx,.txt"
              className="hidden-file-input"
              multiple
            />
          </div>
        </div>
        
        <button type="submit" className="submit-button">
          Dodaj zgłoszenie
        </button>
      </form>
      
      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}
    </div>
  );
}

export default AddTicket;