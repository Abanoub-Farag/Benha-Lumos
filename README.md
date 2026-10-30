# Benha-Lumos

> **Lumos** is a community-driven platform designed to connect people in need with donors, volunteers, and charitable campaigns. The platform facilitates help requests, monetary and physical donations, volunteer opportunities, and administrative oversight.

---

## 📌 Tech Stack

- **Frontend**: HTML5, CSS3, Bootstrap 5, JavaScript (Node.js runtime, ready for React migration)
- **Backend**: Node.js (**ES Modules** / `"type": "module"`), Express.js framework
- **Database**: PostgreSQL
- **DevOps / Containerization**: Docker & Docker Compose

---

## 📁 Project Structure

```
Benha-Lumos/
├── docker-compose.yml              # Multi-container orchestration (Backend, Frontend, PostgreSQL)
├── package.json                    # Root npm workspaces orchestrator
├── README.md                       # Project documentation
├── Design/                         # UI/UX design mockups & guidelines
│
├── frontend/                       # Client application
│   ├── Dockerfile                  # Node.js container (node:20-alpine)
│   ├── package.json                # Frontend dependencies & scripts
│   ├── index.html                  # Landing page entry point
│   ├── html/                       # Frontend page modules
│   │   ├── public pages/           # Home, Login, Signup, Reset Password
│   │   ├── dashboard/              # User and Admin Dashboards
│   │   ├── donations/              # Campaigns, Money & Clothes Donations
│   │   ├── requests/               # Help Requests & Management
│   │   ├── volunter/               # Volunteer Opportunities & Applications
│   │   ├── profile/                # User Profile & Preferences
│   │   └── notifications/          # Notifications & Alerts
│   ├── css/                        # Stylesheets for each module
│   └── images/                     # Static media & assets
│
└── backend/                        # Express.js REST API
    ├── Dockerfile                  # Node.js container (node:20-alpine)
    ├── package.json                # Backend dependencies ("type": "module")
    ├── server.js                   # Application entry point & server listener
    ├── .env.example                # Sample environment variables
    └── src/
        ├── app.js                  # Express app configuration & middlewares
        ├── config/
        │   ├── database.js         # PostgreSQL connection pool (pg)
        │   └── env.js              # Environment variable loader
        ├── db/
        │   └── init.sql            # PostgreSQL schema initialization script
        ├── middlewares/
        │   ├── auth.middleware.js  # Authentication & RBAC stubs
        │   └── error.middleware.js # Global error handling middleware
        ├── routes/
        │   └── index.js            # Central router mounting all module routes
        └── modules/                # Feature-based modular structure
            ├── auth/               # Authentication (register, login, reset-password)
            ├── dashboard/          # User and Admin dashboard statistics
            ├── donations/          # Monetary & physical donation operations
            ├── notifications/      # User notification feeds & status
            ├── profile/            # User profile management & preferences
            ├── requests/           # Help requests creation, browsing & management
            ├── users/              # User administration & role management
            └── volunteers/         # Volunteer opportunities & applications
```

---

## 🚀 How to Run the Project

### Option 1: Using Docker Compose (Recommended)

Docker Compose starts the **PostgreSQL database**, **Backend API**, and **Frontend** simultaneously with a single command.

#### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) installed
- [Docker Compose](https://docs.docker.com/compose/install/) installed

#### Steps

1. **Clone the repository**:
   ```bash
   git clone git@github.com:Abanoub-Farag/Benha-Lumos.git
   cd Benha-Lumos
   ```

2. **Start all services**:
   ```bash
   docker compose up --build
   ```

3. **Access the application**:
   - **Frontend**: [http://localhost:3000](http://localhost:3000)
   - **Backend API**: [http://localhost:5000/api](http://localhost:5000/api)
   - **Health Check**: [http://localhost:5000/health](http://localhost:5000/health)
   - **PostgreSQL**: Port `5432` (`lumos_db` / `postgres` / `postgres`)

4. **Stop the services**:
   ```bash
   docker compose down
   ```
   *(To remove database volumes as well, add `-v`: `docker compose down -v`)*

---

### Option 2: Running Locally (Without Docker)

#### Prerequisites
- [Node.js](https://nodejs.org/) (v18.x or v20.x+)
- [PostgreSQL](https://www.postgresql.org/) running locally

#### 1. Setup Database
Create a PostgreSQL database named `lumos_db` and run the initialization script:
```bash
psql -U postgres -c "CREATE DATABASE lumos_db;"
psql -U postgres -d lumos_db -f backend/src/db/init.sql
```

#### 2. Setup & Start Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
The backend server will run on [http://localhost:5000](http://localhost:5000).

#### 3. Setup & Start Frontend
In a new terminal window:
```bash
cd frontend
npm install
npm start
```
The frontend will be served on [http://localhost:3000](http://localhost:3000).

---

## ⚙️ Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure as needed:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Port for the Express backend server |
| `NODE_ENV` | `development` | Runtime environment (`development` / `production`) |
| `DB_HOST` | `postgres` (Docker) / `localhost` (Local) | PostgreSQL host address |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_NAME` | `lumos_db` | Database name |
| `DB_USER` | `postgres` | Database user |
| `DB_PASSWORD` | `postgres` | Database password |
| `DATABASE_URL`| `postgresql://postgres:postgres@localhost:5432/lumos_db` | Full PostgreSQL connection string |

---

## 📡 API Endpoints Base Routing

All API endpoints are mounted under `/api`:

| Base Path | Module | Description |
| :--- | :--- | :--- |
| `/api/auth` | **Auth** | User registration, login, and password recovery |
| `/api/users` | **Users** | User management, roles, and status |
| `/api/profile` | **Profile** | User profile details and preferences |
| `/api/requests` | **Requests** | Help requests creation, browsing, and status |
| `/api/donations` | **Donations** | Monetary and in-kind donation operations |
| `/api/volunteers`| **Volunteers** | Volunteer opportunities and applications |
| `/api/notifications` | **Notifications** | User notification feeds and read status |
| `/api/dashboard` | **Dashboard** | Analytics and statistics for users and admins |

---

## 👥 Contributing & Git Workflow

1. Create a feature branch from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   ```
2. Commit changes using conventional commit messages:
   ```bash
   git commit -m "feat(module): description of changes"
   ```
3. Push to origin and open a Pull Request:
   ```bash
   git push origin feature/your-feature-name
   ```
