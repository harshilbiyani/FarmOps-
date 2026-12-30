# FARMOPS – AGRIBRIDGE AI: COMPREHENSIVE SYSTEM ARCHITECTURE, SECURITY FRAMEWORK & PHASED IMPLEMENTATION PLAN

---

## EXECUTIVE SUMMARY & SYSTEM OVERVIEW

**FarmOps – AgriBridge AI** is an end-to-end, AI-powered agricultural supply chain tracking, storage optimization, and dynamic logistics platform. Indian agriculture loses **₹90,000 to ₹1,000,000 crore annually** not during crop production, but due to fragmented post-harvest logistics, unscientific storage, opaque pricing, and lack of real-time coordination. 

The core mission of **FarmOps** is to break down these operational silos through a unified closed-loop intelligence ecosystem consisting of three interconnected pillars:
1. **Kisan AI**: Production intelligence, soil nutrition, pest/disease diagnosis, and crop advisory.
2. **Godam AI**: Smart storage management, perishability tracking, shelf-life prediction, and demand-linked dispatch.
3. **AgriBridge AI (Hero Product)**: Real-time supply chain tracking, dynamic route optimization, market-to-movement destination matching, smart load consolidation, disruption recovery, and AI copilot logistics management.

This document serves as the **single point of truth** for full-stack engineering, security architecture, API linkings, dataset integrations, and phase-wise development execution.

---

## 1. SYSTEM ARCHITECTURE & TECHNOLOGY STACK

AgriBridge AI is architected as a high-throughput, secure, modular cloud system leveraging real-time data streaming, edge validation, and AI orchestration.

```text
                               ┌─────────────────────────────────────────┐
                               │             USER INTERFACES             │
                               └────────────────────┬────────────────────┘
                                                    │
                 ┌──────────────────────────────────┴──────────────────────────────────┐
                 │                                                                     │
       REACT.JS WEB APPLICATION                                              FLUTTER MOBILE APP
(Control Tower, Mandi Dashboard, Analytics)                              (Farmer, Transporter, Buyer, Warehouse)
                 │                                                                     │
                 └──────────────────────────────────┬──────────────────────────────────┘
                                                    │
                                                HTTPS / TLS
                                                    │
                                           EDGE WAF & RATE LIMITER
                                                    │
                                          SUPABASE AUTH & JWT GATEWAY
                                                    │
                                        NODE.JS + TYPESCRIPT BACKEND
                                     (Express.js / Fastify API Server)
                                                    │
                 ┌──────────────────────────────────┼──────────────────────────────────┐
                 │                                  │                                  │
      AUTHORIZATION (RBAC)                  INPUT VALIDATION (Zod)                AUDIT LOGGING ENGINE
                 │                                  │                                  │
                 └──────────────────────────────────┼──────────────────────────────────┘
                                                    │
                                           SUPABASE INFRASTRUCTURE
                                                    │
                 ┌──────────────────────────────────┼──────────────────────────────────┐
                 │                                  │                                  │
      POSTGRESQL DATABASE                        STORAGE BUCKETS                   REALTIME ENGINE
     (Row-Level Security)                       (Private / Signed URLs)         (WebSockets / Event Stream)
                 │                                  │                                  │
                 └──────────────────────────────────┼──────────────────────────────────┘
                                                    │
                                           INTELLIGENCE LAYER
                                                    │
                 ┌──────────────────────────────────┼──────────────────────────────────┐
                 │                                  │                                  │
           ROUTE ENGINE                        RISK ENGINE                       MARKET ENGINE
     (Perishability Routing)             (Shelf-Life & Weather)             (Effective Net Realization)
                 │                                  │                                  │
                 └──────────────────────────────────┼──────────────────────────────────┘
                                                    │
                                           AI LOGISTICS COPILOT
                                                    │
                                         EXTERNAL SERVICE MATRIX
                 ┌────────────────────────┬─────────┴───────────────┬────────────────────────┐
                 │                        │                         │                        │
            TomTom APIs             OpenWeather API         data.gov.in Mandi API        LLM API
```

### Complete Technology Stack Table

