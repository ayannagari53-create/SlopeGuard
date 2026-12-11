# LandslideGuard India

LandslideGuard India is an interactive landslide early-warning and disaster management command-center interface for **SIH26001**. It combines a hybrid geotechnical risk engine, sector telemetry, 3D terrain visualization, GIS-style danger mapping, citizen reporting, executive reports, and multilingual emergency broadcasts.

The application currently includes data and scenarios for monitored areas across India, with a primary focus on North-Eastern Region (NER) corridors.

## Key capabilities

- **Hybrid landslide risk model** - Combines rainfall, slope angle, soil moisture, pore pressure, historical incidents, and an infinite-slope Mohr-Coulomb factor-of-safety calculation.
- **Interactive sector monitoring** - Compare monitored sectors and adjust rainfall and slope parameters with live "what-if" simulations.
- **3D terrain viewer** - Renders an animated terrain scene with sector status, slope displacement, sensor nodes, and critical-failure visualization.
- **GIS danger-zone map** - Displays sector locations, road status, affected corridors, and citizen reports.
- **Predictive warning radar** - Provides sector-level warning views and selected-location risk details.
- **Citizen photo reporting** - Accepts uploaded or preset images, citizen observations, sector selection, and geotechnical AI analysis.
- **Regional area analysis** - Adds and evaluates user-selected Indian locations, including regional lithology and a sample critical corridor.
- **Executive PDF report** - Generates a printable executive report for the selected sector.
- **Emergency broadcast console** - Presents English and regional-language CAP-style alert templates and broadcast channels.
- **Cloud SIEM integration view** - Simulates dispatch events and acknowledgements for NDMA, BRO, AWS Security Hub/Splunk, and cell-broadcast gateways.

## Technology stack

- React 19
- TypeScript
- Vite 6
- Tailwind CSS 4
- Three.js
- Express
- Google Gemini API through `@google/genai`
- Lucide React
- Motion

## Project structure

```text
.
|-- server.ts                         # Express API and Vite/static hosting
|-- src/
|   |-- App.tsx                       # Application shell and active dashboard tab
|   |-- components/                   # Dashboard, map, terrain, modal, and alert views
|   |-- data/
|   |   |-- nerSectors.ts             # Monitored sectors, roads, reports, and sensor nodes
|   |   `-- indiaLocations.ts         # Location data for area analysis
|   |-- utils/
|   |   `-- aiModelEngine.ts          # Physics and composite risk calculation
|   |-- types.ts                      # Shared TypeScript data models
|   `-- index.css                     # Tailwind imports and application styles
|-- vite.config.ts
|-- package.json
`-- .env.example
```

## Prerequisites

- Node.js 18 or newer
- npm or Bun
- Optional: a Google Gemini API key for live AI-generated analysis

## Local setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Copy the environment template:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Add a Gemini API key:

   ```dotenv
   GEMINI_API_KEY="your_api_key"
   ```

   The `APP_URL` value is optional for the current server implementation.

4. Start the development server:

   ```powershell
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

The server runs the Vite middleware and Express API on port `3000`. Gemini integration is optional: when `GEMINI_API_KEY` is absent or a model request fails, the API returns results from its local rule-based fallback engines.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Starts Express with Vite middleware on port 3000 |
| `npm run build` | Builds the React application and bundles the Express server |
| `npm start` | Runs the production server from `dist/server.cjs` |
| `npm run preview` | Starts Vite preview mode |
| `npm run lint` | Runs TypeScript type checking |
| `npm run clean` | Removes generated build output |

### Production build

```powershell
npm run build
$env:NODE_ENV="production"
npm start
```

The production server serves the built `dist` application and listens on `http://127.0.0.1:3000`.

## API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Reports service health and Gemini configuration status |
| `POST` | `/api/gemini/analyze-report` | Analyzes a base64-encoded citizen photo and report |
| `POST` | `/api/gemini/explain-risk` | Generates an executive risk briefing for a selected sector |
| `POST` | `/api/gemini/analyze-location` | Evaluates a user-added Indian location |
| `POST` | `/api/security-webhook/dispatch` | Simulates a SIEM and inter-agency alert dispatch |

## Risk model

The local engine in `src/utils/aiModelEngine.ts` calculates:

- A composite 0-100 risk score
- `LOW`, `MODERATE`, `HIGH`, or `CRITICAL` threat status
- An estimated factor of safety
- A road-blockage probability
- The likely failure mechanism
- Recommended disaster-management action

The calculation uses a Mohr-Coulomb infinite-slope formulation with rainfall, antecedent rainfall, soil moisture, pore pressure, slope angle, historical incident data, cohesion, and friction angle.

> **Operational disclaimer:** The preset sectors and values are demonstration data for the SIH26001 interface. Live sensor, AI, SIEM, broadcast, and dispatch integrations may be simulated. Production emergency decisions must use validated government weather feeds, official GSI/NDMA guidance, certified geotechnical telemetry, and authorized disaster-management protocols.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | No | Enables live Gemini-based vision and risk analysis |
| `APP_URL` | No | Reserved deployment URL from AI Studio / hosting configuration |

When no API key is configured, the application remains usable through local fallback analyzers.
