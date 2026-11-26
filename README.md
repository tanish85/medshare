# MedShare

AI-powered medicine donation and assistance platform connecting individuals, hospitals, pharmacies, and NGOs to reduce medicine wastage and expand access through verified organizations.

> **Educational Prototype & Safety Boundary**
> MedShare is an educational prototype using fictional/demo medicine data only. This project does **not** support real-world medicine sales, commercial payments, or unverified peer-to-peer medicine redistribution.

---

## Current Milestone: Frontend Foundation

This repository is initialized with the core frontend architecture and development environment:

- **Included in this milestone:**
  - React + Vite (JavaScript) application shell
  - Tailwind CSS healthcare design tokens (white surfaces with navy blue and teal accents)
  - Clean, scalable directory structure for future domain modules
  - ESLint configuration and environment template (`.env.example`)
  - Minimal landing shell communicating project vision and safety commitments
- **Intentionally deferred to upcoming milestones:**
  - Supabase authentication and database persistence
  - AI-assisted verification and matching workflows
  - Interactive donation, request, and organization dashboards

---

## Tech Stack

- **Framework:** React (JavaScript)
- **Build Tool:** Vite
- **Styling:** Tailwind CSS (`@tailwindcss/vite`)
- **Code Quality:** ESLint (`@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

---

## Project Structure

```text
medshare/
├── public/
│   └── favicon.svg              # Navy and teal MedShare emblem
├── src/
│   ├── components/
│   │   ├── common/              # Shared brand & safety notice components
│   │   └── navigation/          # Top navigation bar and footer
│   ├── constants/               # Platform metadata, roles, and milestone definitions
│   ├── features/                # Reserved for domain modules (donations, assistance, verification)
│   ├── hooks/                   # Reserved for custom React hooks
│   ├── layouts/                 # Page layout shells (MainLayout)
│   ├── pages/                   # Route/view components (HomePage)
│   ├── services/                # Reserved for future Supabase & AI service clients
│   ├── styles/                  # Tailwind CSS entry and @theme design tokens
│   ├── utils/                   # Reserved for shared helpers & validators
│   ├── App.jsx                  # Root application component
│   └── main.jsx                 # React DOM entry point
├── .env.example                 # Safe environment variable template
├── .gitignore                   # Git exclusions for dependencies, builds, and local secrets
├── eslint.config.js             # ESLint flat configuration
├── index.html                   # Application HTML entry point
├── package.json                 # Project manifest and scripts
└── vite.config.js               # Vite & Tailwind CSS plugin configuration
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended; verified with Node v26)
- **npm**

### Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. (Optional) Create a local environment file from the template:

   ```bash
   cp .env.example .env.local
   ```

3. Start the local development server:

   ```bash
   npm run dev
   ```

   Open the local URL printed by Vite (default: `http://localhost:5173`).

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server with hot module replacement |
| `npm run build` | Build the optimized production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across all JavaScript and JSX source files |

---

## Security & Secret Hygiene

- Never commit `.env` or `.env.local` files containing credentials.
- Only public client configuration should use the `VITE_` prefix; server-side keys must never be exposed in the frontend bundle.
