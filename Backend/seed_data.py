"""Seed script do wypełnienia bazy ticketapp.db przykładowymi danymi.

Uruchom z katalogu Backend:

    python seed_data.py

Jeśli plik bazy istnieje i chcesz czyste dane – usuń ticketapp.db przed startem.
"""

from datetime import datetime, timedelta, timezone
import os
import random
import argparse
from typing import Tuple
from sqlmodel import Session, select

from database import engine, create_db_and_tables
from models.user import User
from models.group import Group
from models.ticket import Ticket
from models.ticketattachment import TicketAttachment  # ensure mapper is registered
from models.comment import Comment
from models.ticket_template import TicketTemplate
from models.guide import Guide
from models.mailconfig import MailConfig
from models.userpermissions import UserPermissions
from auth.security import hash_password

# Stałe pomocnicze dla losowych danych
STATUSES = ["open", "in_progress", "closed"]
PRIORITIES = ["low", "medium", "high"]
SLAS = [None, "8h", "16h", "24h", "48h"]
CATEGORIES = [None, "network", "auth", "hardware", "software", "procurement", "security"]
DEPARTMENTS = [None, "IT", "HR", "Finance", "Marketing", "Sales"]
ISSUE_TITLES = [
    "Nie działa VPN",
    "Problem z drukarką",
    "Błąd logowania",
    "Wolne działanie aplikacji",
    "Awaria sieci Wi-Fi",
    "Aktualizacja oprogramowania",
    "Brak dostępu do plików",
    "Prośba o nowy sprzęt",
]
COMMENT_SNIPPETS = [
    "Sprawdzam logi serwera.",
    "Proszę o więcej szczegółów.",
    "Wygląda na problem z DNS.",
    "Czy błąd pojawia się nadal?",
    "Zgłoszenie przekazane do zespołu.",
    "Zrestartowałem usługę — proszę sprawdzić.",
    "Zamknę, jeśli nie pojawią się nowe informacje.",
]


def get_or_create(session: Session, model, defaults=None, **kwargs):
    stmt = select(model).filter_by(**kwargs)
    obj = session.exec(stmt).first()
    if obj:
        return obj, False
    params = {**kwargs}
    if defaults:
        params.update(defaults)
    obj = model(**params)
    session.add(obj)
    return obj, True


def seed_users(session: Session):
    users_data = [
        {"username": "admin", "password": "admin123", "full_name": "System Administrator", "email": "admin@example.com", "is_admin": True, "is_superuser": True, "role": "admin"},
        {"username": "anna", "password": "password1", "full_name": "Anna Kowalska", "email": "anna@example.com", "role": "support"},
        {"username": "bartek", "password": "password2", "full_name": "Bartosz Nowak", "email": "bartek@example.com", "role": "support"},
        {"username": "celina", "password": "password3", "full_name": "Celina Zielińska", "email": "celina@example.com", "role": "employee"},
        {"username": "darek", "password": "password4", "full_name": "Dariusz Wójcik", "email": "darek@example.com", "role": "employee"},
    ]
    created = []
    for u in users_data:
        plain = u.pop("password")
        obj, was_created = get_or_create(
            session,
            User,
            username=u["username"],
            defaults={
                **u,
                "password": hash_password(plain),
                "department": "IT",  # domyślne
                "is_active": True,
            },
        )
        if was_created:
            created.append(obj.username)
    return created


def seed_more_users(session: Session, count: int = 20):
    """Dodaj losowych użytkowników (user001, user002, ...) bez duplikatów."""
    created = []
    # policz ilu już jest userów o prefiksie 'user'
    # będziemy inkrementować, by zachować unikalność
    existing_usernames = {u.username for u in session.exec(select(User)).all()}
    idx = 1
    added = 0
    roles = ["employee", "support", "employee", "employee"]  # częściej employee
    while added < count:
        username = f"user{idx:03d}"
        idx += 1
        if username in existing_usernames:
            continue
        role = random.choice(roles)
        email = f"{username}@example.com"
        defaults = {
            "password": hash_password(f"{username}123"),
            "full_name": f"Użytkownik {username.upper()}",
            "email": email,
            "department": random.choice(DEPARTMENTS),
            "is_active": True,
            "is_admin": False,
            "is_superuser": False,
            "role": role,
        }
        obj, was_created = get_or_create(session, User, username=username, defaults=defaults)
        if was_created:
            created.append(username)
            existing_usernames.add(username)
            added += 1
    return created