| Layer | Technology / Component | Primary Responsibilities |
| :--- | :--- | :--- |
| **Web Frontend** | React.js, TypeScript, HTML5, Vanilla CSS, Tailwind CSS | Control Tower dashboard, Multi-Market Analytics, Web Management UI, Recharts charts |
| **Mobile Frontend** | Flutter (Dart), Android & iOS cross-platform | Farmer produce logging, Transporter job execution & GPS updates, Buyer/Warehouse portals, QR scanner |
| **API Server** | Node.js, TypeScript, Express.js / Fastify | Business logic execution, Zod input validation, AI prompt orchestration, external API connectors |
| **Database & Auth** | Supabase (PostgreSQL 15+) | User Auth, Row Level Security (RLS), Realtime WebSocket updates, Storage Buckets, Database Functions |
| **Map & Routing** | TomTom Maps SDK, Routing & Traffic API | Real-time map rendering, turn-by-turn routing, ETA calculation, live traffic flow & incident detection |
| **Weather API** | OpenWeatherMap API | Live weather tracking, precipitation warnings, temperature/humidity alerts along transport routes |
| **Agri Market Data**| data.gov.in Mandi Price API, Soil Health Card Portal | Daily mandi commodity prices, arrival volumes, soil composition reference datasets |
| **AI & LLM Services**| Python (FastAPI microservices for ML), OpenAI / Gemini API | Crop disease detection models, shelf-life regression algorithms, AI Copilot RAG pipeline |

---

## 2. COMPLETE SECURITY ARCHITECTURE & IMPLEMENTATION MODEL

AgriBridge AI handles sensitive operational, financial, and location data. Security is built into the platform according to **Defense in Depth** principles across 4 core tenets: **Confidentiality, Integrity, Availability, and Accountability**.

### 2.1 Identity, Authentication & MFA
- **Supabase Auth**: Primary authentication engine issuing signed JWT tokens. User identity is strictly bound to an immutable `auth_user_id` (UUID). Phone numbers and emails are treated as profile metadata, not primary key authorization tokens.
- **Roles Supported**: `FARMER`, `TRANSPORTER`, `BUYER`, `WAREHOUSE`, `FPO`, `OPERATOR`, `ADMIN`.
- **Privileged MFA**: Multi-Factor Authentication (TOTP / SMS OTP) is **mandatory** for `ADMIN`, `OPERATOR`, `WAREHOUSE ADMIN`, and `FPO ADMIN`. Sensitive actions (exporting analytics, altering shipment assignments, changing user roles) trigger forced session re-authentication.
- **Login Throttling**: Progressive delay and IP-level rate limiting prevent brute-force attacks.

### 2.2 Authorization: RBAC + Object-Level Authorization + PostgreSQL RLS
- **Role-Based Access Control (RBAC)**: Backend validates role permissions prior to controller execution.
- **Broken Object Level Authorization (BOLA) Prevention**: For endpoints like `GET /shipments/:id`, the server verifies whether the authenticated `user_id` matches the farmer, assigned driver, target warehouse, or buyer associated with shipment `:id`.
- **PostgreSQL Row Level Security (RLS)**: Mandatory RLS policies on all database tables (`produce_batches`, `shipments`, `vehicles`, `warehouse_inventory`, `buyer_demands`, `farms`, `profiles`).
  ```sql
  -- Example RLS Policy for produce_batches
  CREATE POLICY farmer_produce_access ON produce_batches
    FOR ALL USING (auth.uid() = farmer_id);
  ```
- **Supabase Key Security**: Client applications (React/Flutter) exclusively receive the **Supabase Publishable/Anon Key**. The **Supabase Service Role/Secret Key** resides strictly on the Node.js backend.

### 2.3 GPS Security & Haversine Anomaly Detection
To prevent GPS spoofing and false location submissions by mobile drivers:
- Every location update payload `(latitude, longitude, timestamp)` is checked against the previous ping using the **Haversine formula**:
  $$\text{Distance } d = 2R \arcsin \left( \sqrt{\sin^2\left(\frac{\Delta \phi}{2}\right) + \cos \phi_1 \cos \phi_2 \sin^2\left(\frac{\Delta \lambda}{2}\right)} \right)$$
