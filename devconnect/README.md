# DevConnect – AI-Powered Developer Collaboration Platform

DevConnect is a production-ready, full-stack MERN (MongoDB, Express.js, React 19, Node.js) platform designed for developers to network, showcase skills, manage projects using Kanban boards, chat in real-time, and leverage AI features powered by Google Gemini.

---

## 🚀 Key Features

### 🔐 Advanced Authentication
- **Secure Register & Login** with password hashing via `bcryptjs`.
- **JWT Session Security**: Short-lived Access Tokens in headers + long-lived Refresh Tokens in HTTP-only cookies.
- **Verification flows**: Activations and password resets via SMTP email templates using `nodemailer`.
- **Google OAuth Support**: Streamlined social sign-in endpoints.

### 👤 Professional Profiles
- **Interactive Bio & Skills Stack**: Standardized developer tags.
- **Experience & Education logs**: Professional milestones tracking.
- **Upload Assets**: Profile avatar pictures and resumes hosted on Cloudinary.

### 📁 Workspace & Kanban Boards
- **Project Workspaces**: Filter public projects by tag, name, or required skills.
- **Join/Invite Pipelines**: Send requests to join teams or invite external developers to workspaces.
- **Interactive Kanban Boards**: Features HTML5 drag-and-drop triggers sorting tasks across status columns (Todo, In Progress, Review, Done).
- **Task parameters**: Set assignees, due dates, label tags, and attachment documents.

### 💬 Real-time Communication
- **WebSockets via Socket.io**: Direct messaging threads and group team channels.
- **Premium Indicators**: Online presence status trackers, user typing notifications, and read receipts.

### 🤖 Gemini AI integration
- **Project Descriptions**: Automatically drafts descriptions based on tech stacks and concepts.
- **README Generator**: Builds markdown files detailing folder directories.
- **Code Explainer**: Evaluates time/space complexities and suggests refactoring tweaks.
- **Task Summary**: Synthesizes card details and discussion comments into list items.

---

## 📂 Project Architecture

```text
devconnect/
├── client/                 # React 19 Frontend (Vite)
│   ├── src/
│   │   ├── components/     # Common UI, Chat & Kanban Cards
│   │   ├── pages/          # Dashboard, Login, Profiles
│   │   ├── redux/          # Store slices (Auth, Tasks, Chat)
│   │   └── context/        # Socket connection wraps
│   └── Dockerfile
├── server/                 # Node/Express Backend (MVC)
│   ├── src/
│   │   ├── config/         # DB & Cloudinary credentials
│   │   ├── controllers/    # Route controllers
│   │   ├── models/         # Mongoose Schemas (User, Project, Task)
│   │   ├── services/       # Email & Gemini AI SDK helpers
│   │   └── sockets/        # Socket message handlers
│   └── Dockerfile
└── docker-compose.yml      # Orchestration config
```

---

## 🛠️ Quick Installation

### System Requirements
- Node.js v20+
- MongoDB Community Server (or Atlas link)

### Setup steps

1. **Clone the repository** and navigate to the project directory:
   ```bash
   cd devconnect
   ```

2. **Backend Server Setup**:
   ```bash
   cd server
   npm install
   # Create a .env file and fill in required fields (see server/.env.example)
   # Seed the skills database:
   npm run seed
   # Start backend development server:
   npm run dev
   ```

3. **Frontend Client Setup**:
   ```bash
   cd ../client
   npm install
   # Start Vite dev server:
   npm run dev
   ```

4. **Docker Orchestration**:
   Alternatively, launch all services containerized:
   ```bash
   docker-compose up --build
   ```

---

## ⚡ Environment Variables

### Server (`server/.env`)
```ini
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/devconnect
JWT_ACCESS_SECRET=your_access_secret_key
JWT_REFRESH_SECRET=your_refresh_secret_key
EMAIL_HOST=smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_USER=your_smtp_user
EMAIL_PASS=your_smtp_pass
EMAIL_FROM=noreply@devconnect.com
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
GEMINI_API_KEY=your_google_gemini_api_key
CLIENT_URL=http://localhost:5173
```

### Client (`client/.env`)
```ini
VITE_API_URL=http://localhost:5000/api/v1
VITE_SOCKET_URL=http://localhost:5000
```
