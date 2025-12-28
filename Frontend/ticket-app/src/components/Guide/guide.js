import { useState, useEffect } from "react";
import axios from "axios";
import { API_URL } from '../../config/api';
import './guide.css';

function Guide() {
    const [guides, setGuides] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [title, setTitle] = useState("");
    const [contentType, setContentType] = useState("document");
    const [files, setFiles] = useState([]);
    const [isDragging, setIsDragging] = useState(false);
    const [userPermissions, setUserPermissions] = useState(null);
    const [currentUserId, setCurrentUserId] = useState(null);

    const [previewGuide, setPreviewGuide] = useState(null);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem("token");
                
                const userResponse = await axios.get(`${API_URL}/auth/me`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setUserPermissions(userResponse.data.permissions);
                setCurrentUserId(userResponse.data.id);
                
                // Pobierz przewodniki
                const response = await axios.get(`${API_URL}/guides`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setGuides(response.data);
            } catch (error) {
                setError("Failed to fetch guides");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const handleFileChange = (e) => {
        const selectedFiles = Array.from(e.target.files);
        setFiles(prevFiles => [...prevFiles, ...selectedFiles]);
    };

    const handleDragEnter = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const removeFile = (index) => {
        setFiles((prevFiles) => prevFiles.filter((_, i) => i !== index));
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        
        const droppedFiles = Array.from(e.dataTransfer.files);
        setFiles(prevFiles => [...prevFiles, ...droppedFiles]);
    };

    const handlePreview = async (guide) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_URL}/guides/${guide.id}/file`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });

            const fileURL = URL.createObjectURL(response.data);
            
            setPreviewGuide({
                ...guide,
                fileURL: fileURL,
                fileType: guide.file_extension?.replace('.', '') || 'pdf'
            });
            setShowPreviewModal(true);

        } catch (err) {
            console.error("Błąd pobierania pliku:", err);
            setError("Nie udało się pobrać pliku instrukcji");
            setTimeout(() => setError(null), 3000);
        }
    };

    const handleDownload = async (guide) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_URL}/guides/${guide.id}/file`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(response.data);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${guide.title}${guide.file_extension || '.pdf'}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            setSuccess("Plik pobrano pomyślnie");
            setTimeout(() => setSuccess(null), 3000);

        } catch (err) {
            console.error("Błąd pobierania pliku:", err);
            setError("Nie udało się pobrać pliku");
            setTimeout(() => setError(null), 3000);
        }
    };

    const handleClosePreview = () => {
        if (previewGuide?.fileURL) {
            URL.revokeObjectURL(previewGuide.fileURL);
        }
        setShowPreviewModal(false);
        setPreviewGuide(null);
    };

    const handleDelete = async (guideId) => {
        if (!window.confirm("Czy na pewno chcesz usunąć tę instrukcję?")) {
            return;
        }

        try {
            const token = localStorage.getItem("token");
            await axios.delete(`${API_URL}/guides/${guideId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setGuides(guides.filter(g => g.id !== guideId));
            setSuccess("Instrukcja usunięta pomyślnie");
            setTimeout(() => setSuccess(null), 3000);

        } catch (err) {
            console.error("Błąd usuwania instrukcji:", err);
            setError("Nie udało się usunąć instrukcji");
            setTimeout(() => setError(null), 3000);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        const token = localStorage.getItem("token");
        const formData = new FormData();
        formData.append("title", title);
        formData.append("content_type", contentType);
        
        
        
        if (files.length > 0) {
            formData.append("files", files[0]);
        }

        try {
            await axios.post(`${API_URL}/guides/create`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "multipart/form-data"
                }
            });
            setSuccess("Poradnik dodany pomyślnie!");
            setTitle("");
            setContentType("document");
            setFiles([]);
            
            // Odśwież listę poradników
            const response = await axios.get(`${API_URL}/guides`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setGuides(response.data);
        } catch (error) {
            console.error("Error adding guide:", error);
            setError("Błąd podczas dodawania poradnika. Spróbuj ponownie.");
        }

         
    };

    if (loading) return <div>Loading...</div>;
    if (error && !guides.length) return <div>{error}</div>;

    return (
        <>
            <div className="guide-container">
                <h1>Poradniki</h1>
                
                {error && <div className="error-message">{error}</div>}
                {success && <div className="success-message">{success}</div>}
                
                {/* Formularz dodawania - tylko dla użytkowników z uprawnieniami */}
                {userPermissions?.can_add_guides && (
                    <div className="guide-upload">
                    <h2>Dodaj nowy poradnik</h2>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Tytuł:</label>
                            <input
                                type="text"
                                placeholder="Wpisz tytuł poradnika"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Typ:</label>
                            <select 
                                value={contentType}
                                onChange={(e) => setContentType(e.target.value)}
                            >
                                <option value="document">Dokument</option>
                                <option value="video">Wideo</option>
                            </select>
                        </div>


                        <div className="form-group">
                            <label>Plik:</label>
                            <div 
                                className={`drag-drop-zone ${isDragging ? 'dragging' : ''}`}
                                onDragEnter={handleDragEnter}
                                onDragLeave={handleDragLeave}
                                onDragOver={handleDragOver}
                                onDrop={handleDrop}
                            >
                                <input
                                    type="file"
                                    onChange={handleFileChange}
                                    id="file-input"
                                    style={{ display: 'none' }}
                                />
                                <label htmlFor="file-input" className="file-label">
                                    Kliknij lub przeciągnij plik tutaj
                                </label>
                            </div>

                            {files.length > 0 && (
                                <div className="file-list">
                                    {files.map((file, index) => (
                                        <div key={index} className="file-item">
                                            <span>{file.name} ({formatFileSize(file.size)})</span>
                                            <button 
                                                type="button"
                                                onClick={() => removeFile(index)}
                                                className="remove-file-btn"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <button type="submit" className="submit-btn">
                            Dodaj poradnik
                        </button>
                    </form>
                </div>
                )}

                <div className="guides-list">
                    <h2>Lista poradników ({guides.length})</h2>
                    {guides.length === 0 ? (
                        <p className="no-guides">Brak poradników</p>
                    ) : (
                        <div className="guides-grid">
                            {guides.map(guide => (
                                <div key={guide.id} className="guide-card">
                                    <div className="guide-info">
                                        <h3>{guide.title}</h3>
                                        <p className="guide-meta">
                                            <span className="guide-type">
                                                {guide.content_type === 'video' ? 'Wideo' : 'Dokument'}
                                            </span>
                                            {guide.file_extension && (
                                                <span className="guide-ext">{guide.file_extension}</span>
                                            )}
                                            {guide.size && (
                                                <span className="guide-size">{formatFileSize(guide.size)}</span>
                                            )}
                                            {guide.duration && (
                                                <span className="guide-duration">⏱ {guide.duration}s</span>
                                            )}
                                            {guide.created_at && (
                                                <span className="guide-date">📅 {new Date(guide.created_at).toLocaleDateString('pl-PL')}</span>
                                            )}
                                            {guide.view_count !== undefined && (
                                                <span className="guide-views">👁 {guide.view_count} wyświetleń</span>
                                            )}
                                        </p>
                                    </div>
                                    <div className="guide-actions">
                                        <button 
                                            onClick={() => handlePreview(guide)}
                                            className="btn-preview"
                                            title="Podgląd"
                                        >
                                            👁 Podgląd
                                        </button>
                                        <button 
                                            onClick={() => handleDownload(guide)}
                                            className="btn-download"
                                            title="Pobierz"
                                        >
                                            ⬇ Pobierz
                                        </button>
                                        {(userPermissions?.can_add_guides || guide.created_by_id === currentUserId) && (
                                            <button 
                                                onClick={() => handleDelete(guide.id)}
                                                className="btn-delete"
                                                title="Usuń"
                                            >
                                                🗑
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal podglądu */}
            {showPreviewModal && previewGuide && (
                <div className="modal-overlay" onClick={handleClosePreview}>
                    <div className="modal-preview" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{previewGuide.title}</h2>
                            <button className="close-modal" onClick={handleClosePreview}>
                                ✕
                            </button>
                        </div>
                        <div className="modal-body">
                            {previewGuide.content_type === 'video' ? (
                                <video 
                                    controls 
                                    autoPlay
                                    className="preview-video"
                                >
                                    <source src={previewGuide.fileURL} type="video/mp4" />
                                    Twoja przeglądarka nie obsługuje wideo.
                                </video>
                            ) : previewGuide.fileType === 'pdf' ? (
                                <iframe
                                    src={previewGuide.fileURL}
                                    className="preview-pdf"
                                    title={previewGuide.title}
                                />
                            ) : (
                                <div className="preview-document">
                                    <p>Podgląd tego typu pliku nie jest obsługiwany w przeglądarce.</p>
                                    <button 
                                        onClick={() => handleDownload(previewGuide)}
                                        className="btn-download-large"
                                    >
                                        ⬇ Pobierz plik
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button onClick={() => handleDownload(previewGuide)} className="btn-download">
                                ⬇ Pobierz
                            </button>
                            <button onClick={handleClosePreview} className="btn-close">
                                Zamknij
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default Guide;
