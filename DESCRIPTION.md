# ScrollPath - RPG Book Tracker

ScrollPath je interaktivna web aplikacija koja pretvara čitanje knjiga u RPG avanturu. Namenjena je ljubiteljima knjiga koji žele da prate svoj napredak na zabavan i motivišući način.

## Glavne Funkcionalnosti

### 1. Upravljanje Profilima
- Korisnici mogu kreirati više profila.
- Prilikom kreiranja bira se početni avatar (Muški - MA01 ili Ženski - FA01).
- Avatari se čuvaju u `/public/avatars/` folderu.

### 2. RPG Sistem Napredovanja
- **XP (Experience Points):** Svaka pročitana knjiga donosi XP po formuli: `broj_strana * koeficijent_kategorije`.
- **Nivoi (Levels):** Korisnici napreduju kroz nivoe sakupljanjem XP-a.
- **Titule:** Svaki nivo nosi specifičnu titulu (npr. "Početnik", "Učenjak", "Majstor Mudrosti").
- **Otključavanje Avatara:** 
    - Na nivou 1, promena avatara je onemogućena.
    - Od nivoa 2, korisnik može promeniti avatar jednom po nivou.
    - Izbor avatara je ograničen na pol izabran pri kreiranju profila (MA za muške, FA za ženske).

### 3. Praćenje Knjiga
- Dodavanje knjiga sa detaljima: Naslov, Autor, Kategorija, Broj strana i Ocena.
- Pregled liste pročitanih knjiga sa vizuelnim prikazom ocena i XP-a.
- Mogućnost brisanja knjiga.

### 4. Kategorije i Koeficijenti
- Korisnici mogu definisati sopstvene kategorije (npr. Fantastika, Nauka, Istorija).
- Svaka kategorija ima svoj koeficijent težine koji direktno utiče na dobijeni XP.

### 5. Scoreboard i Statistika
- **Rang lista:** Upoređivanje napretka svih profila na jednom mestu.
- **Globalna Statistika:** Ukupan broj pročitanih knjiga, ukupno sakupljen XP i prosek XP-a po knjizi.
- **Učestalost Kategorija:** Procentualni prikaz žanrova koje korisnik najviše čita.

## Tehnički Detalji
- **Frontend:** React sa Vite-om.
- **Styling:** Tailwind CSS za moderan i responzivan dizajn.
- **Animacije:** Framer Motion za glatke tranzicije.
- **Ikone:** Lucide React.
- **Baza Podataka:** SQLite (preko Express backend-a) za čuvanje profila, knjiga i kategorija.
- **Backend:** Node.js sa Express-om.

## Dizajn Filozofija
Aplikacija koristi "RPG-card" estetiku sa čistim linijama, pastelnim bojama (brand-indigo) i fokusom na preglednost podataka. Dizajn je optimizovan i za desktop i za mobilne uređaje.
