import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Comments.css';
import { API_URL } from '../../config/api';

const Comments = ({ ticketId }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editingComment, setEditingComment] = useState(null);
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    fetchCurrentUser();
    fetchComments();
  }, [ticketId]);

  // Pobierz dane aktualnego użytkownika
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

  // Pobierz komentarze dla zgłoszenia
  const fetchComments = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/comments/ticket/${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setComments(response.data);
    } catch (error) {
      console.error("Błąd podczas pobierania komentarzy:", error);
      setComments([]);
    }
  };

  // Dodaj nowy komentarz
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${API_URL}/comments/create`,
        {
          content: newComment,
          ticket_id: ticketId
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      setComments([...comments, response.data]);
      setNewComment('');
    } catch (error) {
      console.error("Błąd podczas dodawania komentarza:", error);
      alert("Nie udało się dodać komentarza");
    } finally {
      setLoading(false);
    }
  };

  // Rozpocznij edycję komentarza
  const startEdit = (comment) => {
    setEditingComment(comment.id);
    setEditContent(comment.content);
  };

  // Anuluj edycję
  const cancelEdit = () => {
    setEditingComment(null);
    setEditContent('');
  };

  // Zapisz edytowany komentarz
  const saveEdit = async (commentId) => {
    if (!editContent.trim()) return;

    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${API_URL}/comments/${commentId}`,
        {
          content: editContent
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setComments(comments.map(comment => 
        comment.id === commentId ? response.data : comment
      ));
      setEditingComment(null);
      setEditContent('');
    } catch (error) {
      console.error("Błąd podczas edycji komentarza:", error);
      alert("Nie udało się edytować komentarza");
    }
  };

  // Usuń komentarz
  const deleteComment = async (commentId) => {
    if (!window.confirm("Czy na pewno chcesz usunąć ten komentarz?")) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${API_URL}/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setComments(comments.filter(comment => comment.id !== commentId));
    } catch (error) {
      console.error("Błąd podczas usuwania komentarza:", error);
      alert("Nie udało się usunąć komentarza");
    }
  };

  // Funkcja do formatowania daty
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 1) return "teraz";
    if (diffInMinutes < 60) return `${diffInMinutes} min temu`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} godz temu`;
    return date.toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const canModifyComment = (comment) => {
    return currentUser && currentUser.id === comment.user_id;
  };

  const isMyComment = (comment) => {
    return currentUser && currentUser.id === comment.user_id;
  };

  const getUserDisplayName = (comment) => {
    if (isMyComment(comment)) return 'Ty';
    if (comment.user) {
      return comment.user.full_name || comment.user.username;
    }
    return `User #${comment.user_id}`;
  };

  const getUserInitials = (comment) => {
    if (isMyComment(comment) && currentUser) {
      return currentUser.username.charAt(0).toUpperCase();
    }
    if (comment.user && comment.user.username) {
      return comment.user.username.charAt(0).toUpperCase();
    }
    return '?';
  };

  return (
    <div className="comments-container">
      <h3 className="comments-title">
        Komentarze ({comments.length})
      </h3>

      {/* Lista komentarzy */}
      <div className="comments-list">
        {comments.length === 0 ? (
          <div className="no-comments">
            <p>Brak komentarzy. Bądź pierwszy!</p>
          </div>
        ) : (
          comments.map((comment) => (
            <div 
              key={comment.id} 
              className={`comment ${isMyComment(comment) ? 'comment-right' : 'comment-left'}`}
            >
              <div className="comment-bubble">
                <div className="comment-header">
                  <div className="comment-user">
                    <div className="user-avatar">
                      {getUserInitials(comment)}
                    </div>
                    <div className="user-info">
                      <span className="username">
                        {getUserDisplayName(comment)}
                      </span>
                      <span className="comment-time">
                        {formatDate(comment.created_at)}
                      </span>
                    </div>
                  </div>
                  
                  {canModifyComment(comment) && (
                    <div className="comment-actions">
                      <button 
                        className="action-btn edit-btn"
                        onClick={() => startEdit(comment)}
                        title="Edytuj"
                      >
                        ✏️
                      </button>
                      <button 
                        className="action-btn delete-btn"
                        onClick={() => deleteComment(comment.id)}
                        title="Usuń"
                      >
                        🗑️
                      </button>
                    </div>
                  )}
                </div>

                <div className="comment-content">
                  {editingComment === comment.id ? (
                    <div className="edit-form">
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="edit-textarea"
                        rows="3"
                        placeholder="Edytuj komentarz..."
                      />
                      <div className="edit-actions">
                        <button 
                          className="save-btn"
                          onClick={() => saveEdit(comment.id)}
                        >
                          Zapisz
                        </button>
                        <button 
                          className="cancel-btn"
                          onClick={cancelEdit}
                        >
                          Anuluj
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="comment-text">{comment.content}</p>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Formularz dodawania komentarza */}
      <form className="add-comment-form" onSubmit={handleAddComment}>
        <div className="input-group">
          <div className="current-user-avatar">
            {currentUser ? currentUser.username.charAt(0).toUpperCase() : '?'}
          </div>
          <div className="input-container">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Napisz komentarz..."
              className="comment-input"
              rows="2"
              disabled={loading}
            />
            <button 
              type="submit" 
              className="send-btn"
              disabled={loading || !newComment.trim()}
            >
              {loading ? 'Wysyłanie...' : 'Wyślij'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Comments;
