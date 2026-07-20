# Imprest Expense Management System - Detailed Project Report

This report provides a comprehensive guide to the **Imprest Expense Management System**, detailing the technology stack, system architecture, core workflows, and instruction manuals for different roles.

---

## 💻 1. Technology Stack & Design Rationale

The system is built on a modern, decoupled **Single Page Application (SPA)** frontend and a lightweight, high-performance **CommonJS REST API** backend.

### Frontend (Client-side)
* **React 19**: Leverages component-based architecture for declarative UI rendering. React's virtual DOM minimizes visual jitter and enables clean state updates.
* **Vite**: Used as the frontend bundler. It provides near-instantaneous Hot Module Replacement (HMR) during development and generates highly optimized, minified production assets.
* **Material-UI (MUI v7)**: Provides a premium, cohesive, and highly responsive component library. Styled with custom palettes, shadows, and glassmorphism elements to offer an elite enterprise aesthetic.
* **Axios**: Standardized HTTP client configured with request interceptors to automatically attach JSON Web Tokens (JWT) for authentication.
* **Socket.io-Client**: Enables persistent WebSockets connection for real-time dashboard notifications, badge counts, and database sync alerts.

### Backend (Server-side)
* **Node.js**: Event-driven, non-blocking I/O model suited for high-concurrency API demands.
* **Express.js**: Lightweight framework providing routing, request parsing, and custom error/validation middleware layers.
* **PostgreSQL (pg)**: Robust relational database. Used parameterized SQL queries to prevent SQL injections and transactions to ensure database ACID integrity.
* **Socket.io**: Coordinates bi-directional WebSockets events for immediate client-side refreshes.
* **JWT (jsonwebtoken) & BcryptJS**: Standard secure hashing for passwords and stateless token-based authorization.

### Why this stack?
* **High Performance**: PostgreSQL easily handles thousands of complex queries, while Node's async nature processes concurrent requests without blocking.
* **Developer Velocity & Maintenance**: The strictly separated MVC pattern (**Controller ➔ Service ➔ Model**) on the backend makes testing, debugging, and extending specific business rules clean and predictable.
* **Premium User Experience**: Real-time WebSockets notifications combined with premium MUI widgets give managers and finance executives a fluid, desktop-app-like experience.

---

## ⚙️ 2. Core Business Workflows

The platform models an **Enterprise Imprest Claims & Approval Flow**, where users request claim reimbursements and managers/finance officers review and release balances.

```mermaid
graph TD
    A[User: Create & Submit Claims] -->|Select Manager/Approver| B[Manager: Receives in Inbox]
    B -->|Option 1: Reject / Request Correction| A
    B -->|Option 2: Approve & Select Finance Level| C[Finance Inbox: Pending Review]
    C -->|Finance L1 / L2 / L3 Review| D{All Approved?}
    D -->|Yes| E[Fully Approved & Cash Disbursed]
    D -->|No: Reject / Correction| A
```

### Phase 1: User Submission
1. **User drafts claims**: Employees log in and create individual imprest expense entries (Amount, Bill Date, Particulars, Category) and upload files.
2. **Bulk submission**: When ready, the user selects their expenses, chooses their department's manager in the dropdown, and submits. This locks the records into a single **Batch Reference ID**.

### Phase 2: Manager Approval & Multi-Level Routing
1. **Inbox Alert**: The manager receives an instant real-time notification.
2. **Review & Action**: The manager examines the items and bill attachments:
   * **Rejection**: If incorrect, the manager rejects it with comments, reverting the status to "Correction Needed" so the user can fix and resubmit.
   * **Approval**: The manager selects a target user or **specific Finance level** (Finance L1, L2, L3) from the dropdown and clicks **Approve**. The claims are securely routed to the designated finance queue.

### Phase 3: Finance Verification & Balance Release
1. **Queue Auditing**: Finance L1, L2, and L3 process claims at their respective levels:
   * Approving pushes it to the next tier or updates it to `Fully Approved` (workflow status `4`).
   * Rejecting sends it back with detailed correction requests.
2. **Set Monthly Balance Breakdown**: Finance users can also set monthly cash-in-hand and cash-in-bank breakdown values matching their department limits.

---

## 📖 3. How to Run & Use the System

### Running the Project Locally
1. **Start the Database**: Ensure PostgreSQL is running, database `imprestdb` is initialized, and `.env` credentials in `backend/.env` are correct.
2. **Start the Backend**:
   ```bash
   cd backend
   npm install
   node server.js
   ```
3. **Start the Frontend**:
   ```bash
   # From root folder
   npm install
   npm run dev
   ```
4. Access the web dashboard at `http://localhost:5173`.

### Roles & Responsibilities

#### 1. Standard Employee / Requester
* Go to **Submit Expenses** to draft new claims.
* Upload bills, specify details, select a Manager, and submit.
* Check the **Visual Workflow History** timeline on any submitted expense to see who currently holds the file.

#### 2. Department Manager
* Open **Items Forwarded to You** (Inbox).
* Review incoming batch items.
* Choose a recipient (e.g. **Finance L1**) from the dropdown, then click **Approve** to route the claim.

#### 3. Finance User (L1, L2, L3)
* Review department queues.
* Use **Approve All** or approve/reject individual items.
* View monthly balance summary and save balance distributions.