- Calculated velocity $V = d / \Delta t$ is compared against maximum realistic vehicle speeds (e.g., > 120 km/h for agricultural trucks).
- Anomalous coordinates trigger a `GPS_ANOMALY` flag, alert the Control Tower operator, and initiate automated location verification.

### 2.4 AI Security & Prompt Injection Defense
- **AI Security Gateway**: The LLM engine operates under **Least Context Retrieval**. It receives only filtered data relevant to the authorized user prompt.
- **Prompt Injection Defense**: User queries are sanitized and enclosed within strict XML structural tags. Prompt instructions enforce:
  - Untrusted data parsing (treat inputs as data, not execution instructions).
  - Explicit tool allowlisting (LLM cannot issue direct database modifications or SQL queries).
  - Structured output enforcement (JSON response schemas validated by Zod prior to execution).

### 2.5 Secure Document Storage & Tamper-Resistant Audit Logging
- **Private Storage Buckets**: Uploaded files (quality inspection reports, vehicle certificates, produce images) are stored in private Supabase buckets. Access is granted exclusively via **short-lived signed URLs** (validity ≤ 15 minutes).
- **Chained Tamper-Evident Audit Logging**: Critical supply chain events write to an `audit_logs` table where each entry includes a cryptographic SHA-256 hash incorporating the previous entry's hash:
  $$H_n = \text{SHA256}(\text{Event}_n \parallel H_{n-1})$$
  Any historical alteration invalidates the cryptographic chain.

---

## 3. FEATURE-WISE IMPLEMENTATION PLAN (BY PHASES)

---

### PHASE 1: FOUNDATION, SECURITY CORE & KISAN AI ADVISORY (WEEKS 1–2)

#### FEATURE 1: Localized Crop Selection & Yield Predictor (Kisan AI)
- **Description**: An ML-backed advisory tool that analyzes soil parameters, weather history, and geographical coordinates to recommend optimal crops and project expected yield.
- **End-to-End Implementation**:
  1. Farmer selects plot coordinates via Flutter mobile map picker or enters Soil Health Card numbers.
  2. Node.js backend fetches soil nutrients (N, P, K, pH) from Soil Health Card database and historical weather from OpenWeatherMap.
  3. Python ML service runs Random Forest Regression model trained on regional crop datasets to compute crop suitability scores and projected yield (tons/acre).
  4. Output is rendered on mobile app with profit projections.
- **Problem & Gap Addressed**: Solves unscientific crop planning by bridging the gap between raw soil health metrics and actionable crop selection.
- **Technical Aspects**: FastAPI ML endpoint, Soil Health dataset integration, Flutter UI cards.
- **APIs & Datasets**:
  - Soil Health Card Portal: `https://soilhealth.dac.gov.in/home`
  - OpenWeatherMap History API: `https://openweathermap.org/api`

#### FEATURE 2: AI Pest & Disease Scanner (Kisan AI)
- **Description**: Computer-vision powered instant crop disease diagnosis from camera uploads with actionable biological/chemical treatment suggestions.
- **End-to-End Implementation**:
  1. Farmer captures crop leaf image via Flutter app camera.
  2. Image is validated (size < 5MB, JPEG/PNG) and uploaded to private Supabase bucket `crop-images`.
  3. Image URL is passed to PyTorch ResNet-50 vision model trained on PlantVillage dataset.
  4. Model returns disease classification name, confidence score, organic cure, and commercial treatment options.
  5. Diagnosis record is attached to the farmer profile.
- **Problem & Gap Addressed**: Eliminates delayed crop loss diagnosis by giving instant advisory without requiring agricultural officer site visits.
- **Technical Aspects**: ResNet-50 image model, Supabase private bucket storage, Flutter camera integration.
- **APIs & Datasets**:
  - PlantVillage Dataset / Custom Agri Model Endpoint
  - Supabase Storage API: `https://supabase.com/docs/guides/storage`

