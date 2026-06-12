# App — Build Guide

A Locket-style real-time photo & video sharing app.
React Native frontend + Node.js backend.

---

## Phase 1 (this code): Auth + Friend groups
## Phase 2 (next): Camera, media upload, live feed
## Phase 3 (next): Chat, emoji reactions, stickers

---

## Backend setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Cloudinary account (free tier works)

### Steps

```bash
cd backend
npm install

# Copy and fill in your environment variables
cp .env.example .env

# Run database migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# (Optional) Seed with test users
npm run db:seed

# Start dev server
npm run dev
```

Server runs on http://localhost:4000

### API endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | — | Register |
| POST | /api/auth/login | — | Login |
| POST | /api/auth/refresh | — | Refresh tokens |
| POST | /api/auth/logout | ✓ | Logout |
| GET  | /api/auth/me | ✓ | Current user |
| GET  | /api/friends | ✓ | List friends |
| GET  | /api/friends/search?q= | ✓ | Search users |
| GET  | /api/friends/requests/pending | ✓ | Pending requests |
| POST | /api/friends/requests | ✓ | Send request |
| PATCH | /api/friends/requests/:id | ✓ | Accept/reject |
| DELETE | /api/friends/:id | ✓ | Remove friend |
| GET  | /api/groups | ✓ | My groups |
| POST | /api/groups | ✓ | Create group |
| GET  | /api/groups/:id | ✓ | Group detail |
| POST | /api/groups/:id/members | ✓ | Add member |
| DELETE | /api/groups/:id/leave | ✓ | Leave group |

### Socket events

**Client → Server**
- `group:join` (groupId) — join a group room
- `chat:typing` ({ groupId }) — typing indicator
- `chat:stop_typing` ({ groupId }) — stop typing

**Server → Client**
- `friend:request` — new incoming request
- `friend:accepted` — your request was accepted
- `group:added` — you were added to a group
- `group:member_added` — new member joined your group
- `user:online` / `user:offline` — friend status

---

## Frontend setup

### Prerequisites
- React Native environment (Android Studio / Xcode)
- JDK 17 (Android)

```bash
cd frontend
npm install

# Android
npx react-native run-android

# iOS
cd ios && pod install && cd ..
npx react-native run-ios
```

### Update API URL
In `src/services/api.ts` and `src/services/socket.ts`,
replace `https://your-api.com` with your deployed backend URL.

---

## Deployment options

### Railway (recommended for getting started)
1. Push backend to GitHub
2. Create new project on railway.app
3. Add PostgreSQL plugin
4. Set all env variables from .env.example
5. Deploy

### Render
1. Create Web Service from GitHub
2. Build command: `npm install && npx prisma generate && npx prisma migrate deploy`
3. Start command: `npm start`
4. Add PostgreSQL database

---

## Coming in Phase 2
- Camera capture with react-native-vision-camera
- Photo/video upload to Cloudinary
- Live feed — posts delivered to group members via Socket.io
- Post reactions with emojis

## Coming in Phase 3
- Real-time group chat
- Sticker pack support
- Push notifications via Firebase FCM
