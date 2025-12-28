import os

def read_log_file():
    log_file_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "app.log")
    try:
        with open(log_file_path, "r", encoding="utf-8") as file:
            content = file.read()
        return content
    except FileNotFoundError:
        return "Plik logów nie został znaleziony. Upewnij się, że aplikacja została uruchomiona."
    except Exception as e:
        return f"Błąd podczas odczytu logów: {str(e)}"