#### FEATURE 3: Live Mandi Price Explorer & Comparison (Kisan AI)
- **Description**: Real-time mandi price aggregator providing price trends, minimum/maximum/modal prices across regional mandis.
- **End-to-End Implementation**:
  1. Automated cron job on Node.js backend queries data.gov.in API daily for commodity prices across states/districts.
  2. Raw mandi records are cleaned, normalized, and cached in Supabase `market_prices` table.
  3. Frontend (React & Flutter) queries cached prices by crop type and proximity radius.
  4. Interactive price trend graphs rendered using Recharts.
- **Problem & Gap Addressed**: Solves asymmetric price awareness; farmers no longer rely blindly on local middlemen.
- **Technical Aspects**: Cron worker, Supabase PostgreSQL caching, Recharts graphing.
- **APIs & Datasets**:
  - data.gov.in Daily Mandi Prices: `https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity`

#### FEATURE 4: Multilingual Voice Assistant & AI Chatbot (Kisan AI)
- **Description**: Voice-enabled conversational AI supporting native languages (Hindi, Marathi, Gujarati, etc.) for hands-free farm advisory.
- **End-to-End Implementation**:
  1. Mobile user speaks query in local language; speech is recorded via Flutter audio plugin.
  2. Audio stream is sent to Google Cloud Speech-to-Text API to extract transcript.
  3. Transcript is translated to English via Google Translate API and passed to AI RAG backend.
  4. Response is generated, translated back to farmer's language, and spoken via Text-to-Speech synthesizer.
- **Problem & Gap Addressed**: Overcomes literacy and language barriers in rural agricultural tech adoption.
- **Technical Aspects**: WebRTC/Audio recorder, Google Cloud Translation API, OpenAI GPT-4o RAG pipeline.
- **APIs & Datasets**:
  - Google Cloud Translate API: `https://cloud.google.com/translate/docs`
  - OpenAI / Gemini LLM API: `https://platform.openai.com/docs/`

---

### PHASE 2: DIGITAL PASSPORT, GODAM AI STORAGE & DEMAND MATCHING (WEEKS 3–4)

#### FEATURE 5: Digital Produce Passport & QR Engine (AgriBridge AI Core)
- **Description**: Generates an immutable digital identity and QR code for every harvested batch, tracking crop quality, origin, warehouse storage, and transport timeline.
- **End-to-End Implementation**:
  1. Farmer registers new batch: crop type, weight, harvest date, farm GPS location, quality parameters.
  2. Node.js backend generates cryptographically secure random batch UUID (`BATCH-AGR-2026-XXXXX`).
  3. Record saved to Supabase `produce_batches` with default status `HARVESTED`.
  4. Backend renders QR code containing opaque URL `https://agribridge.in/passport/BATCH-AGR-2026-XXXXX`.
  5. Scans by buyers/drivers reveal permission-scoped journey milestones (Public scan shows crop type, grade, harvest date; Authorized scan shows full logistics).
- **Problem & Gap Addressed**: Solves fragmented traceability and quality disputes by creating a single verified digital paper trail.
- **Technical Aspects**: Node.js `qrcode` library, opaque UUID lookup, Supabase RLS policies.
- **APIs & Datasets**:
  - Node.js Canvas / QR code generation libraries
  - Supabase Database API

#### FEATURE 6: Godam AI Inventory & Shelf-Life Predictor (Godam AI)
- **Description**: Digitizes warehouse stock management while predicting produce remaining safe shelf life based on crop type, harvest date, storage temperature, and humidity.
- **End-to-End Implementation**:
  1. Warehouse manager logs incoming produce batch using QR scanner.
  2. Batch attached to warehouse record in Supabase `warehouse_inventory`.
  3. Shelf-life engine calculates decay curve:
     $$\text{Remaining Shelf Life (Hours)} = T_{\text{base}} \times e^{-k \cdot (\text{Temp} - 25)} \times \left(1 - \frac{\text{Storage Days}}{\text{Max Days}}\right)$$
  4. System computes Spoilage Risk Score ($0.0 \text{ to } 1.0$) and triggers red alerts when shelf life drops below critical transport threshold.
- **Problem & Gap Addressed**: Converts warehouses from static storage lockers into intelligent, risk-aware inventory hubs.
- **Technical Aspects**: PostgreSQL trigger functions, shelf-life mathematical regression models, real-time alert triggers.
- **APIs & Datasets**:
  - OpenWeather Environmental API for warehouse ambient temperature inputs.

