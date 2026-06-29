# SmartLeave AI

SmartLeave AI is a polished, AI-assisted leave management demo built with React, TypeScript, Vite, Express, and Google Gemini. It simulates a modern enterprise HR workflow where employees can request leave, managers can review and approve decisions, and AI helps with policy guidance, calendar optimization, and automated risk analysis.

## Overview

This project brings together three key experiences:

- Employee self-service for leave balances, requests, and notifications
- Manager decision support for approvals, policy checks, and coverage analysis
- An AI HR assistant that answers policy questions and can pre-fill leave requests from natural language

The application is designed as a demo environment rather than a production HR system, but it includes many of the core interactions found in real enterprise leave management tools.

## Key Features

### Employee experience
- View leave balances for Annual, Sick, and Parental leave
- Submit leave requests with built-in validation and risk feedback
- Review request history and notification updates
- Switch between employee personas to explore different permissions and views

### Manager experience
- Review pending leave requests in a dedicated approval board
- See AI-generated coverage and policy risk insights
- Approve or reject requests with optional manager comments
- Monitor approval history and team-level leave patterns

### AI assistant
- Answer HR policy questions using a policy handbook and live app context
- Recommend better vacation dates around holidays and blackout periods
- Detect leave conflicts and coverage risks
- Auto-fill leave request forms from natural language prompts

### Team calendar and compliance
- Visualize leave schedules across the team
- Highlight public holidays and blackout periods
- Surface overlap risks and department coverage concerns

## Tech Stack

- Frontend: React, TypeScript, Vite
- Styling: Tailwind CSS and custom UI components
- Animation: Motion
- Backend: Express.js
- AI integration: Google GenAI SDK with Gemini models
- Data storage: JSON-based local database in the project source tree

## Project Structure

```text
src/
  components/
    AIChatPanel.tsx
    EmployeeDashboard.tsx
    ManagerDashboard.tsx
    TeamCalendar.tsx
  data/
    db.json
    hr_policy.md
  App.tsx
  main.tsx
  types.ts
server.ts
package.json
vite.config.ts
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure the AI environment

The AI features depend on a Gemini API key.

Create a `.env` file in the project root with:

```env
GEMINI_API_KEY=your_google_gemini_api_key_here
```

If the key is missing or still set to the placeholder value, the UI will continue to work, but AI responses will fall back to a graceful error message.

### 3. Start the development server

```bash
npm run dev
```

Then open:

```text
http://localhost:3000
```

## Available Scripts

```bash
npm run dev      # Start the Vite + Express development server
npm run build    # Build the frontend and server bundle
npm run start    # Start the built production server
npm run lint     # Run TypeScript type checking
npm run clean    # Remove build artifacts
```

## Application Flow

### Demo personas
The app includes a built-in role switcher so you can experience the system as:

- Charlie Green — Employee in DevOps
- David Chen — Employee in Frontend
- Bob Sterling — Manager
- Alice Johnson — HR Director / Admin

### Example user journey
1. Open the app as an employee persona.
2. Review leave balances and submit a request.
3. Use the AI assistant to ask policy questions or draft a leave request.
4. Switch to a manager persona and review pending approvals.
5. Explore the team calendar to understand coverage and blackout risks.

## API Overview

The Express server exposes several API routes for the frontend:

- `GET /api/health` — Server health check
- `GET /api/employees` — List employee profiles
- `GET /api/employees/:id` — Get a specific employee
- `GET /api/leaves` — List leave requests
- `POST /api/leaves` — Submit a new leave request
- `POST /api/leaves/:id/approve` — Approve a request
- `POST /api/leaves/:id/reject` — Reject a request
- `GET /api/holidays` — View public holidays and blackout periods
- `GET /api/notifications` — Retrieve notifications for a user
- `POST /api/notifications/:id/read` — Mark a notification as read
- `POST /api/ai/chat` — Chat with the AI HR assistant
- `GET /api/ai/manager-insights/:requestId` — Get AI-backed manager insights

## Data and Policy Sources

The demo uses local mock data stored in:

- [src/data/db.json](src/data/db.json) — Employees, leave requests, holidays, and notifications
- [src/data/hr_policy.md](src/data/hr_policy.md) — HR policy content used by the AI assistant

The server reads and writes this data dynamically, so changes made through the UI are persisted locally while the app is running.

## Notes

- This project is intended as a functional demo and learning experience.
- AI features require a valid Gemini API key to provide full responses.
- The UI is fully usable without AI, but the assistant features will provide fallback messaging until the environment is configured.

## License

No explicit license file is included in this repository.

