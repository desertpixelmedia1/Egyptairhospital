# Egypt Air Hospital - Doctor Schedule & Medical Representative Management System

A responsive web-based management system for Egypt Air Hospital to manage doctor databases, clinic schedules, medical representative daily reports, and Excel exports.

## Features

- **Authentication** - Firebase email/password login with role-based access
- **Dashboard** - Real-time stats, today's schedule, recent reports
- **Doctor Management** - Full CRUD for doctor database with search/filter
- **Schedule Management** - Weekly clinic schedules with day/time/location
- **Daily Reports** - Medical representative visit tracking and feedback
- **Excel Export** - One-click export to formatted Excel files via SheetJS
- **Responsive Design** - Works on desktop, tablet, and mobile

## Tech Stack

- HTML5, CSS3, JavaScript
- Bootstrap-style custom CSS
- Firebase Authentication & Firestore
- SheetJS (xlsx) for Excel exports
- Font Awesome icons

## Project Structure

```
Egypt-Air-Hospital-System/
├── index.html          # Login page
├── dashboard.html      # Main dashboard
├── schedules.html      # Doctor schedule management
├── doctors.html        # Doctor management
├── reports.html        # Daily reports
├── export.html         # Export center
├── css/
│   └── style.css       # All styles
├── js/
│   ├── firebase.js     # Firebase config
│   ├── auth.js         # Auth & utilities
│   ├── doctors.js      # Doctor CRUD
│   ├── schedules.js    # Schedule CRUD
│   ├── reports.js      # Reports CRUD
│   └── export.js       # Excel export
└── README.md
```

## Setup

1. Create a Firebase project at https://console.firebase.google.com
2. Enable **Authentication** (Email/Password)
3. Create a **Firestore Database**
4. Open `js/firebase.js` and replace the config values with your Firebase project credentials
5. Open `index.html` in a browser or deploy to GitHub Pages / Netlify

## Firebase Firestore Collections

| Collection   | Purpose                        |
|-------------|--------------------------------|
| `users`     | User profiles & roles          |
| `doctors`   | Doctor database                |
| `schedules` | Clinic schedule entries        |
| `reports`   | Daily visit reports            |

## User Roles

| Feature               | Admin | Representative |
|----------------------|-------|----------------|
| View Dashboard       | Yes   | Yes            |
| Add/Edit/Delete Doctors | Yes | No          |
| Add/Edit/Delete Schedules | Yes | No        |
| Add/Edit Reports     | Yes   | Yes            |
| View All Reports     | Yes   | Own only       |
| Export Excel         | Yes   | No             |

## Deployment

### GitHub Pages
1. Push to a GitHub repository
2. Go to Settings > Pages
3. Select the main branch and save

### Netlify
1. Connect your GitHub repository
2. Set publish directory to project root
3. Deploy

## License

MIT