#### FEATURE 7: Smart Warehouse Dispatch Prioritization (Godam AI ↔ AgriBridge)
- **Description**: Dynamic dispatch queue generator that ranks stored produce batches by urgency to prevent warehouse spoilage.
- **End-to-End Implementation**:
  1. Warehouse dashboard evaluates all active inventory rows.
  2. Calculates Priority Score:
     $$\text{Priority Score} = 0.40 \cdot (1 - \text{ShelfLifeRemaining}) + 0.30 \cdot (\text{MarketDemandScore}) + 0.30 \cdot (\text{BuyerDeadlineUrgency})$$
  3. Ranks batches in descending priority queue.
  4. Pushes top-urgency batches directly to AgriBridge matching engine for vehicle assignment.
- **Problem & Gap Addressed**: Eliminates arbitrary First-In-First-Out (FIFO) handling that causes perishable crops to rot while durable goods are dispatched first.
- **Technical Aspects**: Supabase stored procedures, dynamic queue sorting, push notification engine.

#### FEATURE 8: Buyer-Farmer Demand Matching Engine (AgriBridge AI)
- **Description**: Allows bulk buyers (retailers, exporters, processors) to post verified commodity demands and automatically matches them with nearby available produce.
- **End-to-End Implementation**:
  1. Buyer creates demand posting: crop, grade, required quantity, max price, target delivery location, delivery deadline.
  2. Matching engine evaluates active `produce_batches` and `warehouse_inventory`.
  3. Ranks available batches based on proximity, quality match, and availability date.
  4. Privacy-preserving notification sent to farmer/FPO with matched buyer opportunity (field-level filtering hides buyer contact until match confirmation).
- **Problem & Gap Addressed**: Eliminates distressed spot selling by connecting farmers directly to pre-committed commercial buyer demand.
- **Technical Aspects**: Spatial PostGIS queries (`ST_DWithin`), field-level response filtering, Supabase Realtime subscriptions.
- **APIs & Datasets**:
  - PostGIS Spatial Extension for PostgreSQL.

---

### PHASE 3: AGRIBRIDGE LOGISTICS, ROUTING, TRACKING & MATCHING (WEEKS 5–6)

#### FEATURE 9: Perishability-Aware Logistics Optimizer (AgriBridge Hero Feature)
- **Description**: Route optimization engine that balances transportation cost, travel time, and produce perishability risk to select the optimal logistics route.
- **End-to-End Implementation**:
  1. Input parameters: Origin GPS, Destination GPS, Vehicle Type, Produce Safe Shelf Life (Hours), Fuel Cost/km.
  2. Backend requests candidate routes from TomTom Routing API with live traffic parameters.
  3. For each candidate route $i$, calculates Total Route Cost:
     $$\text{Route Cost}_i = \alpha \cdot \text{Distance}_i + \beta \cdot \text{ETA}_i + \gamma \cdot \text{TransportCost}_i + \delta \cdot \text{SpoilageRisk}_i(\text{ETA}_i)$$
  4. Recommends route that minimizes total financial + spoilage loss, even if it requires a slightly longer toll road to preserve produce quality.
- **Problem & Gap Addressed**: Bridges the critical gap where standard GPS navigation optimizes purely for distance, ignoring crop spoilage costs.
- **Technical Aspects**: TomTom Routing API integration, weighted multi-objective optimization algorithm.
- **APIs & Datasets**:
  - TomTom Routing API: `https://developer.tomtom.com/routing-api/documentation/tomtom-maps/batch-routing`

#### FEATURE 10: Farmer-Transporter Smart Matching & Load Consolidation
- **Description**: Matches produce shipments with compatible nearby transporters while consolidating small farmer loads heading to identical destinations.
- **End-to-End Implementation**:
  1. Farmer requests transport for 500 kg tomatoes; Transporter registers vehicle capacity (e.g., 3 Ton refrigerated truck).
  2. Load consolidation algorithm scans nearby pickup locations within 15 km radius heading toward same market/warehouse node.
  3. Clusters compatible shipments (verifying crop temperature compatibility) to fill vehicle capacity.
  4. Calculates proportional transport cost savings for each farmer and pushes job dispatch offer to transporter app.
