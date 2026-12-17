# ReBook – Used Academic Book Marketplace

> **"Read More. Spend Less. Share Knowledge."**

ReBook is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application built for college students to buy, sell, and exchange second-hand academic textbooks affordably and sustainably.

---

## Technology Stack

- **Frontend:** React.js (Vite), JavaScript ES6+, HTML5, CSS3, Bootstrap 5, Bootstrap Icons, React Router DOM, React Hooks, Axios
- **Backend:** Node.js, Express.js, Multer (cover image uploads), bcryptjs, JSON Web Tokens (JWT)
- **Database:** MongoDB with Mongoose ODM

---

## Project Folder Structure

```text
ReBook/
├── client/                     # React + Bootstrap 5 Frontend
│   ├── src/
│   │   ├── components/         # Navbar, Footer, BookCard, SearchBar, FilterSidebar, BookForm, etc.
│   │   ├── context/            # AuthContext (JWT session & user state)
│   │   ├── hooks/              # Custom React hooks (usePageTitle)
│   │   ├── pages/              # Home, BrowseBooks, BookDetails, Sell, Edit, Exchange, Dashboard, Requests, Profile, Admin
│   │   ├── routes/             # AppRoutes with ProtectedRoute guards
│   │   ├── services/           # Reusable Axios instance & error helpers
│   │   ├── styles/             # ReBook Forest Green & Sage theme CSS
│   │   ├── utils/              # Categories, formatters, image resolvers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/                     # Node.js + Express REST API
│   ├── config/                 # MongoDB connection (local URI + optional memory fallback)
│   ├── controllers/            # Business logic for auth, books, users, requests, dashboard, admin
│   ├── middleware/             # JWT auth, role authorization, Multer upload, error handling
│   ├── models/                 # Mongoose schemas (User, Book, Request)
│   ├── routes/                 # Modular Express routers
│   ├── uploads/                # Uploaded book covers & generated demo SVG covers
│   ├── utils/                  # Demo cover generator & seed helper
│   ├── seed.js                 # Database seeder script
│   ├── server.js               # Express entry point
│   ├── .env.example
│   └── package.json
├── docs/
│   └── ReBook_Postman_Collection.json
├── .gitignore
└── README.md
```

---

## Setup & Running Instructions (VS Code)

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** Community Server running locally (`mongodb://127.0.0.1:27017/rebook`) **OR** MongoDB Atlas URI
  - *No local MongoDB installed?* See the **In-Memory Demo Mode** option below.

### 1. Backend Setup (`server/`)

```bash
cd ReBook/server
npm install
```

Copy `.env.example` to `.env` (or use the included `.env`) and verify settings:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/rebook
USE_MEMORY_DB=false
JWT_SECRET=rebook_mca_project_super_secret_key_2026
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Seed the database with 12 sample academic books, demo accounts, and sample requests:

```bash
npm run seed
```

Start the backend server:

```bash
npm run dev
```

The API will run at `http://localhost:5000`.

#### Safe Local Development Alternative (If MongoDB is Not Installed)

If you do not have MongoDB installed on your machine during testing/viva, set `USE_MEMORY_DB=true` in `server/.env`. When enabled, the server automatically starts an ephemeral in-memory MongoDB instance via `mongodb-memory-server` and seeds it with the demo data on startup. (Note: data resets when the server stops.)

### 2. Frontend Setup (`client/`)

Open a second terminal:

```bash
cd ReBook/client
npm install
```

Copy `.env.example` to `.env` if needed:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SERVER_URL=http://localhost:5000
```

Start the React development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Sample Demo Credentials (After Seeding)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `aarav@rebook.edu` | `Student@123` |
| **Student** | `priya@rebook.edu` | `Student@123` |
| **Student** | `rohan@rebook.edu` | `Student@123` |
| **Administrator** | `admin@rebook.edu` | `Admin@123` |

---

## Major Modules Overview

1. **Home Page (`/`):** Brand hero section, featured academic categories, recently listed books fetched from MongoDB, and a 3-step workflow guide.
2. **Authentication (`/register`, `/login`):** Student registration with duplicate email/Student ID checks, bcrypt password hashing, JWT authentication, and protected routing.
3. **Browse & Search Books (`/books`):** Backend-powered search by title/author/subject/category, filters for category, listing type, condition, semester, and price range, sorting, and pagination.
4. **Book Details (`/books/:id`):** Full textbook view with seller info, Purchase Enquiry modal, Exchange Request modal, or Edit/Delete controls for the listing owner.
5. **Sell / Edit Book (`/sell`, `/edit-book/:id`, `/my-listings`):** Validated listing form supporting Sale, Exchange, or Both, plus JPG/PNG/WEBP cover image upload (max 2 MB) via Multer.
6. **Book Exchange System (`/exchange`):** Dedicated exchange hub displaying exchangeable textbooks, offered-book submission form, and lifecycle status tracking (`Pending`, `Accepted`, `Rejected`, `Cancelled`, `Completed`).
7. **Student Dashboard & Request Management (`/dashboard`, `/requests`, `/profile`):** Summary stat cards, incoming/sent request tabs with Accept/Reject/Cancel/Confirm Completed actions, recent activity feed, and profile editing.
8. **Admin Dashboard (`/admin`):** Role-protected management panel for platform statistics, enabling/disabling student accounts, moderating book listings, and monitoring all purchase/exchange requests.

---

## REST API & Postman Testing

Import [`docs/ReBook_Postman_Collection.json`](docs/ReBook_Postman_Collection.json) into Postman.

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Books:** `GET /api/books`, `GET /api/books/:id`, `POST /api/books`, `PUT /api/books/:id`, `DELETE /api/books/:id`
- **Users:** `GET /api/users/profile`, `PUT /api/users/profile`, `GET /api/users/my-listings`
- **Requests:** `POST /api/requests`, `GET /api/requests/incoming`, `GET /api/requests/sent`, `PATCH /api/requests/:id/status`, `DELETE /api/requests/:id`
- **Dashboard:** `GET /api/dashboard/stats`
- **Admin:** `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/books`, `DELETE /api/admin/books/:id`, `GET /api/admin/requests`