def seed_groups(session: Session):
    groups = [
        {"name": "IT Support", "description": "Grupa obsługi zgłoszeń IT"},
        {"name": "HR", "description": "Zespół HR"},
        {"name": "Finance", "description": "Dział finansowy"},
    ]
    created = []
    for g in groups:
        obj, was_created = get_or_create(session, Group, name=g["name"], defaults={"description": g["description"]})
        if was_created:
            created.append(obj.name)
    # przypisz część użytkowników do grup
    it_support = session.exec(select(Group).where(Group.name == "IT Support")).first()
    if it_support:
        admins = session.exec(select(User).where(User.is_admin == True)).all()  # noqa: E712
        for a in admins:
            if a not in it_support.users:
                it_support.users.append(a)
    session.flush()
    return created


def seed_more_groups(session: Session):
    """Dodaj kilka dodatkowych grup jeśli nie istnieją."""
    extra = [
        {"name": "Operations", "description": "Zespół operacyjny"},
        {"name": "Security", "description": "Zespół bezpieczeństwa"},
    ]
    created = []
    for g in extra:
        obj, was_created = get_or_create(session, Group, name=g["name"], defaults={"description": g["description"]})
        if was_created:
            created.append(obj.name)
    return created


def assign_users_to_random_groups(session: Session, max_groups_per_user: int = 1):
    users = session.exec(select(User)).all()
    groups = session.exec(select(Group)).all()
    if not users or not groups:
        return 0
    count = 0
    for u in users:
        # nie dubluj już istniejących powiązań
        assigned = set(g.id for g in getattr(u, "groups", []))
        target = random.randint(0, max_groups_per_user)
        sample = random.sample(groups, k=min(target, len(groups))) if target > 0 else []
        for g in sample:
            if g.id not in assigned:
                g.users.append(u)
                count += 1
    return count


def seed_permissions(session: Session):
    users = session.exec(select(User)).all()
    created = []
    for u in users:
        if u.permissions:
            continue
        # Admin ma wszystko
        if u.is_admin or u.is_superuser:
            perms = UserPermissions(
                user_id=u.id,
                can_create_ticket=True,
                can_view_ticket=True,
                can_edit_ticket=True,
                can_delete_ticket=True,
                can_assign_ticket=True,
                can_add_guides=True,
                can_change_password=True,
                can_change_username=True,
                can_see_IP_address=True,
                can_add_group_tickets=True,
                can_view_SLA=True,
            )
        else:
            # Rola support ma rozszerzone
            if u.role == "support":
                perms = UserPermissions(
                    user_id=u.id,
                    can_create_ticket=True,
                    can_view_ticket=True,
                    can_edit_ticket=True,
                    can_assign_ticket=True,
                    can_change_password=True,
                    can_add_group_tickets=True,
                )
            else:  # employee
                perms = UserPermissions(user_id=u.id)
        session.add(perms)
        created.append(u.username)
    return created


def seed_templates(session: Session):
    templates = [
        {"name": "Awaria sieci", "description": "Zgłoszenie problemu z dostępem do sieci", "default_priority": "high", "default_SLA": "8h", "default_description": "Brak połączenia z siecią w segmencie biurowym."},
        {"name": "Reset hasła", "description": "Prośba o reset hasła", "default_priority": "low", "default_SLA": "24h"},
        {"name": "Problem z drukarką", "description": "Drukarka nie drukuje / błąd sterownika", "default_priority": "medium", "default_SLA": "16h"},
    ]
    created = []
    for t in templates:
        obj, was_created = get_or_create(session, TicketTemplate, name=t["name"], defaults=t)
        if was_created:
            created.append(obj.name)
    return created