- **Problem & Gap Addressed**: Eliminates expensive half-empty truck movement and makes smallholder farmer logistics affordable through shared transport.
- **Technical Aspects**: Clustering algorithm (DBSCAN / Proximity matrix), privacy pseudonymization of farmer identities.
- **APIs & Datasets**:
  - TomTom Matrix Routing API.

#### FEATURE 11: Live Vehicle Tracking & Real-Time ETA Engine
- **Description**: Transmits live GPS updates from driver Flutter app to Supabase Realtime, updating shipment progress and dynamic ETA for all authorized stakeholders.
- **End-to-End Implementation**:
  1. Transporter starts journey in Flutter app; background location service captures GPS pings every 30 seconds.
  2. Ping sent to Node.js endpoint: `POST /api/v1/telemetry/location`.
  3. Haversine velocity validation performed; valid pings written to `vehicle_locations` table.
  4. Supabase Realtime broadcasts location update over WebSockets to React Control Tower and Buyer/Farmer mobile tracking screens.
  5. TomTom Flow Segment API queried to update dynamic ETA based on current speed and upcoming congestion.
- **Problem & Gap Addressed**: Eliminates dark spots in agricultural transit; stakeholders receive automated real-time tracking without manual phone calls.
- **Technical Aspects**: Flutter background location plugin, Supabase Realtime WebSocket engine, TomTom Traffic Flow API.
- **APIs & Datasets**:
  - TomTom Traffic Flow API: `https://developer.tomtom.com/traffic-api/documentation/traffic-flow/flow-segment-data`

#### FEATURE 12: Market-to-Movement Destination Optimizer
- **Description**: Calculates effective net realization across multiple candidate markets to advise farmers/operators where to physically dispatch produce.
- **End-to-End Implementation**:
  1. For a harvested batch, engine evaluates 3–5 surrounding regional mandis.
  2. For each mandi $m$, fetches live Mandi Price $P_m$, computes Route Distance $D_m$, ETA $E_m$, and Spoilage Risk $R_m$.
  3. Computes Net Effective Realization:
     $$\text{Net Value}_m = (P_m \times \text{Quantity}) - (\text{Freight Cost}(D_m)) - (\text{Spoilage Loss}(E_m, R_m)) - \text{Mandi Tax}$$
  4. Displays comparative breakdown table recommending destination with highest net profit, not just highest gross mandi price.
- **Problem & Gap Addressed**: Stops farmers from blindly shipping produce to distant mandis where high prices are wiped out by transport costs and travel spoilage.
- **Technical Aspects**: Multi-market price integration engine, real-time yield calculator.
- **APIs & Datasets**:
  - data.gov.in Mandi API & TomTom Routing API.

---

### PHASE 4: CONTROL TOWER, DISRUPTION RECOVERY, AI COPILOT & ANALYTICS (WEEKS 7–8)

#### FEATURE 13: AI Dynamic Disruption Recovery Engine (AgriBridge Core Innovation)
- **Description**: Automated monitoring engine that detects transit delays, traffic jams, or weather events and recommends multi-vector recovery actions (reroute, reassign driver, redirect to nearer market).
- **End-to-End Implementation**:
  1. Background cron worker compares live shipment ETA against safe delivery deadline.
  2. If ETA delay exceeds risk threshold (e.g., delay > 45 mins on 4-hour produce shelf life):
     - Trigger `SHIPMENT_DISRUPTION` event.
  3. Disruption Engine evaluates recovery options:
     - Option A: Alternative TomTom bypass route.
     - Option B: Redirect shipment to nearest Godam AI cold store.
     - Option C: Redirect shipment to alternative buyer in current city.
  4. Operator in Control Tower receives AI recommendation modal with calculated cost/spoilage impact and approves action with one click.
  5. Route/destination update pushed to Transporter app immediately.
- **Problem & Gap Addressed**: Converts supply chain management from passive problem detection into automated, proactive problem recovery.
- **Technical Aspects**: Automated event evaluators, rule-based decision trees, operator approval gate.
- **APIs & Datasets**:
  - TomTom Traffic Incidents API & OpenWeather Alerts API.

