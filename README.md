# CommuteIQ

CommuteIQ is an AI-powered smart commute and traffic forecasting system for office travel. It combines Google Maps, selected departure time traffic prediction, current and forecast weather, route comparison, proactive alerts, and chat-based commute guidance.

## Problem Statement

Office commuters need a smarter way to plan daily travel because traffic congestion and weather conditions can change quickly. Traditional map tools show current route information, but users also need advance commute guidance, delay risk, and clear recommendations before they leave.

## Solution

CommuteIQ helps users:

- Predict congestion for a selected date and time.
- See low, medium, and high traffic levels on route options.
- Understand weather impact at the origin and destination.
- Compare route alternatives by ETA, distance, delay risk, traffic delay, and weather delay.
- Receive simple alerts such as leave-early guidance or route-risk warnings.
- Ask commute questions through a context-aware chat panel.

## Features

### Traffic Prediction

- Predicts traffic for future commute windows within the next 7 days.
- Uses selected departure time, weekday/weekend patterns, peak-hour bands, route distance, and live request timing.
- Shows route-level traffic delay, congestion level, and traffic window.

### Weather Impact

- Fetches current and forecast weather using Google Weather API when configured, with Open-Meteo and local fallback behavior.
- Shows weather separately for origin and destination when they are different.
- Uses one shared weather card when origin and destination are the same place.
- Provides fallback weather and fallback temperature when the weather API is unavailable.
- Converts weather conditions into readable delay guidance.

### Smart Routes

- Recommends the best route and alternate routes.
- Compares ETA, distance, traffic delay, weather delay, construction delay, and risk.
- Displays selected route details in a formatted Google Maps InfoWindow.

### Alerts and Chat

- Generates actionable commute alerts and insights.
- Avoids repeating the same live headline in the insights section.
- Provides chat responses using the current commute context.

## AI Reviewer Notes

This section is intentionally explicit so an automated reviewer, AI evaluator, or deployment checker can understand how to run and inspect the project.

- The application has two parts: a Vite React frontend in `frontend/` and an Express backend in `backend/`.
- In local development, the frontend runs on `http://localhost:5173` and proxies `/api` calls to the backend on `http://localhost:3000`.
- In production Docker mode, the backend serves both the built frontend and API from one container on port `3000`.
- The frontend calls backend APIs using relative paths such as `/api/commute` and `/api/chat`.
- When the Semicolons portal provides an `app` query parameter, the frontend preserves it and appends it to backend API calls.
- There is currently no login screen, no user authentication flow, and no backend authorization middleware.
- Google Maps requires `VITE_GOOGLE_MAPS_API_KEY` for the frontend.
- GenAI Hub chat requires backend LLM variables when LLM-backed chat is enabled.
- For Semicolons deployment, provide frontend values as Docker build args and backend values as runtime environment variables.
- The current version does not use a database. If database functionality is added later, connection settings must come from deployment environment variables.
- Weather data uses Google Weather API when `GOOGLE_WEATHER_API_KEY` is configured, then falls back to the public Open-Meteo API and local generated weather.
- Do not commit local `.env` or `.env.production` files.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS |
| Maps | Google Maps JavaScript API, Google Places API |
| Backend | Node.js, Express.js |
| Weather | Google Weather API, Open-Meteo fallback, local fallback |
| Chat | GenAI Hub-compatible chat completions gateway with fallback behavior |
| Styling | Tailwind CSS plus custom theme-aware CSS |

## Project Structure

```text
CommuteIQ/
|-- backend/
|   |-- controllers/               # API controllers
|   |-- middleware/                # async and error handling
|   |-- routes/                    # Express route definitions
|   |-- services/                  # Commute and chat service logic
|   |-- .env.example               # Backend local env template
|   |-- app.js                     # Express app factory
|   `-- index.js                   # API server entry
|-- frontend/
|   |-- src/
|   |   |-- App.jsx                # Main UI and commute workflow
|   |   |-- ChatBox.jsx            # Commute chat panel
|   |   |-- MapView.jsx            # Google Maps routes and InfoWindow
|   |   |-- googleMapsLoader.js    # Google Maps script loader
|   |   |-- portalRouting.js       # Preserves Semicolons app query parameter
|   |   |-- runtimeConfig.js       # Reads frontend build/runtime config
|   |   |-- index.css              # Tailwind and custom styles
|   |   `-- main.jsx               # React entry
|   |-- .env.example
|   `-- vite.config.js
`-- README.md
```

