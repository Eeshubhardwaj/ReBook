# ReBook – MCA Web Development-II Project & Viva Guide

**Project Title:** ReBook – A Web-Based Platform for Buying, Selling, and Exchanging Used Academic Books  
**Tagline:** *"Read More. Spend Less. Share Knowledge."*  
**Course:** MCA – Web Development-II (End Semester Examination)

---

## 1. System Architecture

ReBook uses a decoupled **Client–Server (MERN Stack)** architecture:

```text
React Frontend (Vite + Bootstrap 5 + Axios)
        │  HTTP / JSON + JWT Bearer Token + Multipart FormData
        ▼
Express.js REST API Server (Node.js)
  ├── Middleware: CORS, Security Headers, JWT protect(), authorize('admin'), Multer upload, Error Handler
  └── Controllers: Auth, Books, Users, Requests, Dashboard, Admin
        │  Mongoose ODM (Schemas, Validation, References, Indexes)
        ▼
MongoDB Database (Users, Books, Requests)
```

- **Frontend (`client/`):** A Single Page Application (SPA) built with React 18, React Router v6, Bootstrap 5, and Axios. Shared authentication state is managed via React Context (`AuthContext`).
- **Backend (`server/`):** A stateless RESTful API powered by Express.js. Authentication uses signed JSON Web Tokens (`JWT`), and passwords are never stored in plain text (`bcryptjs` salted hashing).
- **Database (`MongoDB`):** Stores `Users`, `Books`, and `Requests` collections via Mongoose ODM. Supports both a persistent MongoDB connection (`MONGO_URI`) and an ephemeral in-memory fallback (`USE_MEMORY_DB=true`) for environments without a local `mongod` installation.

---

## 2. Database Schema & Relationships

### Entity Relationships
- **One User → Many Books** (`Book.ownerId` references `User._id`)
- **One Book → Many Requests** (`Request.bookId` references `Book._id`)
- **Two Users per Request:** `Request.requesterId` (student sending the request) and `Request.ownerId` (owner of the book) both reference `User._id`.

### Collection 1: `Users`
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `name` | String | Required, 2–100 chars |
| `email` | String | Required, unique index, lowercase |
| `studentId` | String | Required, unique index |
| `college` | String | Required, max 150 chars |
| `passwordHash` | String | Required, bcrypt hash, `select: false` |
| `role` | String | Enum: `['student', 'admin']`, default `'student'` |
| `isActive` | Boolean | Default `true` (Admin can disable/enable) |
| `createdAt`, `updatedAt` | Date | Managed by Mongoose `timestamps: true` |

### Collection 2: `Books`
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `title` | String | Required, indexed |
| `author` | String | Required |
| `subject` | String | Required |
| `category` | String | Enum (9 academic categories), indexed |
| `semester` | String | Default `'General'` |
| `condition` | String | Enum: `['New', 'Like New', 'Good', 'Fair']` |
| `description` | String | Optional, max 1500 chars |
| `price` | Number | Required, `min: 0` |
| `listingType` | String | Enum: `['Sell', 'Exchange', 'Both']` |
| `exchangePreference` | String | Required when `listingType` is `Exchange` or `Both` |
| `imageUrl` | String | Relative path (`/uploads/books/...` or `/uploads/demo/...`) |
| `ownerId` | ObjectId | Ref `'User'`, required, indexed |
| `status` | String | Enum: `['Available', 'Reserved', 'Completed', 'Removed']`, indexed |
| `isDemo` | Boolean | Identifies seeded demo listings |
| `createdAt`, `updatedAt` | Date | Managed by `timestamps: true` |

### Collection 3: `Requests`
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary key |
| `bookId` | ObjectId | Ref `'Book'`, required, indexed |
| `requesterId` | ObjectId | Ref `'User'`, required, indexed |
| `ownerId` | ObjectId | Ref `'User'`, required, indexed |
| `requestType` | String | Enum: `['Purchase', 'Exchange']` |
| `offeredBookTitle` | String | Required for `Exchange` |
| `offeredBookDescription` | String | Optional details of offered book |
| `contactInfo` | String | Requester email/phone for coordination |
| `message` | String | Message to book owner |
| `status` | String | Enum: `['Pending', 'Accepted', 'Rejected', 'Cancelled', 'Completed']`, indexed |
| `createdAt`, `updatedAt` | Date | Managed by `timestamps: true` |

---

## 3. REST API Endpoint Reference

Base URL: `http://localhost:5000/api`

### Authentication APIs
| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register new student account (always assigns `student` role) | `201`, `400`, `409` |
| `POST` | `/auth/login` | Public | Authenticate credentials & return JWT | `200`, `400`, `401`, `403` |
| `GET` | `/auth/me` | Protected | Return current authenticated user | `200`, `401` |

