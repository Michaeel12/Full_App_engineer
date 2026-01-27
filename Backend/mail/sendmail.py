import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import List, Union
import logging
from .mailConfig import get_mail_config

logger = logging.getLogger(__name__)

def translate_status(status: str) -> str:
    """Tłumaczy status z angielskiego na polski"""
    translations = {
        'open': 'Otwarte',
        'in_progress': 'W trakcie',
        'closed': 'Zamknięte',
        'resolved': 'Rozwiązane'
    }
    return translations.get(status.lower() if status else '', status)

def translate_priority(priority: str) -> str:
    """Tłumaczy priorytet z angielskiego na polski"""
    translations = {
        'low': 'Niski',
        'medium': 'Średni',
        'high': 'Wysoki',
        'critical': 'Krytyczny'
    }
    return translations.get(priority.lower() if priority else '', priority)

def send_email(
    subject: str,
    recipients: Union[str, List[str]],
    body: str,
    html: str = None
) -> bool:
    try:
        config = get_mail_config()
        
        smtp_server = os.getenv('MAIL_SERVER') or config.get('MAIL_SERVER')
        smtp_port = int(os.getenv('MAIL_PORT') or config.get('MAIL_PORT', 587))
        username = os.getenv('MAIL_USERNAME') or config.get('MAIL_USERNAME')
        password = os.getenv('MAIL_PASSWORD') or config.get('MAIL_PASSWORD')
        from_email = os.getenv('MAIL_FROM') or config.get('MAIL_FROM')
        from_name = os.getenv('MAIL_FROM_NAME') or config.get('MAIL_FROM_NAME', '')
        use_tls = (os.getenv('MAIL_USE_TLS') or str(config.get('MAIL_USE_TLS', True))).lower() == 'true'
        use_ssl = (os.getenv('MAIL_USE_SSL') or str(config.get('MAIL_USE_SSL', False))).lower() == 'true'
        
        if not all([smtp_server, username, password, from_email]):
            raise ValueError(f"Brak wymaganej konfiguracji SMTP. Sprawdź zmienne środowiskowe lub mailConfig.py. "
                           f"Mamy: server={smtp_server}, username={username}, from={from_email}")
        
        if isinstance(recipients, str):
            recipients = [recipients]
            
        if html:
            msg = MIMEMultipart('alternative')
            msg.attach(MIMEText(body, 'plain', 'utf-8'))
            msg.attach(MIMEText(html, 'html', 'utf-8'))
        else:
            msg = MIMEText(body, 'plain', 'utf-8')
        
        # Formatuj From header z nazwą nadawcy jeśli podana
        if from_name:
            msg['From'] = f'"{from_name}" <{from_email}>'
        else:
            msg['From'] = from_email
        msg['To'] = ', '.join(recipients)
        msg['Subject'] = subject
            
        logger.debug(f"Łączenie z {smtp_server}:{smtp_port}, TLS={use_tls}, SSL={use_ssl}")
        
        if smtp_port == 465 and use_ssl:
            server = smtplib.SMTP_SSL(smtp_server, smtp_port)
        else:
            server = smtplib.SMTP(smtp_server, smtp_port)
            if use_tls:
                server.starttls()
                
        server.login(username, password)
        
        text = msg.as_string()
        server.sendmail(from_email, recipients, text)
        server.quit()
        
        logger.info(f"Email wysłany pomyślnie do: {', '.join(recipients)}")
        return True
        
    except Exception as e:
        logger.error(f"Błąd podczas wysyłania emaila: {str(e)}")
        raise



def format_field_value(field: str, value) -> str:
    if value is None or value == "":
        return "brak"
    
    if field == 'closed_at' and value:
        if hasattr(value, 'strftime'):
            return value.strftime('%Y-%m-%d %H:%M:%S')
        return str(value)
    
    if field == 'assignee_id' and isinstance(value, str):
        if "(ID:" in value:
            return value.split(" (ID:")[0]
        return value
    
    # Tłumaczenie statusu i priorytetu
    if field == 'status':
        return translate_status(str(value))
    
    if field == 'priority':
        return translate_priority(str(value))
    
    return str(value)


