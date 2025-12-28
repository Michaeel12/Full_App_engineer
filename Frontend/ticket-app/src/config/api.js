// Frontend/ticket-app/src/config/api.js
const getApiUrl = () => {
  // Jeśli jest ustawiona zmienna środowiskowa, użyj jej
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  
  // Dla development - localhost
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:8000';
  }
  
  // Dla production - detekcja automatyczna
  return `http://${window.location.hostname}:8000`;
};

export const API_URL = getApiUrl();