### Book APIs
| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/books` | Public | List available books with `search`, `category`, `listingType`, `availableFor`, `condition`, `semester`, `minPrice`, `maxPrice`, `sort`, `page`, `limit` | `200` |
| `GET` | `/books/:id` | Public | Fetch single book details & seller summary | `200`, `400`, `404` |
| `POST` | `/books` | Protected | Create book listing (`multipart/form-data` image upload supported) | `201`, `400`, `401` |
| `PUT` | `/books/:id` | Owner Only | Update book listing & optional cover image | `200`, `400`, `403`, `404` |
| `DELETE` | `/books/:id` | Owner Only | Delete listing and associated requests | `200`, `403`, `404` |

### User & Dashboard APIs
| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/users/profile` | Protected | Fetch logged-in user's profile | `200`, `401` |
| `PUT` | `/users/profile` | Protected | Update name, college, and studentId | `200`, `400`, `409` |
| `GET` | `/users/my-listings` | Protected | Fetch owner's books with pending/total request counts | `200`, `401` |
| `GET` | `/dashboard/stats` | Protected | Return 5 dashboard summary counts, recent books, requests, and activity feed | `200`, `401` |

### Request APIs (Purchase & Exchange)
| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/requests` | Protected | Create Purchase or Exchange request (blocks self-request & duplicates) | `201`, `400`, `404`, `409` |
| `GET` | `/requests/incoming` | Protected | Fetch requests received for current user's books | `200`, `401` |
| `GET` | `/requests/sent` | Protected | Fetch sent requests (owner email hidden until `Accepted`/`Completed`) | `200`, `401` |
| `PATCH` | `/requests/:id/status` | Participant | `Accepted`/`Rejected` (Owner), `Cancelled` (Requester), `Completed` (Participant) | `200`, `400`, `403`, `404` |
| `DELETE` | `/requests/:id` | Requester | Delete/cancel non-completed request & release `Reserved` book | `200`, `400`, `403`, `404` |

### Admin APIs
| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/admin/stats` | Admin | Platform counts (students, books, available books, sale & exchange requests) | `200`, `403` |
| `GET` | `/admin/users` | Admin | List all users with listing counts | `200`, `403` |
| `PATCH` | `/admin/users/:id/status` | Admin | Enable or disable a student account | `200`, `400`, `403`, `404` |
| `GET` | `/admin/books` | Admin | Filterable list of all books across statuses | `200`, `403` |
| `DELETE` | `/admin/books/:id` | Admin | Mark listing `Removed` and reject pending requests | `200`, `403`, `404` |
| `GET` | `/admin/requests` | Admin | Monitor all purchase & exchange requests | `200`, `403` |

---

## 4. Folder Structure Explanation

- `client/src/components/`: Modular UI building blocks (`Navbar`, `Footer`, `BookCard`, `SearchBar`, `FilterSidebar`, `BookForm`, `RequestCard`, `DashboardCard`, `ProtectedRoute`, `LoadingSpinner`, `ConfirmationModal`, `EmptyState`).
- `client/src/pages/`: Route-level pages matching each functional module (`HomePage`, `BrowseBooksPage`, `BookDetailsPage`, `SellBookPage`, `EditBookPage`, `MyListingsPage`, `ExchangePage`, `DashboardPage`, `RequestsPage`, `ProfilePage`, `LoginPage`, `RegisterPage`, `AdminDashboardPage`, `NotFoundPage`).
- `client/src/context/AuthContext.jsx`: Stores JWT & authenticated user profile, verifies session on mount, and listens for `401` unauthorized events.
- `client/src/services/api.js`: Preconfigured Axios instance attaching `Authorization: Bearer <token>` automatically.
- `server/config/db.js`: MongoDB connection supporting persistent `MONGO_URI` and optional `USE_MEMORY_DB=true`.
- `server/models/`, `server/controllers/`, `server/routes/`, `server/middleware/`: Clean MVC/Router separation.

---

## 5. Installation & Execution Instructions

1. **Install dependencies:**
   - Backend: `cd ReBook/server && npm install`
   - Frontend: `cd ReBook/client && npm install`
2. **Configure Database (`ReBook/server/.env`):**
   - **Persistent MongoDB (Recommended):** Ensure MongoDB is running at `mongodb://127.0.0.1:27017/rebook`, keep `USE_MEMORY_DB=false`, and run `npm run seed`.
   - **No local MongoDB installed (Demo fallback):** Set `USE_MEMORY_DB=true` in `server/.env`. The backend automatically starts an in-memory MongoDB and seeds the demo records on startup.
3. **Start Applications:**
   - Terminal 1 (Backend): `cd ReBook/server && npm run dev` (`http://localhost:5000`)
   - Terminal 2 (Frontend): `cd ReBook/client && npm run dev` (`http://localhost:5173`)

---

## 6. Features & Scope Limitations

### Implemented Features
- Student registration/login with JWT & bcrypt
- Dynamic book browsing with backend search, multi-criteria filtering, sorting, and pagination
- Book listing creation, editing, deletion, and validated cover image upload
- Dedicated Book Exchange workflow + Purchase Enquiry workflow
- Two-tab Request Management (Accept, Reject, Cancel, Confirm Completed)
- Personalized Student Dashboard & Profile Settings
- Role-protected Admin Dashboard for user moderation, listing removal, and platform analytics