def seed_tickets(session: Session):
    users = session.exec(select(User)).all()
    if not users:
        return []
    admin = next((u for u in users if u.username == "admin"), users[0])
    anna = next((u for u in users if u.username == "anna"), users[0])
    bartek = next((u for u in users if u.username == "bartek"), users[0])

    tickets = [
        {"title": "Nie działa VPN", "description": "Użytkownik nie może połączyć się z VPN.", "priority": "high", "status": "open", "author": anna, "assignee": bartek, "SLA": "8h", "category": "network"},
        {"title": "Błąd logowania do systemu", "description": "Pojawia się komunikat o błędzie przy logowaniu.", "priority": "medium", "status": "in_progress", "author": bartek, "assignee": admin, "SLA": "16h", "category": "auth"},
        {"title": "Zgłoszenie nowego sprzętu", "description": "Potrzebny nowy laptop dla działu marketingu.", "priority": "low", "status": "open", "author": anna, "assignee": None, "SLA": "24h", "category": "procurement"},
    ]
    created = []
    for t in tickets:
        # sprawdź czy istnieje po tytule
        existing = session.exec(select(Ticket).where(Ticket.title == t["title"])).first()
        if existing:
            continue
        obj = Ticket(
            title=t["title"],
            description=t["description"],
            priority=t["priority"],
            status=t["status"],
            SLA=t["SLA"],
            category=t.get("category"),
            user_id=t["author"].id,
            assignee_id=t["assignee"].id if t["assignee"] else None,
            is_group_ticket=False,
        )
        session.add(obj)
        created.append(obj.title)
    session.flush()
    return created


def seed_bulk_tickets(
    session: Session,
    count: int = 50,
    comments_per_ticket: Tuple[int, int] = (1, 3),
):
    users = session.exec(select(User)).all()
    groups = session.exec(select(Group)).all()
    if not users:
        return {"tickets": 0, "comments": 0}

    existing_titles = {t.title for t in session.exec(select(Ticket)).all()}
    created_tickets = 0
    created_comments = 0

    # licznik zapewniający unikalność tytułów
    seq = len(existing_titles) + 1

    for _ in range(count):
        author = random.choice(users)
        assignee = random.choice(users)
        # unikaj przypisania do siebie czasem
        if random.random() < 0.3:
            assignee = author
        category = random.choice(CATEGORIES)
        base_title = random.choice(ISSUE_TITLES)
        title = f"{base_title} #{seq}"
        seq += 1
        if title in existing_titles:
            continue
        existing_titles.add(title)

        is_group = random.random() < 0.25 and len(groups) > 0
        group = random.choice(groups) if is_group else None

        t = Ticket(
            title=title,
            description=f"Automatycznie wygenerowane zgłoszenie: {base_title}.",
            status=random.choice(STATUSES),
            priority=random.choice(PRIORITIES),
            SLA=random.choice(SLAS),
            departments=random.choice(DEPARTMENTS),
            category=category,
            user_id=author.id,
            assignee_id=assignee.id,
            is_group_ticket=bool(group),
            group_id=group.id if group else None,
        )
        # czasem ustaw due_date
        if random.random() < 0.6:
            t.due_date = datetime.now(timezone.utc) + timedelta(hours=random.choice([8, 16, 24, 48, 72]))
        session.add(t)
        session.flush()  # upewnij się, że t.id jest dostępne
        created_tickets += 1

        # komentarze
        cmin, cmax = comments_per_ticket
        for _ in range(random.randint(cmin, cmax)):
            commenter = random.choice(users)
            content = random.choice(COMMENT_SNIPPETS)
            c = Comment(content=content, ticket_id=t.id, user_id=commenter.id)
            session.add(c)
            created_comments += 1

    return {"tickets": created_tickets, "comments": created_comments}