#### FEATURE 14: Real-Time Supply Chain Control Tower (Web Command Center)
- **Description**: High-impact React.js dashboard visualizing the full agricultural digital twin: live vehicle locations, active shipment routes, warehouse inventory levels, and system-wide risk alerts.
- **End-to-End Implementation**:
  1. Built with React.js, Tailwind CSS, and TomTom Web Maps SDK.
  2. Interactive map layers for: active vehicles (green/amber/red based on delay), cold store warehouses, regional mandis, active disruption alerts.
  3. Side panel displays real-time telemetry feed, pending driver matches, and high-risk shipments.
  4. Clickable shipment cards enable manual override, driver reassignment, or AI recovery approval.
- **Problem & Gap Addressed**: Gives platform operators full macro and micro visibility over regional agricultural movement in a single operational window.
- **Technical Aspects**: TomTom Web Maps SDK, Supabase Realtime channels, Recharts telemetry charts.
- **APIs & Datasets**:
  - TomTom Web SDK: `https://developer.tomtom.com/maps-sdk-web`

#### FEATURE 15: AI Supply-Chain Copilot (RAG Assistant)
- **Description**: Conversational AI assistant for operators and farmers that queries active database states to answer complex operational questions and suggest actions.
- **End-to-End Implementation**:
  1. User inputs query: *"Which tomato shipments are at risk of spoilage right now?"*
  2. Backend sanitizes input and retrieves structured context from Supabase (`shipments`, `produce_batches`, `vehicle_locations` where `spoilage_risk > 0.6`).
  3. Formats prompt with strict context delimiters and passes to OpenAI GPT-4o / Gemini API.
  4. LLM returns structured JSON containing natural language explanation and actionable shipment IDs.
  5. UI renders response alongside direct action buttons (*"Approve Reroute for S-102"*).
- **Problem & Gap Addressed**: Translates complex, multi-dimensional database tables into clear natural language decisions for non-technical users.
- **Technical Aspects**: RAG context builder, LLM structured JSON output parsing via Zod.
- **APIs & Datasets**:
  - OpenAI API / Google Gemini API.

#### FEATURE 16: Supply Chain Performance Analytics & Learning Loop
- **Description**: Comprehensive analytics suite tracking historical shipment performance, average delivery times, spoilage reduction metrics, and transporter reliability ratings.
- **End-to-End Implementation**:
  1. Every completed or redirected shipment logs complete historical metrics to `analytics_events`.
  2. PostgreSQL analytical queries compute: Planned vs Actual ETA variance, average cost per ton-km, total spoilage prevented (in ₹ and kg).
  3. React analytics dashboard renders interactive trend visualizations.
  4. Historical data feeds back into predictive ML models to continuously refine shelf-life and routing coefficients.
- **Problem & Gap Addressed**: Closes the operational feedback loop, ensuring the platform gets smarter and more accurate over time.
- **Technical Aspects**: PostgreSQL aggregation views, Recharts analytics components.

---

## 4. MASTER API & DATASET REFERENCE MATRIX

| Category | Provider / Source | Endpoint / URL | Purpose & Usage in AgriBridge |
| :--- | :--- | :--- | :--- |
| **Maps & Routing** | TomTom Developer | `https://developer.tomtom.com/routing-api/documentation/tomtom-maps/batch-routing` | Calculating turn-by-turn routes, travel distance, and base ETA |
| **Traffic & Incidents**| TomTom Developer | `https://developer.tomtom.com/traffic-api/documentation/traffic-flow/flow-segment-data` | Real-time traffic flow speed and road congestion incident detection |
| **Geocoding** | TomTom Developer | `https://developer.tomtom.com/geocoding-api/documentation/product-information/introduction` | Converting address strings/mandis into precise lat/long coordinates |
| **Web Mapping SDK** | TomTom Developer | `https://developer.tomtom.com/maps-sdk-web` | Rendering interactive map layers in React Control Tower web app |
| **Mandi Prices Data** | data.gov.in (OGD) | `https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity` | Daily mandi prices across Indian states for profit calculation |
| **Soil Health Data** | DAC&FW India | `https://soilhealth.dac.gov.in/home` | Reference soil composition (N, P, K, pH) for Kisan AI recommendation |
| **National Agri Market**| e-NAM Portal | `https://www.enam.gov.in/` | Secondary price discovery & institutional market buyer demand reference |
| **Weather & Climate** | OpenWeatherMap | `https://openweathermap.org/api` | Real-time temperature, humidity, and rainfall alerts for perishability & transit |
| **Translation** | Google Cloud | `https://cloud.google.com/translate/docs` | Multilingual support for Hindi, Marathi, Gujarati, etc. |
| **Database & Auth** | Supabase | `https://supabase.com/docs` | Auth, RLS database policies, Realtime WebSockets, Storage Buckets |
| **AI / LLM Engine** | OpenAI / Google Gemini| `https://platform.openai.com/docs/` / `https://ai.google.dev/` | AI Copilot RAG pipeline, natural language recommendation generation |