def build_ticket_change_email(ticket_id: int, ticket_title: str, changes: dict) -> tuple:
    subject = f"Ticket #{ticket_id} został zaktualizowany"
    
    # Przygotowanie listy zmian
    change_lines = []
    change_html_lines = []
    
    field_labels = {
        'status': 'Status',
        'priority': 'Priorytet', 
        'title': 'Tytuł',
        'description': 'Opis',
        'departments': 'Departamenty',
        'category': 'Kategoria',
        'assignee_id': 'Przypisany do',
        'closed_at': 'Data zamknięcia',
        'SLA': 'SLA'
    }
    
    for field, change in changes.items():
        label = field_labels.get(field, field)
        old_val = format_field_value(field, change.get('old'))
        new_val = format_field_value(field, change.get('new'))
        
        if old_val == "brak":
            change_lines.append(f"- {label}: {new_val}")
            change_html_lines.append(f"<li><strong>{label}:</strong> {new_val}</li>")
        else:
            change_lines.append(f"- {label}: {old_val} -> {new_val}")
            change_html_lines.append(f"<li><strong>{label}:</strong> {old_val} -> {new_val}</li>")
    
    # Treść plain text
    body = f"""
Witaj!

Twój ticket #{ticket_id} "{ticket_title}" został zaktualizowany.

Zmiany:
{chr(10).join(change_lines)}

Możesz sprawdzić szczegóły ticketu w systemie.

Pozdrawienia,
System Ticketów
"""
    
    # Treść HTML
    html = f"""
<html>
<body>
    <h2>Twój ticket #{ticket_id} został zaktualizowany</h2>
    <p><strong>Tytuł:</strong> {ticket_title}</p>
    
    <h3>Zmiany:</h3>
    <ul>
        {chr(10).join(change_html_lines)}
    </ul>
    
    <p>Możesz sprawdzić szczegóły ticketu w systemie.</p>
    
    <hr>
    <p><em>System Ticketów</em></p>
</body>
</html>
"""
    
    return subject, body.strip(), html


def build_ticket_created_email(ticket_id: int, ticket_title: str, ticket_status: str, ticket_priority: str) -> tuple:
    subject = f"Nowy ticket #{ticket_id} został utworzony"
    
    # Tłumaczenie statusu i priorytetu
    translated_status = translate_status(ticket_status)
    translated_priority = translate_priority(ticket_priority)
    
    # Treść plain text
    body = f"""
Witaj!

Twój ticket został pomyślnie utworzony w systemie.

Szczegóły:
- Numer ticketu: #{ticket_id}
- Tytuł: {ticket_title}
- Status: {translated_status}
- Priorytet: {translated_priority}

Otrzymasz powiadomienie email gdy ticket zostanie zaktualizowany.

Pozdrawienia,
System Ticketów
"""
    
    # Treść HTML
    html = f"""
<html>
<body>
    <h2>Ticket #{ticket_id} został utworzony</h2>
    <p>Twój ticket został pomyślnie utworzony w systemie.</p>
    
    <h3>Szczegóły:</h3>
    <ul>
        <li><strong>Numer ticketu:</strong> #{ticket_id}</li>
        <li><strong>Tytuł:</strong> {ticket_title}</li>
        <li><strong>Status:</strong> {translated_status}</li>
        <li><strong>Priorytet:</strong> {translated_priority}</li>
    </ul>
    
    <p>Otrzymasz powiadomienie email gdy ticket zostanie zaktualizowany.</p>
    
    <hr>
    <p><em>System Ticketów</em></p>
</body>
</html>
"""
    
    return subject, body.strip(), html


