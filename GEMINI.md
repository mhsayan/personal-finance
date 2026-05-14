# Project Overview

This is a comprehensive **Personal Finance Tracker** built as a modern full-stack web application. It acts as a command center for managing accounts, tracking transactions, setting budgets, establishing savings goals, and visualizing financial health over time. 

The application emphasizes a high-quality, polished user interface with smooth transitions, dark mode support, and interactive charts.

## Technology Stack

*   **Framework**: Next.js 16 (App Router)
*   **Language**: TypeScript
*   **Database & ORM**: SQLite via Prisma (`prisma/schema.prisma`)
*   **State Management**: Zustand (`src/components/finance/store.ts`)
*   **Styling**: Tailwind CSS v4 with custom utility classes and animations
*   **UI Components**: Radix UI primitives via Shadcn UI (`src/components/ui/`)
*   **Data Visualization**: Shadcn Charts (built on top of Recharts)
*   **Icons**: Lucide React

## Project Architecture

*   **`src/app/`**: Contains the Next.js App Router definitions.
    *   `page.tsx`: The main single-page application layout, handling view switching and the navigation sidebar/bottom bar.
    *   `api/`: Contains all backend API route handlers (e.g., `/api/dashboard`, `/api/transactions`, `/api/export`).
*   **`src/components/finance/`**: The core domain logic and UI views.
    *   `api.ts`: A unified API client for frontend data fetching.
    *   `types.ts`: Shared TypeScript interfaces mirroring the Prisma schema.
    *   `store.ts`: The Zustand global state (handles active view, selected month/year, etc.).
    *   `*.tsx` (e.g., `dashboard.tsx`, `transactions.tsx`): The primary view components rendered by the main page.
*   **`src/components/ui/`**: Reusable, unstyled (or minimally styled) Shadcn UI components.
*   **`src/lib/`**:
    *   `db.ts`: The Prisma Client singleton instantiation.
    *   `utils.ts`: General utility functions, particularly the `cn` utility for Tailwind class merging.

## Building and Running

*   **Install Dependencies**: `npm install`
*   **Start Development Server**: `npm run dev` (Runs on `http://localhost:3000`)
*   **Production Build**: `npm run build`
*   **Database Management**:
    *   Generate Prisma Client: `npx prisma generate`
    *   Sync Schema to Database: `npx prisma db push`
    *   Note: The database is configured to use a local SQLite file (currently hardcoded to `/tmp/custom.db` or `./dev.db` to avoid Turbopack relative path issues during development).

## Development Conventions

1.  **UI & Styling**:
    *   Use the existing Shadcn UI components (`@/components/ui/...`) whenever possible before building custom ones.
    *   Adhere to the established color palette (Emerald for positive/income, Rose for negative/expenses, Amber for warnings, Teal for highlights).
    *   Utilize custom CSS utilities defined in `src/app/globals.css` (e.g., `.hover-lift`, `.shimmer-text`, `.tab-bounce`) for consistent micro-interactions.
    *   Ensure all new components support both Light and Dark modes using Tailwind's `dark:` variant and CSS variables (`var(--color-...)`).
2.  **State & Data Fetching**:
    *   Global UI state (like the current active tab or selected month) should reside in the Zustand `store.ts`.
    *   All frontend-to-backend communication must be routed through the functions defined in `src/components/finance/api.ts`.
3.  **Database & API**:
    *   API routes should handle validation and return consistent JSON structures.
    *   Changes to the database schema must be made in `prisma/schema.prisma` followed by running `npx prisma db push` and `npx prisma generate`.
4.  **Charts**:
    *   Use the Shadcn `ChartContainer`, `ChartTooltip`, and `ChartTooltipContent` wrappers located in `src/components/ui/chart.tsx` for all data visualizations. Do not use raw Recharts tooltips or styling.