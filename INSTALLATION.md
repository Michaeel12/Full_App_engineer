# Instrukcja Instalacji i Uruchomienia Aplikacji LanTicket

## Spis treści
- [Wymagania](#wymagania)
- [Instalacja Backendu](#instalacja-backendu)
- [Instalacja Frontendu](#instalacja-frontendu)
- [Uruchomienie Aplikacji](#uruchomienie-aplikacji)
- [Domyślne dane logowania](#domyślne-dane-logowania)
- [Rozwiązywanie problemów](#rozwiązywanie-problemów)

## Wymagania

### Wymagane oprogramowanie:

#### Python
- **Wersja:** Python 3.8 lub nowszy (zalecane: Python 3.9 - 3.11)
- **Sprawdzenie wersji:**
  ```bash
  python --version
  # lub
  python3 --version
  ```
- **Instalacja:**
  - Windows: Pobierz z [python.org](https://www.python.org/downloads/)
  - Linux: `sudo apt install python3 python3-pip python3-venv`
  - Mac: `brew install python3`

**Uwaga:** Upewnij się, że podczas instalacji na Windows zaznaczasz opcję "Add Python to PATH"

#### Node.js i npm
- **Wersja Node.js:** 14.x lub nowszy (zalecane: 16.x lub 18.x LTS)
- **Wersja npm:** 6.x lub nowszy (instaluje się automatycznie z Node.js)
- **Sprawdzenie wersji:**
  ```bash
  node --version
  npm --version
  ```
- **Instalacja:**
  - Windows/Mac/Linux: Pobierz z [nodejs.org](https://nodejs.org/) (zalecana wersja LTS)
  - Linux (alternatywnie): 
    ```bash
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
    ```

#### Dodatkowe narzędzia
- **Git** (opcjonalnie) - do klonowania repozytorium
- **Edytor kodu** - zalecany VS Code, PyCharm lub inny

## Instalacja Backendu

### 1. Przejdź do katalogu Backend
```bash
cd Engineer/Backend
```

### 2. Utwórz wirtualne środowisko Python (zalecane)
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Linux/Mac
python3 -m venv venv
source venv/bin/activate
```

### 3. Zainstaluj wymagane pakiety
```bash
pip install -r requirements.txt
```

**Uwaga:** W pliku `requirements.txt` jest błąd w linii z `moviepy`. Jeśli wystąpi problem, zainstaluj ręcznie:
```bash
pip install moviepy==1.0.3
```

### 4. Inicjalizacja bazy danych
Baza danych SQLite zostanie automatycznie utworzona przy pierwszym uruchomieniu aplikacji jako `ticketapp.db` w katalogu Backend.

Opcjonalnie możesz załadować dane testowe:
```bash
python seed_data.py
```

## Instalacja Frontendu

### 1. Przejdź do katalogu Frontend
```bash
cd Engineer/Frontend/ticket-app
```

### 2. Zainstaluj zależności npm
```bash
npm install
```

### 3. Konfiguracja adresu API

**WAŻNE:** Przed uruchomieniem aplikacji na localhost, edytuj plik `.env`:

```bash
# Engineer/Frontend/ticket-app/.env
HOST=0.0.0.0
REACT_APP_API_URL=http://localhost:8000
```

Zmień `REACT_APP_API_URL` z domyślnego adresu IP (np. `http://192.168.1.7:8000`) na:
```
REACT_APP_API_URL=http://localhost:8000
```

**Uwaga:** Jeśli uruchamiasz aplikację w sieci lokalnej i chcesz aby była dostępna z innych urządzeń, ustaw odpowiedni adres IP:
```
REACT_APP_API_URL=http://[TWOJE_IP]:8000
```

## Uruchomienie Aplikacji

### Backend (FastAPI)

1. Upewnij się, że jesteś w katalogu `Engineer/Backend` i masz aktywne wirtualne środowisko
2. Uruchom serwer:

```bash
# Podstawowe uruchomienie
uvicorn app:app --reload

# Uruchomienie z dostępem z sieci lokalnej
uvicorn app:app --host 0.0.0.0 --port 8000 --reload

# Uruchomienie bez auto-reload (produkcja)
uvicorn app:app --host 0.0.0.0 --port 8000
```

Backend będzie dostępny pod adresem: **http://localhost:8000**
Dokumentacja API (Swagger): **http://localhost:8000/docs**

### Frontend (React)

1. Upewnij się, że jesteś w katalogu `Engineer/Frontend/ticket-app`
2. Uruchom aplikację:

```bash
npm start
```

Frontend będzie dostępny pod adresem: **http://localhost:3000**

**Uwaga:** Aplikacja React automatycznie otworzy się w przeglądarce. Jeśli nie, otwórz ręcznie http://localhost:3000

## Domyślne dane logowania

Po pierwszym uruchomieniu backendu zostanie automatycznie utworzone konto administratora:

- **Login:** `admin`
- **Hasło:** `admin123`

**WAŻNE:** Zmień hasło administratora po pierwszym logowaniu!

## Struktura katalogów

```
Engineer/
├── Backend/              # Serwer FastAPI
│   ├── app.py           # Główny plik aplikacji
│   ├── database.py      # Konfiguracja bazy danych
│   ├── requirements.txt # Zależności Python
│   ├── models/          # Modele danych
│   ├── routes/          # Endpointy API
│   ├── crud/            # Operacje na bazie danych
│   ├── auth/            # Autoryzacja i JWT
│   └── schemas/         # Schematy Pydantic
│
└── Frontend/
    └── ticket-app/      # Aplikacja React
        ├── src/         # Kod źródłowy
        ├── public/      # Pliki statyczne
        └── package.json # Zależności npm
```

## Rozwiązywanie problemów

### Backend nie uruchamia się

**Problem:** Błąd `ModuleNotFoundError`
```bash
# Rozwiązanie: Zainstaluj ponownie zależności
pip install -r requirements.txt
```

**Problem:** Port 8000 jest zajęty
```bash
# Rozwiązanie: Użyj innego portu
uvicorn app:app --port 8001 --reload
# Pamiętaj aby zmienić też port w .env frontendu!
```

### Frontend nie łączy się z backendem

**Problem:** Błędy CORS lub "Network Error"
```
# Rozwiązanie 1: Sprawdź czy backend działa
# Otwórz http://localhost:8000/docs

# Rozwiązanie 2: Sprawdź plik .env
# Engineer/Frontend/ticket-app/.env
REACT_APP_API_URL=http://localhost:8000

# Rozwiązanie 3: Zrestartuj frontend po zmianie .env
npm start
```

### Problemy z npm install

**Problem:** Błędy podczas instalacji pakietów
```bash
# Rozwiązanie: Wyczyść cache i zainstaluj ponownie
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Baza danych nie działa poprawnie

**Problem:** Błędy związane z bazą danych
```bash
# Rozwiązanie: Usuń bazę i pozwól jej się utworzyć ponownie
# UWAGA: Spowoduje to utratę wszystkich danych!
cd Engineer/Backend
rm ticketapp.db
# Uruchom ponownie backend - baza zostanie utworzona automatycznie
```

## Dodatkowe informacje

### Tryb developerski vs produkcyjny

**Development:**
- Backend z `--reload` - automatyczne przeładowanie po zmianach
- Frontend z `npm start` - hot reload, tryb developerski

**Production:**
- Backend bez `--reload`
- Frontend: `npm run build` - tworzy zoptymalizowaną wersję w katalogu `build/`

### Dostęp z sieci lokalnej

Aby aplikacja była dostępna z innych urządzeń w sieci:

1. Backend - uruchom z `--host 0.0.0.0`
2. Znajdź swoje IP: `ipconfig` (Windows) lub `ifconfig` (Linux/Mac)
3. Zmień `.env` frontendu na: `REACT_APP_API_URL=http://[TWOJE_IP]:8000`
4. Dostęp z innych urządzeń: `http://[TWOJE_IP]:3000`

### Testy

Backend posiada testy jednostkowe:
```bash
cd Engineer/Backend
pytest
```

## Wsparcie

W razie problemów sprawdź:
- Logi backendu w terminalu gdzie uruchomiono `uvicorn`
- Konsolę przeglądarki (F12) dla błędów frontendu
- Dokumentację API pod http://localhost:8000/docs
