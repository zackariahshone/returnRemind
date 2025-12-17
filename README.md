# ReturnRemind

ReturnRemind is a React Native (Expo) application that helps users stay on top of online purchase return deadlines from retailers like Amazon, Shop App, Target, and Best Buy. The app highlights upcoming and overdue returns, tracks shipment status, and captures contextual notes so nothing slips past the return window.

## Features

- Dashboard with metrics for total, due soon, and overdue returns
- Context-driven state management with persistent storage via AsyncStorage
- Detailed reminder view with quick actions (mark shipped, mark completed, delete)
- Simple form for creating and editing return reminders
- React Navigation stack configured with theming tuned for dark UI
- Optional Amazon order CSV import flow that parses reports and bulk-creates reminders
- Email integration screen to manage consent, connect multiple inboxes, trigger return-label scans, and onboard Yahoo Mail with OAuth

## Project Structure

```
App.tsx
src/
  components/   // Reminder cards, metrics, shared UI pieces
  context/      // React context for managing reminder state
  hooks/        // Derived metrics helpers and selectors
  navigation/   // Stack navigator and typing helpers
  screens/      // Dashboard, detail, and reminder form screens
  services/     // AsyncStorage-backed reminder service
  theme/        // Shared color palette and spacing tokens
  types/        // TypeScript models for reminders
```

## Getting Started

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Start the Expo development server:
   ```powershell
   npm run start
   ```
3. Press `w` for web, `a` for Android, or `i` for iOS (on macOS) to launch a simulator or pair with Expo Go.

## Scripts

- `npm run start` – Launch Expo Dev Tools and Metro bundler
- `npm run android` – Start Expo targeting Android
- `npm run ios` – Start Expo targeting iOS (macOS only)
- `npm run web` – Start Expo web build

## Development Notes

- The reminder service seeds sample data on first launch and persists updates in AsyncStorage.
- Update the form placeholder text or add pickers for dates/platforms as you refine the UX.
- Use the Amazon import screen to parse downloaded order history reports; we estimate a 30-day return window when the report omits it.
- Email scanning currently mixes a mock parser with live Yahoo authentication. Replace `emailReturnScanService` with provider-specific integrations (Gmail API, Outlook Graph, IMAP, etc.) when ready.
- Run `npx tsc --noEmit` to type-check the project.

### Local API workflow

1. In a separate terminal, switch to `../returnRemindServer`, copy `.env.example` to `.env`, and tweak `CORS_ORIGINS` if your Expo dev server uses a different port.
2. Start the API with `npm run dev`. It serves `http://localhost:4000` and automatically trusts the Expo origins from `.env`.
3. Back in this project, run `npm install` (first time) then `npm run start` to launch Expo.
4. Launch Expo Go or a simulator; the app will call the local API because `serverBaseUrl` defaults to `http://localhost:4000` unless overridden.
5. Gmail and Outlook connections rely on this server — keep it running when testing those providers.

### API server configuration

- The mobile app reads `expo.extra.serverBaseUrl` at runtime. The default value points to `http://localhost:4000` so local development works with the Express server running on your machine.
- Before producing a build for TestFlight, the Play Store, or the App Store, set `EXPO_PUBLIC_SERVER_BASE_URL` to your deployed API (for example the Heroku URL) so the compiled bundle targets the hosted backend.
- Optionally set `EXPO_PUBLIC_AUTH_REDIRECT_SCHEME` if you need a custom application scheme for OAuth callbacks (defaults to `returnremind`).
- Example (PowerShell):
   ```powershell
   $env:EXPO_PUBLIC_SERVER_BASE_URL = "https://your-app.herokuapp.com";
   $env:EXPO_PUBLIC_AUTH_REDIRECT_SCHEME = "returnremind";
   npx expo build:android
   ```
- Reset the variable or open a new shell when returning to local development.

### Email provider configuration

- **Yahoo Mail**
   1. Create a Yahoo developer application with platform type *Native*. Use scopes `openid email profile mail-r`.
   2. Set the redirect URI to `returnremind://redirect`.
   3. Provide the client ID at build time via `EXPO_PUBLIC_YAHOO_CLIENT_ID`. Optionally override the redirect scheme with `EXPO_PUBLIC_AUTH_REDIRECT_SCHEME` (defaults to `returnremind`).
   4. Rebuild or reload the Expo app. Users selecting Yahoo in the Email Integrations screen will complete OAuth and grant read access.
- **Gmail & Outlook**
   - Configure the corresponding credentials in `returnRemindServer/.env` (Google Cloud Console and Azure App Registrations respectively).
   - The mobile app opens a server-backed OAuth window and stores access + refresh tokens securely on-device.
   - If the provider is not enabled on the server, the UI will display a warning and block account creation.
- OAuth access tokens are stored in the device keychain via Expo SecureStore and removed automatically when the account is disconnected.

## Tasks

A VS Code task named `expo:start` is available to start the bundler quickly (`Terminal > Run Task...`).
