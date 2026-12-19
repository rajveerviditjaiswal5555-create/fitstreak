# FitStreak

**Move More. Track Better. Stay Consistent.**

FitStreak is a private, student-friendly activity tracker for logging everyday movement, understanding weekly patterns, setting realistic goals, and keeping up a kind, sustainable routine.

> **Publishing status:** Source and live site are published on GitHub Pages. The explanation video has not been recorded or uploaded yet.

## The problem

Students have busy schedules and often find it hard to notice the small amounts of movement they fit into a week. FitStreak makes those moments easy to record and understand without requiring an account, collecting medical details, or sending activity data to a server.

## Who it is for

Students and anyone who wants a simple, private way to track everyday physical activity and build a consistent routine at their own pace.

## Features

- **Dashboard:** last-seven-calendar-day active minutes, distinct active days, streak, goal progress, activity distribution, daily trend, and dynamic reminders.
- **Add and edit activities:** date, activity type, active minutes, and post-activity energy rating from 1–5, with inline validation.
- **Saved history:** newest-first activity list; fictional demo records are labelled “Sample” and user-entered records are distinguished.
- **Delete safely:** each record has its own confirmation before removal.
- **Search and filters:** activity name, activity category, start date, and end date work together without changing saved records.
- **Weekly goal:** set a personal active-minutes target (30–10,000); the default is 300 minutes.
- **Insights:** streak and activity patterns plus locally generated, supportive suggestions. These are not medical advice.
- **Privacy and backup:** no login or backend; activity, goal, and the reduced-motion preference are stored separately in browser LocalStorage. Export a JSON backup or clear the activity history in Settings.
- **Responsive layouts:** desktop sidebar, mobile navigation, and layouts designed down to 320px.

The first visit starts with clearly labelled fictional sample activities so the charts and dashboard are useful immediately. Delete them or clear the history at any time; an intentionally empty history has a helpful empty state.

## Technology

- React 19 and TypeScript
- Vite 8
- Recharts 3 for the responsive charts
- Lucide React for icons
- date-fns for local-calendar date handling
- LocalStorage for persistence
- Vitest for calculation and validation tests
- CSS for the responsive design system

## Requirements

- Node.js 22.12 or newer
- npm

## Install and run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Tests and production build

```bash
npm test
npm run build
npm run preview
```

The test suite covers required-field validation, invalid and future dates, invalid minute and energy values, the exact seven-calendar-day boundary, multiple records on one day, goal progress, inactivity detection, streaks, and sample data. `npm audit` should report no known dependency vulnerabilities for the installed lockfile.

## Screenshots

| Dashboard | Activity history |
| --- | --- |
| ![FitStreak dashboard](screenshots/dashboard.png) | ![FitStreak activity history](screenshots/history.png) |

## Data and privacy

FitStreak does not have a backend, account system, or external API. It stores activity records and the weekly goal separately in browser LocalStorage. Data is scoped to the current browser profile and device; it does not sync across devices and may be removed if browser data is cleared. The Settings page can export a JSON backup. No real personal or medical information is needed.

All dashboard windows use **today plus the six preceding local calendar dates**. Date keys are stored as `YYYY-MM-DD`; comparisons and date inputs use local calendar dates rather than parsing date-only values as UTC.

## Deployment

- **Repository:** [github.com/rajveerviditjaiswal5555-create/fitstreak](https://github.com/rajveerviditjaiswal5555-create/fitstreak)
- **Live app:** [rajveerviditjaiswal5555-create.github.io/fitstreak](https://rajveerviditjaiswal5555-create.github.io/fitstreak/)

The app is hosted on GitHub Pages, served from the `gh-pages` branch. To publish an update, rebuild and push the production output:

```bash
npm run build
cd dist
git add -A
git commit -m "Deploy FitStreak"
git push origin gh-pages
```

Vite uses relative asset paths, so the app works under the repository subpath. The same build can be deployed to Vercel or Netlify with build command `npm run build` and output directory `dist`.

## Explanation video

The narration, scene plan, and recording checklist are in [`docs/VIDEO_SCRIPT.md`](docs/VIDEO_SCRIPT.md). The video still needs to be recorded and manually uploaded to Google Drive; no Drive URL exists yet.

## AI and tool disclosure

- **OpenCode** was used as the AI coding environment.
- **OpenAI GPT-6 Luna** assisted with implementation, interface design, tests, and documentation.
- **Node.js and npm** were used to install dependencies, run tests, and build the app.
- **Vite, React, TypeScript, date-fns, Recharts, Lucide React, and Vitest** are the frameworks/libraries used in the application and its development workflow.
- The OpenCode in-app Chromium browser was used for desktop/mobile interaction checks, the included screenshots, and verifying the live deployment.
- GitHub.com was used to verify the signed-in account, check repository-name availability, and create the public repository. Git and GitHub Pages publish the source and live build.
- Google Fonts (DM Sans and Manrope) are loaded from Google Fonts when network access is available; system fallbacks are provided.
- No external AI service or API key is used by FitStreak. “AI-style” suggestions are generated locally from the user's goal and activity data using deterministic application logic.
- No app builder was used. GitHub Pages is the hosting target.

## License

No license has been selected. Add one before encouraging reuse or redistribution.