def build_password_reset_email(user_name: str, reset_link: str = None, password_changed: bool = False) -> tuple:
    subject = "Reset hasła - System Ticketów"
    
    if reset_link:
        # Email z linkiem do resetu
        body = f"""
Witaj {user_name}!

Otrzymaliśmy prośbę o reset hasła do Twojego konta.

Kliknij w poniższy link, aby ustawić nowe hasło:
{reset_link}

Link jest ważny przez 24 godziny.

Jeśli nie prosiłeś o reset hasła, zignoruj tę wiadomość.

Pozdrawienia,
System Ticketów
"""
        
        html = f"""
<html>
<body>
    <h2>Reset hasła</h2>
    <p>Witaj {user_name}!</p>
    
    <p>Otrzymaliśmy prośbę o reset hasła do Twojego konta.</p>
    
    <p>
        <a href="{reset_link}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
            Ustaw nowe hasło
        </a>
    </p>
    
    <p><small>Link jest ważny przez 24 godziny.</small></p>
    
    <p>Jeśli nie prosiłeś o reset hasła, zignoruj tę wiadomość.</p>
    
    <hr>
    <p><em>System Ticketów</em></p>
</body>
</html>
"""
    
    elif password_changed:
        # Email z informacją o zmianie hasła (bez pokazywania hasła)
        body = f"""
Witaj {user_name}!

Twoje hasło zostało pomyślnie zmienione.

Jeśli to nie Ty zmieniłeś hasło, skontaktuj się z administratorem systemu.

Możesz teraz zalogować się z nowym hasłem.

Pozdrawienia,
System Ticketów
"""
        
        html = f"""
<html>
<body>
    <h2>Hasło zostało zmienione</h2>
    <p>Witaj {user_name}!</p>
    
    <p>Twoje hasło zostało pomyślnie zmienione.</p>
    
    <div style="background-color: #d4edda; padding: 15px; border-left: 4px solid #28a745; margin: 15px 0;">
        <strong>Hasło zostało zaktualizowane</strong>
    </div>
    
    <p>Jeśli to nie Ty zmieniłeś hasło, skontaktuj się z administratorem systemu.</p>
    <p>Możesz teraz zalogować się z nowym hasłem.</p>
    
    <hr>
    <p><em>System Ticketów</em></p>
</body>
</html>
"""
    
    else:
        raise ValueError("Musisz podać reset_link lub ustawić password_changed=True")
    
    return subject, body.strip(), html


def send_ticket_created_notification(ticket):
    if not (ticket.author and ticket.author.email):
        logger.info(f"Brak emaila autora dla nowego ticketu #{ticket.id}")
        return
    
    try:
        subject, body, html = build_ticket_created_email(
            ticket.id, ticket.title, ticket.status, ticket.priority
        )
        
        send_email(
            subject=subject,
            recipients=[ticket.author.email],
            body=body,
            html=html
        )
        
        logger.info(f"Potwierdzenie utworzenia ticketu #{ticket.id} wysłane do: {ticket.author.email}")
        
    except Exception as e:
        logger.error(f"Błąd podczas wysyłania potwierdzenia utworzenia ticketu #{ticket.id}: {str(e)}")


def send_password_reset_notification(user_email: str, user_name: str, reset_link: str = None, password_changed: bool = False):
    try:
        subject, body, html = build_password_reset_email(
            user_name, reset_link, password_changed
        )
        
        send_email(
            subject=subject,
            recipients=[user_email],
            body=body,
            html=html
        )
        
        logger.info(f"Email resetu hasła wysłany do: {user_email}")
        
    except Exception as e:
        logger.error(f"Błąd podczas wysyłania emaila resetu hasła do {user_email}: {str(e)}")


def build_comment_added_email(ticket_id: int, ticket_title: str, comment_author: str, comment_content: str) -> tuple:
    subject = f"Nowy komentarz do ticketu #{ticket_id}"
    
    max_content_length = 200
    if len(comment_content) > max_content_length:
        short_content = comment_content[:max_content_length] + "..."
    else:
        short_content = comment_content
    
    # Treść plain text
    body = f"""
Witaj!

Dodano nowy komentarz do Twojego ticketu #{ticket_id} "{ticket_title}".

Autor komentarza: {comment_author}

Treść komentarza:
{short_content}

Możesz sprawdzić pełny komentarz w systemie.

Pozdrawienia,
System Ticketów
"""
    
    # Treść HTML
    html = f"""
<html>
<body>
    <h2>Nowy komentarz do ticketu #{ticket_id}</h2>
    <p><strong>Ticket:</strong> {ticket_title}</p>
    <p><strong>Autor komentarza:</strong> {comment_author}</p>
    
    <div style="background-color: #f8f9fa; padding: 15px; border-left: 4px solid #007bff; margin: 15px 0;">
        <strong>Treść komentarza:</strong><br>
        <em>{short_content}</em>
    </div>
    
    <p>Możesz sprawdzić pełny komentarz w systemie.</p>
    
    <hr>
    <p><em>System Ticketów</em></p>
</body>
</html>
"""
    
    return subject, body.strip(), html