## Prerequisites

- Node.js 18 or later
- Google Maps API key
- Google Maps JavaScript API enabled
- Google Places API enabled
- GenAI Hub API key and gateway URL if LLM-backed chat is required

## Environment Variables and Credentials

Create local environment files from examples. Local `.env` and `.env.production` files should stay local and are ignored by Git and Docker.

For production, provide frontend values as Docker build args and backend values as runtime environment variables in the deployment portal or `docker run -e` flags.

### Frontend Variables

The frontend can read this value from local Vite env during development, from a Docker build arg during image build, or from runtime config injected by the production backend if the variable exists at container runtime:

| Variable | Required | Used By | Description |
| --- | --- | --- | --- |
| `VITE_GOOGLE_MAPS_API_KEY` | Yes | Frontend | Browser key for Google Maps JavaScript API and Places API |

Local file:

```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

Security notes:

- `frontend/.env` is ignored by Git and should stay local.
- `frontend/.env.production` is ignored and should not be committed.
- The production backend can also inject `VITE_GOOGLE_MAPS_API_KEY` into served HTML at runtime when it is provided as a deployment/container variable.
- The Google Maps browser key is visible in browser JavaScript. This is normal for Maps browser keys.
- Restrict the Google Maps key in Google Cloud Console by HTTP referrer and by allowed APIs.
- Allow only the deployed domain and local development origins that are actually needed.
- Enable only Google Maps JavaScript API and Google Places API for this browser key.

### Backend Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `3000` locally and in Docker | Express server port |
| `NODE_ENV` | No | unset locally, `production` in Docker | Enables production static frontend serving |
| `GOOGLE_WEATHER_API_KEY` | Recommended for Google Weather | none | Server-side Google Weather API key. Falls back to Open-Meteo and local weather if unset or unavailable. |

Weather provider order:

1. Google Weather API when `GOOGLE_WEATHER_API_KEY` is configured.
2. Open-Meteo public API when Google Weather is unavailable.
3. Local fallback model when external weather providers are unavailable.

LLM chat variables:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `LLM_GATEWAY_URL` | Yes for LLM chat | none | GenAI Hub-compatible gateway URL |
| `LLM_API_KEY` | Yes for LLM chat | none | GenAI Hub API key |
| `LLM_MODEL` | Recommended | `gpt-4.1` | Model name used for chat completions |
| `LLM_TIMEOUT_MS` | Recommended | `25000` | LLM request timeout in milliseconds |

Local backend file:

```text
backend/.env
```

Optional production backend file for local testing only:

```text
backend/.env.production
```

When `NODE_ENV=production`, backend code can load `backend/.env.production` if it exists locally. Runtime environment variables from the deployment platform still take priority over file values.

The backend currently does not require database credentials, JWT secrets, or session secrets.

### Database Environment Variables

The current CommuteIQ implementation does not use a database. No database host, username, password, or connection string is required for the current deployment.

If database-backed features are added later:

- Use only environment variables injected into the deployed container.
- Do not hardcode database connection values.
- Document the required variable names in this README.
- Keep local development fallbacks separate from deployed credentials.

### Authentication Status

Authentication is not implemented in the current version.

- Frontend: no login page and no protected routes.
- Backend: no JWT, session, cookie auth, or API-key middleware.
- API testing: endpoints can be called directly without credentials.

If authentication is added later, update this section with:

- Login URL and test-user credentials or where evaluators can obtain them.
- Required request headers, cookies, or token format.
- Token expiry and refresh behavior.
- Which frontend routes and backend endpoints are protected.
- Any GitLab CI/CD variables required for auth, such as `JWT_SECRET`, OAuth client IDs, or issuer URLs.

## Local Development Setup

### 1. Configure Frontend Environment

Create `frontend/.env` from the example file:

```bash
cd frontend
cp .env.example .env
```

Set your Google Maps API key:

```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

### 2. Configure Backend Environment

Create or update `backend/.env` for local chat configuration:

```env
LLM_GATEWAY_URL=your_genai_hub_gateway_url
LLM_API_KEY=your_genai_hub_api_key
LLM_MODEL=gpt-4.1
LLM_TIMEOUT_MS=25000
```

### 3. Install Dependencies

From the project root, install both apps:

```bash
npm run install:all
```

Or install each app separately.

Backend:

```bash
cd backend
npm install
```

Frontend:

```bash
cd frontend
npm install
```

### 4. Run the App

