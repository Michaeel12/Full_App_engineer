# Backend Aplikacji Ticketingowej

## Opis

Ten projekt to backend dla aplikacji do zarządzania zgłoszeniami (ticketami), zbudowany przy użyciu frameworka **FastAPI**. Zapewnia REST API do obsługi użytkowników, uwierzytelniania oraz tworzenia i zarządzania zgłoszeniami. Aplikacja wykorzystuje **SQLModel** do interakcji z bazą danych SQLite i **JWT** do zabezpieczania endpointów.

## Kluczowe Funkcje

-   **Uwierzytelnianie użytkowników**: Rejestracja i logowanie za pomocą tokenów JWT.
-   **Zarządzanie użytkownikami**: Operacje CRUD (Create, Read, Update, Delete) na użytkownikach (dostępne dla administratorów).
-   **System ról**: Podstawowy podział na role (`admin`, `employee`) w celu kontroli dostępu.
-   **Zarządzanie ticketami**: Tworzenie, odczytywanie, aktualizacja i usuwanie zgłoszeń.
-   **Relacyjna baza danych**: Powiązanie zgłoszeń z użytkownikami, którzy je utworzyli.
-   **Asynchroniczność**: Pełne wykorzystanie możliwości `async/await` dzięki FastAPI.

## Stack Technologiczny

-   **Framework**: FastAPI
-   **Baza danych**: SQLite
-   **ORM**: SQLModel (łączący SQLAlchemy i Pydantic)
-   **Serwer**: Uvicorn
-   **Uwierzytelnianie**: python-jose (dla JWT), passlib (do hashowania haseł)
-   **Walidacja danych**: Pydantic

## Struktura Projektu

Projekt ma logiczną strukturę, która oddziela od siebie poszczególne warstwy aplikacji:

```
/
├── auth/             # Logika uwierzytelniania, JWT i zależności
├── crud/             # Funkcje operujące na bazie danych (Create, Read, Update, Delete)
├── models/           # Modele bazy danych (SQLModel)
├── routes/           # Definicje endpointów API (APIRouter)
├── schemas/          # Schematy Pydantic do walidacji danych wejściowych i wyjściowych
├── app.py            # Główny plik aplikacji FastAPI
├── database.py       # Konfiguracja i inicjalizacja bazy danych
├── requirements.txt  # Zależności projektu
└── ticketapp.db      # Plik bazy danych SQLite
```

## Instalacja i Uruchomienie

1.  **Sklonuj repozytorium** (jeśli jest taka potrzeba).

2.  **Utwórz i aktywuj wirtualne środowisko** (zalecane):
    ```bash
    python -m venv venv
    # Windows
    .\venv\Scripts\activate
    # macOS/Linux
    source venv/bin/activate
    ```

3.  **Zainstaluj zależności**:
    ```bash
    pip install -r requirements.txt
    ```

4.  **Uruchom serwer deweloperski**:
    ```bash
    uvicorn app:app --reload
    ```
    Aplikacja będzie dostępna pod adresem `http://127.0.0.1:8000`.

## Dostępne Endpointy API

Interaktywna dokumentacja (Swagger UI) jest dostępna pod adresem `http://127.0.0.1:8000/docs`.

### Autentykacja (`/auth`)

-   `POST /auth/register`: Rejestracja nowego użytkownika.
-   `POST /auth/login`: Logowanie użytkownika i otrzymanie tokena JWT.
-   `GET /auth/me`: Pobranie danych o aktualnie zalogowanym użytkowniku (wymaga uwierzytelnienia).

### Zarządzanie Użytkownikami (`/users`) - Wymaga uprawnień admina

-   `GET /users/all`: Pobranie listy wszystkich użytkowników.
-   `GET /users/{user_id}`: Pobranie szczegółów konkretnego użytkownika.
-   `PUT /users/{user_id}`: Aktualizacja danych użytkownika.
-   `DELETE /users/{user_id}`: Usunięcie użytkownika.

### Zarządzanie Ticketami (`/tickets`) - Wymaga uwierzytelnienia

-   `POST /tickets/create`: Utworzenie nowego zgłoszenia.
-   `GET /tickets/{ticket_id}`: Pobranie szczegółów konkretnego zgłoszenia.
-   *(Endpointy do aktualizacji, usuwania i listowania ticketów mogą zostać dodane w przyszłości)*

## Modele Danych

### Model `User`

Przechowuje informacje o użytkownikach systemu.

-   `id`: Unikalny identyfikator.
-   `username`: Nazwa użytkownika.
-   `password`: Zahashowane hasło.
-   `full_name`: Imię i nazwisko.
-   `email`: Adres e-mail.
-   `is_active`, `is_admin`, `is_superuser`: Flagi statusu i uprawnień.
-   `role`: Rola w systemie (np. "employee", "admin").
-   `tickets`: Relacja do listy ticketów utworzonych przez użytkownika.

### Model `Ticket`

Przechowuje informacje o zgłoszeniach.

-   `id`: Unikalny identyfikator.
-   `title`: Tytuł zgłoszenia.
-   `description`: Opis problemu.
-   `status`: Aktualny status (np. "open", "in_progress", "closed").
-   `priority`: Priorytet zgłoszenia (np. "low", "medium", "high").
-   `created_at`, `updated_at`: Daty utworzenia i ostatniej modyfikacji.
-   `user_id`: Klucz obcy wskazujący na autora zgłoszenia.
-   `user`: Relacja do obiektu użytkownika, który utworzył ticket.