def send_comment_notification(ticket, comment, comment_author_name: str):
    recipients = []
    recipient_names = []
    
    if ticket.author and ticket.author.email and comment.user_id != ticket.user_id:
        recipients.append(ticket.author.email)
        recipient_names.append(f"autor ({ticket.author.email})")
    
    if (ticket.assignee and ticket.assignee.email and 
        comment.user_id != ticket.assignee_id and 
        ticket.assignee.email not in recipients):
        recipients.append(ticket.assignee.email)
        recipient_names.append(f"przypisany ({ticket.assignee.email})")
    
    if not recipients:
        logger.info(f"Brak odbiorców do powiadomienia o komentarzu do ticketu #{ticket.id}")
        return
    
    try:
        subject, body, html = build_comment_added_email(
            ticket.id, ticket.title, comment_author_name, comment.content
        )
        
        send_email(
            subject=subject,
            recipients=recipients,
            body=body,
            html=html
        )
        
        recipients_str = ", ".join(recipient_names)
        logger.info(f"Powiadomienie o komentarzu do ticketu #{ticket.id} wysłane do: {recipients_str}")
        
    except Exception as e:
        logger.error(f"Błąd podczas wysyłania powiadomienia o komentarzu do ticketu #{ticket.id}: {str(e)}")


def send_ticket_notification(ticket, changes: dict):
    if not changes:
        return
        
    if not (ticket.author and ticket.author.email):
        logger.info(f"Brak emaila autora dla ticketu #{ticket.id}")
        return
    
    try:
        subject, body, html = build_ticket_change_email(
            ticket.id, ticket.title, changes
        )
        
        send_email(
            subject=subject,
            recipients=[ticket.author.email],
            body=body,
            html=html
        )
        
        logger.info(f"Powiadomienie o zmianach w ticketu #{ticket.id} wysłane do autora: {ticket.author.email}")
        
    except Exception as e:
        logger.error(f"Błąd podczas wysyłania powiadomienia o tickecie #{ticket.id}: {str(e)}")
        logger.debug(f"Szczegóły błędu email: {e.__class__.__name__}: {e}")


def build_ticket_change_email_fixed(ticket_id: int, ticket_title: str, changes: dict) -> tuple:
    subject = f"Ticket #{ticket_id} został zaktualizowany"
    
    # Przygotowanie listy zmian
    change_lines = []
    change_html_lines = []
    
    field_labels = {
        'status': 'Status',
        'priority': 'Priorytet', 
        'title': 'Tytuł',
        'description': 'Opis',
        'departments': 'Departamenty',
        'category': 'Kategoria',
        'assignee_id': 'Przypisany do',
        'closed_at': 'Data zamknięcia'
    }
    
    for field, change in changes.items():
        label = field_labels.get(field, field)
        old_val = change.get('old', 'brak')
        new_val = change.get('new', 'brak')
        
        change_lines.append(f"- {label}: {old_val} -> {new_val}")
        change_html_lines.append(f"<li><strong>{label}:</strong> {old_val} -> {new_val}</li>")
    
    # Treść plain text
    body = f"""
Witaj!

Twój ticket #{ticket_id} "{ticket_title}" został zaktualizowany.

Zmiany:
{chr(10).join(change_lines)}

Możesz sprawdzić szczegóły ticketu w systemie.

Pozdrawienia,
System Ticketów
"""
    
    # Treść HTML
    html = f"""
<html>
<body>
    <h2>Twój ticket #{ticket_id} został zaktualizowany</h2>
    <p><strong>Tytuł:</strong> {ticket_title}</p>
    
    <h3>Zmiany:</h3>
    <ul>
        {chr(10).join(change_html_lines)}
    </ul>
    
    <p>Możesz sprawdzić szczegóły ticketu w systemie.</p>
    
    <hr>
    <p><em>System Ticketów</em></p>
</body>
</html>
"""
    
    return subject, body.strip(), html


