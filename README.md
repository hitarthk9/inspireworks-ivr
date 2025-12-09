# Plivo IVR Demo System

## Overview
A multi-level IVR (Interactive Voice Response) demo system for InspireWorks that demonstrates Plivo's voice API capabilities. The system makes outbound calls and presents callers with a menu-driven experience.

## Features
- **Outbound Call Initiation**: Web UI to trigger calls to any phone number
- **Multi-level IVR Menu**:
  - Level 1: Language selection (English/Spanish)
  - Level 2: Action selection (Play audio / Connect to associate)
- **DTMF Handling**: Process keypad inputs for menu navigation
- **Invalid Input Recovery**: Gracefully repeats menu on invalid selections

## Architecture

### Frontend (React + TypeScript)
- `client/src/pages/home.tsx` - Main UI with call initiation form and IVR flow visualization
- Uses Shadcn UI components, React Hook Form with Zod validation
- TanStack Query for API communication

### Backend (Express + TypeScript)
- `server/routes.ts` - API endpoints and IVR webhook handlers
- `server/plivo.ts` - Plivo client configuration and state management

### API Endpoints
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/calls/initiate` | POST | Initiate outbound call |
| `/api/ivr/welcome` | POST | Language selection menu (Plivo webhook) |
| `/api/ivr/language` | POST | Handle language DTMF input |
| `/api/ivr/action` | POST | Handle action DTMF input |
| `/api/ivr/hangup` | POST | Call hangup callback |

## Environment Variables
Required secrets (set in Replit Secrets):
- `PLIVO_AUTH_ID` - Plivo Auth ID from console
- `PLIVO_AUTH_TOKEN` - Plivo Auth Token from console
- `PLIVO_PHONE_NUMBER` - Plivo phone number for outbound calls (format: +1XXXXXXXXXX)

## IVR Call Flow
```
Call Answered
    └── Level 1: "Press 1 for English, Press 2 for Spanish"
           ├── 1 → English selected
           │      └── Level 2: "Press 1 for audio, Press 2 for associate"
           │             ├── 1 → Play audio message → Hangup
           │             └── 2 → Transfer to associate
           ├── 2 → Spanish selected
           │      └── Level 2: (same options in Spanish)
           └── Invalid → Repeat menu
```

## Development
- Run: `npm run dev`
- Frontend served on port 5000
- Backend API on same port with `/api` prefix