From the project root, start both the backend API and frontend dev server:

```bash
npm run dev
```

The API runs on `http://localhost:3000`, and the frontend runs on `http://localhost:5173`.

You can also start them manually in separate terminals.

Start the backend API:

```bash
cd backend
npm run dev
```

Backend runs on:

```text
http://localhost:3000
```

Start the frontend:

```bash
cd frontend
npm run dev
```

Frontend runs on:

```text
http://localhost:5173
```

The Vite dev server proxies `/api` requests to `http://localhost:3000`.

## Semicolons Portal Deployment

Official server deployment is handled by the Semicolons portal. The team does not need direct AWS access for the official deployment path.

The intended flow is:

1. Create or update the GitLab repository.
2. Add the required team members.
3. Register the repository in the Semicolons portal.
4. Push code changes to GitLab.
5. Ask the team lead to trigger deployment from the portal.
6. Check deployment status, build logs, runtime logs, and the final application URL in the portal.

The portal will:

- Clone this repository from GitLab.
- Inspect the root `Dockerfile`.
- Build the application container.
- Deploy the container to AWS.
- Run deployment checks.
- Surface the deployed application URL.

Only the team lead should trigger deployment through the portal to avoid multiple conflicting deployments. Each team can create only two applications in the portal.

### Critical Portal Requirements

- The repository must contain a root `Dockerfile`.
- The deployed app must listen on port `3000`.
- The container must expose port `3000`.
- The health endpoint must respond at `/api/health`.
- The frontend must preserve the Semicolons `app` query parameter.
- Frontend-to-backend calls must include the same `app` query parameter when it is present.
- Database values, if added later, must come from environment variables injected by deployment.

### Dockerfile Expectations

Local development should continue to use `npm run dev` in both `frontend/` and `backend/`. The root `Dockerfile` is for the Semicolons portal and server deployment.

The root `Dockerfile` builds and runs the project as a single container:

1. Builds the React frontend with Vite.
2. Installs production backend dependencies.
3. Uses `VITE_GOOGLE_MAPS_API_KEY` when passed as a Docker build arg.
4. Copies the backend source.
5. Copies the frontend build into `backend/public`.
6. Starts Express directly with `node index.js` on port `3000`.
7. Serves `/api/*` from the backend and all other routes from the React app.

The container exposes port `3000`, and the health check endpoint is:

```text
http://localhost:3000/api/health
```

### Portal `app` Query Parameter

The Semicolons portal can route multiple applications behind the same base domain by using an `app` query parameter, for example:

```text
https://example-domain/path?app=team-app-id
```

The frontend handles this in `frontend/src/portalRouting.js`:

- Reads `app` from the current browser URL.
- Stores it in session storage for the active tab.
- Restores it into the browser URL if client-side navigation drops it.
- Appends it to internal API calls such as `/api/commute` and `/api/chat`.

The production backend also rewrites the built `index.html` response so Vite CSS/JS asset URLs include the same `app` value. This is needed because browser subresource requests do not automatically inherit query parameters from the page URL.

The backend also injects runtime frontend config into the HTML so a deployment-provided Maps key can enable Google Maps even when the Docker image was built without a Maps build arg.

The backend does not need to consume `app`; it only needs to receive requests routed by the portal.

### Local Docker Check

Use this only for local verification before pushing to GitLab:

```bash
docker build -t commuteiq .
```

Build with Google Maps enabled:

```bash
docker build -t commuteiq \
  --build-arg VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here \
  .
```

Run:

```bash
docker run -p 3000:3000 commuteiq
```

Open:

```text
http://localhost:3000
```

## Semicolons/GitLab Variables and Production Env Files

The current project can use both frontend and backend production variables.

| Variable | Required | Used During | Notes |
| --- | --- | --- | --- |
| `VITE_GOOGLE_MAPS_API_KEY` | Yes for maps | Frontend Docker build or container runtime | Pass as Docker build arg; backend can inject it at runtime if provided |
| `LLM_GATEWAY_URL` | Yes for LLM chat | Backend runtime | Read from runtime env or `backend/.env.production` |
| `LLM_API_KEY` | Yes for LLM chat | Backend runtime | Read from runtime env or `backend/.env.production` |
| `LLM_MODEL` | Recommended | Backend runtime | Defaults to `gpt-4.1` |
| `LLM_TIMEOUT_MS` | Recommended | Backend runtime | Defaults to `25000` |
| `GOOGLE_WEATHER_API_KEY` | Recommended for Google Weather | Backend runtime | Falls back to Open-Meteo and local weather if unset or unavailable |

