# Task Management Mobile Application

Full-stack mobile task management system built with **React Native (Expo)**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)** with role-based access control (`Admin`, `Manager`, `Member`), JWT access + rotating refresh tokens, Expo SecureStore, Projects/Tasks CRUD, threaded comments, activity audit logs, in-app notifications, and real-time dashboard analytics.

> **Workspace Folder Note:** The mobile frontend directory in this repository is named `fronend/` (preserved to avoid breaking existing workspace references) and the API server is in `backend/`.

---

## Architecture Overview

```text
task-manager-mobile/
├── backend/                  # Node.js + Express + MongoDB REST API
│   ├── config/db.js          # Mongoose database connection
│   ├── controllers/          # Auth, Users, Projects, Tasks, Comments, Activity, Notifications, Dashboard
│   ├── middleware/           # JWT auth, role authorization, rate limiter, error handler
│   ├── models/               # User, RefreshSession, PasswordResetToken, Invitation, Project, Task, Comment, ActivityLog, Notification
│   ├── routes/               # Express v5 routers
│   ├── scripts/seedAdmin.js  # Secure CLI admin provisioning script
│   ├── tests/api.test.js     # Automated end-to-end API & security integration tests
│   ├── app.js                # Express application setup
│   ├── server.js             # HTTP server entry point (0.0.0.0:5000)
│   └── .env.example          # Environment variable template
├── fronend/                  # React Native (Expo SDK 58) Android/iOS/Web app
│   ├── src/
│   │   ├── components/       # Badge, EmptyState, ErrorBanner, FormInput
│   │   ├── config/           # apiConfig.js (EXPO_PUBLIC_API_URL + LAN auto-detect)
│   │   ├── context/          # AuthContext, ProjectsContext, NotificationsContext
│   │   ├── navigation/       # AppNavigator, MainTabs
│   │   ├── screens/          # 20+ integrated screens (Auth, Dashboard, Projects, Tasks, Comments, Activity, Notifications, Admin)
│   │   ├── services/         # Modular REST API clients + Expo SecureStore token storage
│   │   ├── theme/            # Indigo/Purple color system & status/priority badges
│   │   └── utils/            # Role permission helpers & date formatters
│   ├── app.json              # Expo Android/iOS configuration
│   ├── eas.json              # Expo EAS Build profiles (APK & AAB)
│   └── .env.example          # Frontend environment template
├── README.md
└── TEST-RESULTS.md
```

---

## 1. Ubuntu Linux Installation & Prerequisites

1. **Install Node.js (v20+ / v24+ recommended via NVM):**
   ```bash
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
   source ~/.bashrc
   nvm install 24
   node -v && npm -v
   ```

2. **Install and start MongoDB Community Server:**
   ```bash
   # Verify MongoDB service
   sudo systemctl start mongod
   sudo systemctl enable mongod
   sudo systemctl status mongod
   ```
   MongoDB listens by default on `mongodb://127.0.0.1:27017`.

3. **Install dependencies:**
   ```bash
   cd backend && npm install
   cd ../fronend && npm install
   ```

---

## 2. Environment Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```bash
cp backend/.env.example backend/.env
```
Generate a strong random `JWT_ACCESS_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Set your `ADMIN_INVITE_CODE` and `MANAGER_INVITE_CODE` values in `backend/.env`.

### Provisioning an Initial Admin Account
Run the idempotent provisioning script (customize via env vars if desired):
```bash
cd backend
SEED_ADMIN_EMAIL="admin@yourdomain.com" \
SEED_ADMIN_PASSWORD="YourStrongPassword123!" \
npm run seed:admin
```
Once signed in as Admin, open **Profile → User & Invitation Management** inside the mobile app (or `POST /api/users/invitations`) to issue single-use invitation codes for Managers or additional Admins.

### Frontend (`fronend/.env`)
Find your Ubuntu machine's LAN IP address:
```bash
hostname -I
```
Copy `fronend/.env.example` to `fronend/.env` and set your LAN IP:
```bash
cp fronend/.env.example fronend/.env
# Edit fronend/.env:
# EXPO_PUBLIC_API_URL=http://<YOUR_UBUNTU_LAN_IP>:5000/api
```

---

## 3. Startup Commands

### Start Backend Server
```bash
cd backend
npm run dev       # Development with nodemon auto-reload
# or
npm start         # Production mode
```
Verify backend health from your machine or phone browser:
```bash
curl http://<YOUR_UBUNTU_LAN_IP>:5000/api/health
```

### Start React Native Expo App
```bash
cd fronend
npm run start:clear
```
Scan the QR code with **Expo Go** on your Android device (make sure phone and Ubuntu machine are on the **same Wi-Fi network**).

### Local Networking & Firewall Notes (Android)
- **Never use `localhost` or `127.0.0.1`** in `EXPO_PUBLIC_API_URL` when testing on a physical Android phone; always use the Ubuntu machine's LAN IP (e.g., `http://192.168.1.39:5000/api`).
- Ensure the Ubuntu firewall allows port `5000` on your local network:
  ```bash
  sudo ufw allow 5000/tcp
  ```
