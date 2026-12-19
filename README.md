# Life Hub

A personal dashboard that puts tasks, notes, live gold rates, cricket scores and movie ratings in one place, with a separate page for each feature.

Built with **FastAPI, React and MySQL**.

<!-- Add a screenshot of the Home page here -->
![Home](docs/screenshots/home.png)

## Features

**Accounts**
- Register and log in with a hashed password (bcrypt) and a signed, expiring JWT token
- Every user sees only their own tasks and notes

**To-do**
- Priority, due date and due time
- Edit tasks, filter by All, Active and Done
- Overdue tasks are highlighted, and tasks are sorted by earliest due date
- **Reminders:** a browser notification when a task reaches its due time

**Notes**
- Create, edit, delete and search
- Notes written on the Gold page are tagged "gold" and stay next to the rate

**Gold**
- Live rate in INR per gram for 24K, 22K and 18K
- Every refreshed price is saved, which powers **monthly statistics** (average, lowest, highest, change) and a 30 day trend chart
- Notes panel beside the rate

**Cricket**
- Live matches first, then upcoming and recent results with innings scores

**Movies**
- Search a movie and see its IMDb rating, votes, plot and cast (OMDb) with user reviews (TMDB)



## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router, Vite, plain CSS, hand-written SVG charts |
| Backend | Python, FastAPI, SQLAlchemy, Pydantic |
| Database | MySQL 8 |
| Security | bcrypt password hashing, JWT (PyJWT) |
| External APIs | OMDb, TMDB, GoldAPI.io, CricketData.org |
| HTTP client | httpx |

## How it works

```mermaid
flowchart LR
    A[React app] -->|JWT in header| B[FastAPI]
    B --> C[(MySQL)]
    B --> D[In-memory cache]
    D --> E[OMDb and TMDB]
    D --> F[GoldAPI]
    D --> G[CricketData]
    A -->|polls every 30 s| H[/todos/due-now/]
    H --> B
```

The browser never talks to the external APIs directly. The backend calls them, which keeps the API keys secret and lets it cache responses.

## Design decisions

- **Caching to respect free API limits.** Gold is cached for 2 hours, cricket for 15 minutes, movie searches for 1 hour and movie details for 6 hours.
- **Graceful fallback.** If an external API fails or its limit is reached, the backend serves the last saved data and the page shows a notice instead of an error.
- **Database as a persistent cache.** Gold prices are stored in MySQL, so a server restart does not waste an API request, and the saved prices become the history for the statistics.
- **Parallel API calls.** For a movie, the OMDb call and the TMDB review lookup run at the same time, and one shared HTTP client reuses connections.
- **Reminders fire once.** The browser asks `GET /todos/due-now` every 30 seconds. The server returns tasks whose time has arrived and marks them `reminded`, so there are no duplicate notifications even with several tabs open. The browser sends its own local time, so reminders are correct in any time zone.
- **Data isolation.** Every query filters by the logged-in user's id, so one user can never read or change another user's data.

## Getting started

### Requirements
- Python 3.9 or newer
- Node.js 18 or newer
- MySQL 8

### 1. Database
```sql
CREATE DATABASE lifehub CHARACTER SET utf8mb4;
```
Tables are created automatically when the backend starts.

### 2. API keys (all free)

| Variable | Where to get it |
|---|---|
| `OMDB_API_KEY` | omdbapi.com/apikey.aspx |
| `TMDB_API_KEY` | themoviedb.org, Settings, API (the v3 key) |
| `GOLDAPI_KEY` | goldapi.io |
| `CRICAPI_KEY` | cricketdata.org |

### 3. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env         # Mac/Linux: cp .env.example .env
```
Open `.env` and fill in your MySQL password, a long random `SECRET_KEY`, and the four API keys. Then start the server:
```bash
uvicorn app.main:app --reload
```
API documentation is at http://localhost:8000/docs. Restart the server after editing `.env`, because it is only read at startup.

### 4. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## Project structure

```
backend/app/
  main.py  database.py  models.py  schemas.py  security.py  deps.py  cache.py
  routers/   auth  todos  notes  gold  cricket  movies
frontend/src/
  App.jsx  api.js  styles.css
  pages/        Home  GoldPage  Login  Register
  components/   Layout  Todos  Notes  Gold  GoldStats  Cricket  Movies  Reminders  charts
```

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | Create an account, get a token |
| GET, POST | `/todos` | List and create tasks |
| PUT, DELETE | `/todos/{id}` | Update and delete a task |
| GET | `/todos/due-now?now=` | Tasks whose reminder time has arrived |
| GET, POST | `/notes` | List (with `q` and `topic` filters) and create notes |
| PUT, DELETE | `/notes/{id}` | Update and delete a note |
| GET | `/gold` | Current gold rate in INR |
| GET | `/gold/monthly`, `/gold/daily` | Saved-price statistics |
| GET | `/cricket/live` | Live scores and results |
| GET | `/movies/search?q=` | Search movies |
| GET | `/movies/{imdb_id}` | Rating, details and reviews |

All endpoints except register and login require the `Authorization: Bearer <token>` header.

## Known limitations

- Reminders work while the app is open in a browser tab. Notifications when the browser is closed would need a service worker and Web Push.
- The free gold API provides only the current price, so statistics are built from prices the app has saved and grow over time.
- The cache lives in server memory and is cleared on restart (gold is also kept in the database).
- Free cricket data is a few minutes behind the live game.
- Gold prices follow the international price. Local jeweller rates differ because of duty, GST and making charges.

## Future improvements

- Redis for caching
- Web Push notifications
- Alembic database migrations
- Automated tests and a CI pipeline
- Docker Compose setup
- Movie watchlist with personal ratings

## License

MIT