### Intentional Academic Scope Limitations
- No online payment gateways (payments and physical book handovers occur directly between students on campus).
- No real-time WebSocket chat or delivery/courier tracking.
- Local disk image storage (`server/uploads/books`) instead of external cloud CDN storage.

---

## 7. External Viva Questions & Answers

1. **Why did you choose the MERN stack for ReBook?**  
   JavaScript is used uniformly across frontend (React), backend (Node/Express), and data serialization (JSON/BSON in MongoDB), making development, validation, and maintenance cohesive for a single-developer project.
2. **How does authentication work in ReBook?**  
   On login/registration, the server verifies credentials using `bcryptjs` and issues a signed JWT containing the user ID and role. The React frontend stores the token and sends it in the `Authorization: Bearer <token>` header via an Axios request interceptor.
3. **How do you ensure passwords are never exposed?**  
   Passwords are hashed with a random 10-round salt via `bcryptjs`. In the Mongoose `User` schema, `passwordHash` has `select: false` and is explicitly stripped in `toJSON`.
4. **How is Role-Based Access Control (RBAC) enforced?**  
   Public registration always hardcodes `role: 'student'`. On the backend, the `protect` middleware verifies the JWT and attaches `req.user` from the database, and `authorize('admin')` rejects non-admin users with HTTP `403 Forbidden`. On the frontend, `ProtectedRoute` with `requireAdmin` redirects non-admin users.
5. **How do you prevent a student from editing or deleting another student's book?**  
   Both `updateBook` and `deleteBook` verify `book.ownerId.equals(req.user._id)` using the authenticated token's user ID—never trusting a client-supplied user ID—returning `403 Forbidden` if they do not match.
6. **Why does accepting an exchange request mark the book `Reserved` instead of `Completed`?**  
   Accepting a request only means the two students agreed to meet. Because physical handover happens offline on campus, the book stays `Reserved` until a participant confirms `Completed`, and cancelling an accepted request reverts the book back to `Available`.
7. **How is search and filtering implemented without overloading the frontend?**  
   `GET /api/books` builds a dynamic Mongoose filter query on the backend using escaped case-insensitive regex for `search`, exact matches for `category`/`condition`/`semester`/`listingType`, `$gte`/`$lte` for price range, and `.skip().limit()` for pagination.
8. **How do you validate uploaded book cover images?**  
   Both the frontend (`BookForm.jsx`) and backend (`uploadMiddleware.js` via Multer) restrict uploads to JPG, PNG, and WEBP MIME types and extensions, and enforce a 2 MB file size limit.
9. **What React Hooks did you use and why?**  
   `useState` for form inputs and UI state, `useEffect` for API fetching and cleanup (like revoking blob preview URLs), `useContext` (`AuthContext`) for global auth state, `useRef` in `SearchBar` and `Navbar`, `useMemo` in `ExchangePage`, and `useCallback` in `BrowseBooksPage` and `AdminDashboardPage` for stable callbacks.
10. **How did you protect user privacy in requests?**  
    Public book details only expose the seller's name and college. In `GET /api/requests/sent`, the owner's email address is stripped on the server until the request reaches `Accepted` or `Completed`.

---

## 8. Step-by-Step Live Demonstration Script

1. **Landing Page (`/`):** Show the ReBook hero banner, featured categories, recently listed books loaded dynamically from MongoDB, and the 3-step workflow.
2. **Browse & Filter (`/books`):** Search for `"Clean"`, filter by Category (`Programming`) or Listing Type (`For Exchange`), sort by price, and demonstrate pagination.
3. **Register or Log In (`/register` or `/login`):** Log in as Student Demo (`aarav@rebook.edu` / `Student@123`). Show redirect to `/dashboard`.
4. **Student Dashboard (`/dashboard`):** Point out the 5 summary cards, recent listings, incoming/sent requests, and activity feed.
5. **List a Book (`/sell`):** Fill out the form, select `Both (Sell & Exchange)`, enter an exchange preference, upload a sample book cover image, and publish. Verify redirect to `/books/:id`.
6. **My Listings & Edit/Delete (`/my-listings`):** Edit the newly created book's price via `/edit-book/:id`, then demonstrate the confirmation modal before deleting a test listing.
7. **Purchase Enquiry & Book Exchange (`/books/:id` and `/exchange`):** Switch to a second student (`priya@rebook.edu` / `Student@123`), send a Purchase Enquiry on a book, and submit an Exchange Request on `/exchange`.
8. **Request Management (`/requests`):** Log back in as `aarav@rebook.edu`, open Incoming Requests, click **Accept** (note book status becomes `Reserved` and contact emails are shared), then click **Confirm Completed**.
9. **Admin Dashboard (`/admin`):** Log in as Admin (`admin@rebook.edu` / `Admin@123`). Show platform statistics, filter books, remove a listing, and demonstrate user account enable/disable controls.