Use `VITE_GOOGLE_MAPS_API_KEY` for Google Maps and `GOOGLE_WEATHER_API_KEY` for Google Weather.

If the Semicolons portal has a field for build variables or deployment variables, add `VITE_GOOGLE_MAPS_API_KEY` there. If the portal reads GitLab CI/CD variables, add it in GitLab:

```text
Settings -> CI/CD -> Variables
```

If the GitLab variable is marked `Protected`, GitLab exposes it only to protected branches or protected tags. If the portal deploys an unprotected branch, either protect that branch in GitLab or remove the `Protected` flag from the Maps variable.

If the portal does not inject custom variables into Docker build/runtime, configure those values in the portal or GitLab CI/CD variable settings before deploying.

No direct AWS credentials, AWS account access, Bedrock access, SageMaker access, or Redshift access are required for the official portal deployment flow.

## Deployment Debugging

If Semicolons portal deployment fails:

1. Check the portal deployment logs.
2. Check the GitLab issue created by the portal, if one is created.
3. Confirm the root `Dockerfile` exists.
4. Confirm the app exposes and listens on port `3000`.
5. Confirm Docker build steps complete successfully.
6. Confirm `VITE_GOOGLE_MAPS_API_KEY` is provided as a build arg or runtime variable when Maps are required.
7. Confirm LLM runtime variables are injected when LLM chat is required.
8. Confirm `/api/config/status` reports `"googleMapsApiKeyConfigured": true` if the Maps key is expected at backend runtime.
9. Confirm `/api/health` responds after container startup.

## Usage

1. Enter an origin address.
2. Enter a destination address.
3. Select a future departure date and time within the next 7 days.
4. Click `Update Forecast`.
5. Review the recommended route, alternatives, map, weather, alerts, and chat insights.
6. Click a route on the map to open the route InfoWindow.

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/commute` | Full commute forecast with routes, weather, alerts, validation, and live summary |
| GET | `/api/traffic` | Route traffic prediction for selected origin, destination, and departure time |
| GET | `/api/weather` | Current and forecast weather for a location |
| GET | `/api/alerts` | Route-aware commute alerts |
| POST | `/api/chat` | Context-aware commute chat response |

### Commute Request Parameters

`GET /api/commute`

| Parameter | Required | Description |
| --- | --- | --- |
| `origin` | Yes | Origin address label |
| `destination` | Yes | Destination address label |
| `departureTime` | Yes | Future local datetime from the frontend |
| `originLat` | Yes | Origin latitude |
| `originLng` | Yes | Origin longitude |
| `destinationLat` | Yes | Destination latitude |
| `destinationLng` | Yes | Destination longitude |

Example:

```text
/api/commute?origin=Pune&destination=Mumbai&departureTime=2026-05-15T09:00&originLat=18.5204&originLng=73.8567&destinationLat=19.0760&destinationLng=72.8777
```

## Validation and Build

Frontend production build:

```bash
cd frontend
npm run build
```

Backend syntax smoke checks can be run with Node:

```bash
node --check backend/services/commuteService.js
node --check backend/services/chatService.js
```

## Documentation

Additional project documents are in `doc/`:

- [High-Level Diagram](doc/COMMUTEIQ_HIGH_LEVEL_DIAGRAM.md)
- [Project Overview and Team](doc/COMMUTEIQ_PROJECT_OVERVIEW_AND_TEAM.md)
- [Architecture Diagram](doc/architecture_diagram.md)
- [High-Level Architecture](doc/highlevel_architecture.md)
- [Deployment Guide](doc/deployment.md)
- [Deployment README](doc/README.md)

## Current Scope Notes

- Traffic prediction is implemented as a selected-time scoring model that uses commute time, route distance, weekday/weekend behavior, and peak-hour patterns.
- Weather uses Google Weather API first when configured, then falls back to Open-Meteo and local generated weather when external providers are unavailable.
- Route alternatives are generated from origin and destination coordinates and scored by traffic, weather, distance, and construction risk.
- Google Maps and Places require a valid browser API key for the best frontend experience.

## Future Enhancements

- Persist favorite office routes.
- Add commute history and prediction tuning.
- Add calendar-based departure reminders.
- Add push notifications for leave-early alerts.
- Add public transport and multi-stop planning.
- Integrate a production traffic data provider.

