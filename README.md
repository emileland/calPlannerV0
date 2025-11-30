# SportPlanner V0

Deux apps Next.js séparées :
- `backend/` : API REST + Prisma (MariaDB) + auth cookie.
- `frontend/` : UI React/Tailwind qui consomme l’API.

## Prérequis
- Node.js 18+
- MariaDB/MySQL accessible (ex. `mysql://root:password@localhost:3306/sportplanner`)

## Backend
```bash
cd backend
cp .env.example .env        # renseigner DATABASE_URL, SESSION_COOKIE_NAME si besoin
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev                 # démarre sur http://localhost:3001
```
- Inscription initiale : `POST http://localhost:3001/api/auth/register` avec `email`, `password`, `firstName`, `lastName`.
- L’inscription crée automatiquement le workspace personnel + membership ADMIN et ouvre une session cookie.

## Frontend
```bash
cd frontend
cp .env.example .env        # NEXT_PUBLIC_API_BASE_URL doit pointer vers le backend (http://localhost:3001)
npm install
npm run dev                 # démarre sur http://localhost:3000
```
- Se connecter via l’UI `http://localhost:3000` (Connexion ou Inscription).

## Routes API principales (backend)
- Auth : `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- Workspaces : `/api/workspaces` (GET/POST), `/api/workspaces/:id` (GET/PATCH)
- Memberships : `/api/workspaces/:id/members` (GET/POST), `/api/workspaces/:id/members/:memberId` (PATCH/DELETE)
- Groups : `/api/workspaces/:id/groups` (GET/POST), `/api/groups/:groupId` (PATCH/DELETE), `/api/groups/:groupId/members` (GET/POST), `/api/groups/:groupId/members/:memberId` (DELETE)
- Trainings : `/api/workspaces/:id/trainings` (GET/POST), `/api/trainings/:trainingId` (GET/PATCH/DELETE), `/api/trainings/:trainingId/registrations` (GET/POST/DELETE)

## Notes
- Auth : cookie httpOnly (`SESSION_COOKIE_NAME`, TTL par `SESSION_TTL_DAYS`).
- Rôles : ADMIN gère tout, COACH gère entraînements et groupes, ATHLETE s’inscrit, GUEST lecture.
- Visibilité des entraînements : un user doit être membre du workspace et d’au moins un groupe ciblé (sauf ADMIN/COACH).
