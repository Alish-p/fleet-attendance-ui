# FleetAttend UI (`fleet-attendance-ui`)

Dedicated fleet deployment, daily vehicle attendance, and monthly slab billing frontend (React 18, Vite, MUI 5, TanStack Query, `@react-pdf/renderer`).

## Screens
- **Overview**: KPI cards & month-to-date margin per deployment
- **Operations**: Client Requests (with fulfillment progress), Deployments (with vehicle replacement), Daily Attendance Sheet (bulk mark present, odometer continuity warnings, overnight shifts), Monthly Attendance Matrix (color-coded grid + cell edit + Excel export)
- **Billing**: Customer Invoices, Transporter Payments (gross slab rows + single Advances summary row with tooltip breakdown), Transporter Advances (`Pending` / `Recovered`), Contracts (single-line slab editor, bulk delete), PDF statements with Page 2 Attendance Annexure
- **Masters & Admin**: Customers, Transporters, Vehicles, Drivers, Users, Settings

## Setup
```bash
cp .env.example .env
npm install
npm run dev
```
Default port: `3032` (expects `fleet-attendance-api` at `http://localhost:5002`).
