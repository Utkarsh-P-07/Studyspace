# Studyspace

A passwordless, local Windows study companion built with React and Electron.

## Run locally from source

1. Install Node.js 22.12 or newer.
2. From this folder, run `npm install`.
3. Run `npm run desktop`.

## Windows portable build

Run `npm run dist:win`. Electron Builder creates an unpacked desktop app in `release/win-unpacked`. Keep the whole folder together and launch `Studyspace.exe` from it. The app remains in the system tray when its main window is closed; use the tray menu to reopen or quit it. The small floating pet can open the app, start a study session, or open a quick note.

## Features

- Local profile setup with name, email, date of birth, and study stage; no app password.
- Light/dark theme, profile details, pet visibility and always-on-top settings, plus a size slider.
- Smaller, movable floating Mochi with compact on-pet study timer controls and quick-note capture.
- Courses grouped separately from subjects, with topic completion tracking.
- Daily study calendar with per-day goal rings, selectable day details, monthly totals, and editable daily goal.
- Study time totals for today, this week, this month, and this year; session logs include start and stop times.
- Full-screen note composer, quick notes, creation timestamps, and on-device extractive summaries.
- Event reminders, local popups/notifications, a recent-reminder popup, event-type lead times, and snooze.
- JSON backup export.

Data stays in the local Electron profile on this PC. Google Calendar OAuth still needs a Google OAuth client ID before the connect button can sign in or sync events. Calendar data is not synced yet.