def seed_comments(session: Session):
    tickets = session.exec(select(Ticket)).all()
    users = session.exec(select(User)).all()
    if not tickets or not users:
        return []
    sample = [
        (tickets[0], users[1], "Sprawdzam logi serwera."),
        (tickets[0], users[2], "Wygląda na problem z DNS."),
        (tickets[-1], users[0], "Zamówię sprzęt po akceptacji."),
    ]
    created = []
    for ticket, user, content in sample:
        existing = session.exec(
            select(Comment).where(Comment.ticket_id == ticket.id, Comment.content == content)
        ).first()
        if existing:
            continue
        c = Comment(content=content, ticket_id=ticket.id, user_id=user.id)
        session.add(c)
        created.append(f"{ticket.title}: {content[:20]}...")
    return created


def seed_guides(session: Session):
    guides = [
        {"title": "Konfiguracja VPN", "content_type": "text", "duration": 5},
        {"title": "Reset hasła w systemie", "content_type": "text", "duration": 3},
        {"title": "Dodanie drukarki sieciowej", "content_type": "video", "duration": 7},
    ]
    created = []
    for g in guides:
        obj, was_created = get_or_create(session, Guide, title=g["title"], defaults=g)
        if was_created:
            created.append(obj.title)
    return created


def seed_mailconfig(session: Session):
    existing = session.exec(select(MailConfig)).first()
    if existing:
        return False
    mc = MailConfig(
        smtp_server="smtp.example.com",
        smtp_port=587,
        use_tls=True,
        use_ssl=False,
        username="noreply@example.com",
        password="secret",  # w realnym systemie użyj bezpiecznego przechowywania
        sender_email="noreply@example.com",
    )
    session.add(mc)
    return True


def main():
    parser = argparse.ArgumentParser(description="Seeduj bazę ticketapp.db przykładowymi danymi")
    parser.add_argument("--reset", action="store_true", help="Usuń istniejącą bazę ticketapp.db przed seedowaniem")
    parser.add_argument("--extra-users", type=int, default=20, help="Dodatkowi losowi użytkownicy do dodania")
    parser.add_argument("--bulk-tickets", type=int, default=50, help="Liczba losowych zgłoszeń do dodania")
    parser.add_argument("--comments-per-ticket", type=str, default="1-3", help="Zakres liczby komentarzy na zgłoszenie, np. 1-3")
    parser.add_argument("--extra-guides", type=int, default=3, help="Dodatkowe poradniki do dodania (losowe)")
    args = parser.parse_args()

    if args.reset and os.path.exists("ticketapp.db"):
        os.remove("ticketapp.db")

    create_db_and_tables()
    with Session(engine) as session:
        report = {}
        report["users_base"] = seed_users(session)
        session.commit()

        report["groups_base"] = seed_groups(session)
        report["groups_extra"] = seed_more_groups(session)
        session.commit()

        # dodatkowi użytkownicy + przypisanie do grup
        report["users_extra"] = seed_more_users(session, args.extra_users)
        session.commit()
        assigned_count = assign_users_to_random_groups(session, max_groups_per_user=1)
        report["group_assignments"] = assigned_count
        session.commit()

        report["permissions"] = seed_permissions(session)
        session.commit()

        report["templates"] = seed_templates(session)
        session.commit()

        # bazowe 3 zgłoszenia + komentarze
        report["tickets_base"] = seed_tickets(session)
        session.commit()

        # parsowanie zakresu komentarzy
        try:
            cmin, cmax = [int(x) for x in args.comments_per_ticket.split("-")]
        except Exception:
            cmin, cmax = 1, 3

        bulk_stats = seed_bulk_tickets(session, count=args.bulk_tickets, comments_per_ticket=(cmin, cmax))
        report["tickets_bulk"] = bulk_stats
        session.commit()

        report["comments_base"] = seed_comments(session)
        session.commit()

        # poradniki bazowe + ewentualne dodatkowe
        report["guides_base"] = seed_guides(session)
        # dodatkowe poradniki
        for i in range(args.extra_guides):
            title = f"Poradnik dodatkowy #{i+1}"
            get_or_create(session, Guide, title=title, defaults={"content_type": "text", "duration": random.choice([2, 3, 5, 8])})
        session.commit()

        report["mailconfig_created"] = seed_mailconfig(session)
        session.commit()

        print("==== SEED REPORT ====")
        for k, v in report.items():
            print(f"{k}: {v}")


if __name__ == "__main__":
    main()