- Local HTTP development is enabled via `"usesCleartextTraffic": true` in `fronend/app.json`.
- **Production:** Always deploy the backend behind TLS/HTTPS (e.g., Nginx/Caddy + Let's Encrypt) and set `EXPO_PUBLIC_API_URL=https://api.your-domain.com/api` in `fronend/eas.json`.

---

## 4. REST API Documentation

Base URL: `http://<HOST>:5000/api`
All protected endpoints require `Authorization: Bearer <accessToken>`.

### Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & MongoDB connection health |

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Public | Member signup; Admin/Manager requires valid invite code |
| `POST` | `/api/auth/login` | Public | Email/password login returning access + refresh tokens |
| `POST` | `/api/auth/refresh` | Public | Rotate refresh token and issue new access token |
| `POST` | `/api/auth/logout` | Public | Revoke refresh token session |
| `GET` | `/api/auth/me` | Auth | Current authenticated user profile |
| `POST` | `/api/auth/forgot-password` | Public | Generate hashed 15-minute password reset token |
| `POST` | `/api/auth/reset-password` | Public | Reset password and revoke all active sessions |

### Users & Invitations
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users?search=&role=` | Admin, Manager | Search registered users for project membership |
| `PATCH` | `/api/users/:id/role` | Admin | Update user role (prevents removing last admin) |
| `GET` | `/api/users/invitations` | Admin | List issued invitations |
| `POST` | `/api/users/invitations` | Admin | Issue single-use Admin/Manager invitation code |

### Projects & Members
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/projects?search=` | Auth | List authorized projects with task summaries |
| `POST` | `/api/projects` | Admin, Manager | Create new project |
| `GET` | `/api/projects/:id` | Member/Admin | Get project details and task summary |
| `PATCH` | `/api/projects/:id` | Admin, Project Manager | Update project name/description |
| `DELETE` | `/api/projects/:id` | Admin, Owner | Delete project and cascade related records |
| `GET` | `/api/projects/:id/members` | Member/Admin | List project owner and members |
| `POST` | `/api/projects/:id/members` | Admin, Project Manager | Add member by `userId` or `email` |
| `DELETE` | `/api/projects/:id/members/:userId` | Admin, Project Manager | Remove member (cannot remove owner) |

### Tasks
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/projects/:id/tasks` | Member/Admin | Paginated project tasks (`page`, `limit`, `status`, `priority`, `assignee`, `search`, `sort`) |
| `POST` | `/api/projects/:id/tasks` | Admin, Project Manager | Create task (validates assignee is project member) |
| `GET` | `/api/tasks/assigned-to-me` | Auth | Paginated tasks assigned to current user |
| `GET` | `/api/tasks/:id` | Member/Admin | Task details + comment count |
| `PATCH` | `/api/tasks/:id` | Role-scoped | Admin/Manager edits all fields; Member can only update `status` on their own assigned task |
| `DELETE` | `/api/tasks/:id` | Admin, Project Manager | Delete task and its comments |

### Comments, Activity, Notifications & Dashboard
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/tasks/:taskId/comments` | Member/Admin | Get task comments with 1-level threaded replies |
| `POST` | `/api/tasks/:taskId/comments` | Member/Admin | Add comment or 1-level reply |
| `PATCH` | `/api/comments/:id` | Author | Edit own comment |
| `DELETE` | `/api/comments/:id` | Author, Admin | Delete own comment (cascades replies) |
| `GET` | `/api/projects/:id/activity?page=&limit=` | Member/Admin | Paginated project activity history |
| `GET` | `/api/activity?page=&limit=` | Auth | Paginated activity across authorized projects |
| `GET` | `/api/notifications?page=&limit=&unreadOnly=` | Recipient | Recipient's notifications + unread count |
| `GET` | `/api/notifications/unread-count` | Recipient | Unread notification count |
| `PATCH` | `/api/notifications/:id/read` | Recipient | Mark single notification as read |
| `PATCH` | `/api/notifications/read-all` | Recipient | Mark all recipient notifications as read |
| `GET` | `/api/dashboard` | Auth | Real authorized statistics, project progress, and recent activity |

---

## 5. Running Automated Tests

```bash
cd backend
npm test
```

Test Android bundle compilation (Metro + Hermes):
```bash
cd fronend
npm run export:android
```

---

## 6. Android EAS Build (APK & AAB)

`fronend/eas.json` is pre-configured with `development`, `preview` (APK), and `production` (AAB) profiles.

1. Install EAS CLI and log in with your Expo account:
   ```bash
   npm install -g eas-cli
   eas login
   cd fronend
   eas init
   ```
2. Update `EXPO_PUBLIC_API_URL` in `fronend/eas.json` to your production HTTPS API URL.
3. Build an installable Android APK (internal testing):
   ```bash
   cd fronend
   npm run build:android:apk
   # equivalent: eas build --platform android --profile preview
   ```
4. Build a Google Play Android App Bundle (AAB):
   ```bash
   cd fronend
   npm run build:android:aab
   # equivalent: eas build --platform android --profile production
   ```

> **Push Notifications Note:** In-app MongoDB-backed notifications (with live unread badge count, read/unread state, and tap-to-open navigation) are fully implemented and tested. Native Android FCM push notifications are **not** claimed or configured, as they require Firebase Cloud Messaging credentials (`google-services.json`) and a custom dev/EAS build.