def send_ticket_notification(ticket, changes: dict):

    if not changes:
        return
        
    # Wyślij powiadomienie tylko do autora ticketu
    if not (ticket.author and ticket.author.email):
        logger.info(f"Brak emaila autora dla ticketu #{ticket.id}")
        return
    
    try:
        subject, body, html = build_ticket_change_email(
            ticket.id, ticket.title, changes
        )
        
        send_email(
            subject=subject,
            recipients=[ticket.author.email],
            body=body,
            html=html
        )
        
        logger.info(f"Powiadomienie o zmianach w tickecie #{ticket.id} wysłane do autora: {ticket.author.email}")
        
    except Exception as e:
        logger.error(f"Błąd podczas wysyłania powiadomienia o tickecie #{ticket.id}: {str(e)}")


def test_smtp_connection():
    try:
        config = get_mail_config()
        
        smtp_server = os.getenv('MAIL_SERVER') or config.get('MAIL_SERVER')
        smtp_port = int(os.getenv('MAIL_PORT') or config.get('MAIL_PORT', 587))
        username = os.getenv('MAIL_USERNAME') or config.get('MAIL_USERNAME')
        password = os.getenv('MAIL_PASSWORD') or config.get('MAIL_PASSWORD')
        use_tls = (os.getenv('MAIL_USE_TLS') or str(config.get('MAIL_USE_TLS', True))).lower() == 'true'
        use_ssl = (os.getenv('MAIL_USE_SSL') or str(config.get('MAIL_USE_SSL', False))).lower() == 'true'
        
        print(f"Testowanie połączenia z {smtp_server}:{smtp_port}")
        print(f"Użytkownik: {username}")
        print(f"TLS: {use_tls}, SSL: {use_ssl}")
        
        if smtp_port == 465 and use_ssl:
            server = smtplib.SMTP_SSL(smtp_server, smtp_port)
            print("Połączenie SSL utworzone")
        else:
            server = smtplib.SMTP(smtp_server, smtp_port)
            print("Połączenie SMTP utworzone")
            if use_tls:
                server.starttls()
                print("STARTTLS włączony")
        
        server.login(username, password)
        print("Logowanie udane")
        
        server.quit()
        print("Test połączenia zakończony pomyślnie!")
        return True
        
    except Exception as e:
        print(f"Błąd połączenia: {str(e)}")
        return False


def test_mail_config():
    try:
        config = get_mail_config()
        
        smtp_server = os.getenv('MAIL_SERVER') or config.get('MAIL_SERVER')
        smtp_port = int(os.getenv('MAIL_PORT') or config.get('MAIL_PORT', 587))
        username = os.getenv('MAIL_USERNAME') or config.get('MAIL_USERNAME')
        password = os.getenv('MAIL_PASSWORD') or config.get('MAIL_PASSWORD')
        from_email = os.getenv('MAIL_FROM') or config.get('MAIL_FROM')
        from_name = os.getenv('MAIL_FROM_NAME') or config.get('MAIL_FROM_NAME', '')
        use_tls = (os.getenv('MAIL_USE_TLS') or str(config.get('MAIL_USE_TLS', True))).lower() == 'true'
        use_ssl = (os.getenv('MAIL_USE_SSL') or str(config.get('MAIL_USE_SSL', False))).lower() == 'true'
        
        print(f"SMTP Server: {smtp_server}")
        print(f"SMTP Port: {smtp_port}")
        print(f"Username: {username}")
        print(f"From Email: {from_email}")
        print(f"Use TLS: {use_tls}")
        print(f"Use SSL: {use_ssl}")
        
        if not all([smtp_server, username, password, from_email]):
            print("Brak wymaganej konfiguracji SMTP")
            return False
            
        print("Konfiguracja SMTP wygląda poprawnie")
        return True
        
    except Exception as e:
        print(f"Błąd konfiguracji: {e}")
        return False

