# ResQMeal – Food Rescue and Redistribution Platform

ResQMeal is a responsive web application that connects food donors,
Non-Governmental Organizations (NGOs), and volunteers to reduce food
waste and facilitate surplus food redistribution.

## Live Demo

https://resqmeal-nine.vercel.app/

## Problem Statement

Surplus food from restaurants, hotels, caterers, and other food
providers often goes to waste due to the lack of an efficient
coordination system between donors, NGOs, and volunteers.

ResQMeal provides a centralized platform to coordinate food
donation, collection, transportation, and delivery confirmation.

## Key Features

### Donor
- Register and manage a donor profile.
- Post surplus food donations.
- Specify quantity, packaging, preparation time, and pickup deadline.
- Select pickup location using an interactive map.
- Track donation and delivery status.

### NGO
- View available food donations.
- Find nearby donations using distance-based sorting.
- Claim available food.
- Track pickup and delivery status.
- Confirm food receipt.

### Volunteer
- View available pickup requests.
- Accept pickup assignments.
- Access donor and NGO contact information.
- View pickup and destination locations.
- Navigate using Google Maps.
- Update pickup and delivery status.

### Common Features
- Email and password authentication.
- Role-based dashboards.
- Realtime in-app notifications.
- Realtime status synchronization.
- Responsive mobile and desktop interface.
- Public impact statistics.
- Database-level access control.

## Technology Stack

| Technology | Purpose |
|---|---|
| JavaScript | Application programming |
| Next.js 16.4.6 | Web application framework |
| React 19.3.0 | User interface development |
| Tailwind CSS 4.3.3 | Styling and responsive design |
| Node.js | JavaScript runtime |
| Supabase | Backend services |
| PostgreSQL | Relational database |
| Supabase Auth | User authentication |
| Supabase Realtime | Realtime data synchronization |
| SQL and PL/pgSQL | Database queries and business logic |
| Leaflet | Interactive maps |
| React Leaflet | React integration for Leaflet |
| OpenStreetMap | Map data and tiles |
| Google Maps | External navigation |
| Git | Version control |
| GitHub | Source code hosting |
| Vercel | Application deployment |
| ESLint | Code quality checking |

## Application Workflow

1. Donor posts surplus food.
2. NGO views and claims the donation.
3. Volunteer accepts the pickup request.
4. Volunteer collects the food.
5. Volunteer delivers the food to the NGO.
6. NGO confirms receipt.
7. Impact statistics reflect the completed rescue.

## Database Design

| Table | Purpose |
|---|---|
| profiles | User details and roles |
| donations | Food donation information |
| claims | NGO food claims and rescue status |
| deliveries | Volunteer assignments and delivery tracking |
| notifications | User-specific notifications |

## Security

- Supabase Authentication.
- Role-based access control.
- Row-Level Security (RLS).
- Remote Procedure Call (RPC) functions.
- Database-level input validation.
- Duplicate claim prevention using row locking.
- Authorized delivery status transitions.
- Environment variable protection.

## Application Screenshots

### Homepage
![Homepage](docs/screenshots/homepage.png)

### Impact Statistics
![Impact Statistics](docs/screenshots/impact-statistics.png)

### Login
![Login](docs/screenshots/login.png)

### Donor Dashboard
![Donor Dashboard](docs/screenshots/donor-dashboard.png)

### Post Food
![Post Food](docs/screenshots/post-food.png)

### NGO Dashboard
![NGO Dashboard](docs/screenshots/ngo-dashboard.png)

### Available Food
![Available Food](docs/screenshots/available-food.png)

### Volunteer Dashboard
![Volunteer Dashboard](docs/screenshots/volunteer-dashboard.png)

### Delivery Tracking and Navigation
![Delivery Tracking](docs/screenshots/delivery-tracking.png)

### Realtime In-App Notifications
![Notifications](docs/screenshots/notifications.png)

### Mobile Responsive Interface
<img src="docs/screenshots/mobile-view.png" width="350" alt="Mobile Interface">


## Project Structure

```text
resqmeal/
├── docs/
│   └── screenshots/
├── public/
├── src/
│   ├── app/
│   │   ├── dashboard/
│   │   │   ├── donor/
│   │   │   │   ├── my-donations/
│   │   │   │   ├── post-food/
│   │   │   │   └── page.js
│   │   │   ├── ngo/
│   │   │   │   ├── available-food/
│   │   │   │   ├── my-claims/
│   │   │   │   └── page.js
│   │   │   ├── volunteer/
│   │   │   │   ├── available-pickups/
│   │   │   │   ├── my-deliveries/
│   │   │   │   └── page.js
│   │   │   ├── notifications/
│   │   │   └── page.js
│   │   ├── login/
│   │   ├── register/
│   │   ├── setup-profile/
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   ├── layout.js
│   │   └── page.js
│   ├── components/
│   │   ├── DonationMap.js
│   │   ├── LocationPicker.js
│   │   ├── NotificationCard.js
│   │   └── RoleDashboard.js
│   ├── hooks/
│   │   └── useRealtimeUpdates.js
│   └── lib/
│       └── supabase.js
├── supabase/
│   ├── schema.sql
│   ├── policies.sql
│   └── functions.sql
├── .env.example
├── .gitignore
├── AGENTS.md
├── eslint.config.mjs
├── jsconfig.json
├── next.config.mjs
├── package-lock.json
├── package.json
└── README.md
```

## Local Installation

### 1. Clone the repository

```bash
git clone https://github.com/irfaanalee-dev/resqmeal.git
cd resqmeal
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Supabase

Create a Supabase project and execute the SQL files in this order:

1. supabase/schema.sql
2. supabase/policies.sql
3. supabase/functions.sql

Configure email authentication and enable Realtime for the
required application tables.

### 4. Configure environment variables

Create a `.env.local` file using `.env.example` as a reference.

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
```

### 5. Start the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 6. Production build

```bash
npm run build
npm run start
```

## Deployment

The application is deployed using Vercel and connected to
the GitHub repository.

Supabase provides the hosted database, authentication,
and realtime backend services.

## Testing

- Authentication and role-based access testing.
- Complete food rescue workflow testing.
- Duplicate claim prevention testing.
- Unauthorized database operation testing.
- Realtime notification testing.
- Map and navigation testing.
- Mobile responsiveness testing.
- Simultaneous multi-role and multi-device live testing.
- Production build verification.

## Current Limitations

- Responsive web application, not a native mobile application.
- Realtime in-app notifications, not push notifications.
- Full-quantity claiming only.
- No integrated payment gateway.
- No automated address verification.
- No automated food safety verification.
- No administrative verification dashboard.

## Future Enhancements

- Progressive Web App (PWA) support.
- Mobile push notifications.
- Partial food claiming.
- Food image uploads.
- Google authentication.
- Donor and NGO verification.
- Advanced delivery route optimization.

## Project Status

The core Minimum Viable Product (MVP) is implemented,
deployed, and functionally tested.

This project is an academic prototype. Demonstration impact
statistics may include simulated food donation and rescue records.