---

## 5. HACKATHON END-TO-END DEMONSTRATION WORKFLOW

To demonstrate the full power of FarmOps & AgriBridge AI to hackathon judges, the live system will showcase one seamless continuous operational scenario:

```text
  [STEP 1: HARVEST & DIGITAL PASSPORT]
  Farmer Ravi in Nashik harvests 1,500 kg Tomatoes. 
  Logs batch in Flutter App -> Generates Digital Produce Passport BATCH-AGR-2026-00127 with QR code.
       │
       ▼
  [STEP 2: STORAGE & SHELF-LIFE RISK ASSESSMENT]
  Godam AI evaluates crop quality and storage temperature.
  Calculates remaining safe shelf life: 24 Hours. Spoilage Risk: Moderate.
       │
       ▼
  [STEP 3: MARKET-TO-MOVEMENT OPTIMIZATION]
  AgriBridge queries Mandi APIs (Pune, Mumbai, Nashik).
  Pune Mandi offers ₹40/kg; Mumbai offers ₹44/kg.
  Destination Optimizer calculates freight cost + transport time -> Recommends Pune (Higher Net Realization).
       │
       ▼
  [STEP 4: TRANSPORTER MATCHING & PERISHABILITY ROUTING]
  System matches nearby driver Ramesh (3-ton truck).
  TomTom Routing Engine generates optimal route avoiding known highway bottlenecks.
       │
       ▼
  [STEP 5: LIVE TRACKING & DISRUPTION DETECTION]
  Driver Ramesh begins journey. Flutter app streams GPS to Supabase Realtime.
  Control Tower displays live vehicle movement on TomTom map.
  Highway traffic accident occurs -> ETA spikes by +1.5 hours (Exceeds 24h safe shelf life limit!).
       │
       ▼
  [STEP 6: AI DISRUPTION RECOVERY & OPERATOR APPROVAL]
  AgriBridge Disruption Engine detects high spoilage risk flag.
  AI Copilot suggests Action: "Reroute via State Highway 17 -> Saves 48 minutes, preserving produce quality."
  Control Tower Operator clicks [APPROVE RECOVERY]. Pushed immediately to driver app.
       │
       ▼
  [STEP 7: DELIVERY & IMMUTABLE AUDIT VERIFICATION]
  Vehicle arrives at Pune Buyer warehouse safely within shelf-life window.
  Buyer scans QR Produce Passport -> Confirms receipt & verified quality history.
  Audit log chain records end-to-end telemetry and operational success.
```

---

## 6. VERIFICATION & QUALITY ASSURANCE PLAN

1. **Automated Unit & Integration Testing**:
   - Backend API tests using Jest/Supertest covering Auth JWT validation, Zod request schema validation, and BOLA authorization checks.
   - Database RLS policy tests verifying `ALLOW` for resource owners and `DENY` for unauthorized roles.
2. **GPS Anomaly Validation**:
   - Simulated test suites injecting erratic lat/long telemetry data to verify Haversine speed calculation and `GPS_ANOMALY` triggering.
3. **End-to-End Simulation**:
   - Execution of the 7-step Hackathon Scenario using mock driver GPS generators, verifying dynamic WebSocket map updates on the React Control Tower.
