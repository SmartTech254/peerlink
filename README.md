# PeerLink

Modern peer-learning platform (LinkedIn profiles + Tinder matching + WhatsApp chat) built with:

- React + TypeScript + Vite
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Supabase (Auth + DB + Realtime)

## Local setup

Create a `.env` file (copy from `.env.example`) and fill in your Supabase project values:

```bash
cp .env.example .env
```

Install + run:

```bash
npm install
npm run dev
```

## Current routes

- `/` Landing
- `/register` Register (Supabase Auth)
- `/login` Login (Supabase Auth)
- `/onboarding` First-time setup (stores in `user_metadata`)
- `/dashboard` Main hub (protected)
