# CareConnect Frontend

CareConnect is the React/Vite frontend for the Smart Healthcare Management System. The UI uses Bootstrap 5 with a shared CareConnect theme, responsive role navigation, and the existing API workflows.

## Requirements

- Node.js 20+ (Node.js 22 recommended)
- npm
- CareConnect Spring Boot backend running, or a deployed backend URL

## Run locally

```bash
npm install
npm run dev
```

The frontend defaults to `http://localhost:8080/api` for the backend. To configure a different backend, create `.env` in this folder:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

For deployment, set `VITE_API_BASE_URL` to the deployed backend API base URL (including `/api`) in the hosting provider's environment settings, then rebuild the frontend.

## Role workflows

- Admin: sign in, create VHO and Doctor accounts, view user counts, and activate/deactivate accounts.
- VHO: register patients, manage patient records, create health screenings, view AI screening recommendations, appointments, and medical records.
- Doctor: complete professional profile, manage appointments/patients, consultations, and prescriptions.
- Patient: maintain profile, book appointments, view consultations/prescriptions, and upload/view medical reports.
- Specialist: the role route is present, but the specialist-specific clinical workflow is not implemented in the current backend/frontend.

There is no public registration page. Account creation follows the project's role-based workflow.

## Build

```bash
npm run build
```
