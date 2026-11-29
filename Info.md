# DreamHome: Project Explanation and Interview Preparation

This guide describes the implemented repository, including house-photo uploads, owner contacts, visit/document confirmations, signing/key-handover readiness and simulated checkout. Updated for implementation commit `c6dc321` (28 November 2026). This records implemented behavior and local test evidence, not independent confirmation of the live deployment. Sample first-person answers are practice prompts: adapt them to the work you actually performed and can explain. Do not claim production scale, real payments, measured business impact or independent authorship without evidence.

## 1. Quick introduction

**One sentence:** DreamHome is a full-stack rental management application that connects property discovery with verified accounts, viewing bookings, rental applications, agreements, demo payments and maintenance tracking.

**30-second answer:**

> DreamHome is a personal rental management project built with React, Node.js, Express and MongoDB. Visitors can search homes, while verified clients can book viewings or apply directly to rent. Staff review applications and set agreement terms. Clients confirm an in-person visit and ownership-document review before approval. After agreement acceptance, staff confirm signing/key-handover readiness and the client acknowledges coordination before simulated checkout. Staff can upload house photos and publish owner contact details. The project also includes role-based dashboards, maintenance requests and automated tests for concurrent requests.

**Two-minute answer:**

> The problem is that a rental journey involves several connected steps: finding a property, arranging a viewing, agreeing on terms, tracking payments and reporting repairs. DreamHome puts these into one application with separate client and staff responsibilities.
>
> The frontend uses React JSX, Vite and Material UI. The Express API validates requests, checks the user's identity and permissions, and stores data through Mongoose in MongoDB Atlas. The frontend and API are configured for one Vercel deployment.
>
> One interesting part is consistency. Two users should not reserve the same home, and repeated checkout requests should not create multiple leases. The implementation uses conditional database updates, transactions and unique indexes. Approved terms are stored as a versioned snapshot before client acceptance.
>
> Payments are deliberately simulated because this is a personal project. The system demonstrates success, decline and retry flows without collecting card details or real money. API and browser tests cover the main workflows, but production load and commercial readiness have not been established.

## 2. Problem, users and scope

- **Problem:** Listing discovery alone does not manage the subsequent rental lifecycle. Staff also need consistent availability, client records, receipts and repair history.
- **Guests:** Browse available homes, filter listings and register.
- **Clients:** Verify email, sign in, book viewings, apply to rent, accept terms, use demo checkout, inspect their own records and report repairs for a current tenancy.
- **Staff:** Upload house photos, publish authorized owner contacts, confirm signing/key-handover readiness, manage properties and branches, review applications, manage viewings and leases, record external receipts and resolve maintenance requests.
- **Administrators:** Have staff capabilities plus client/staff role management.
- **Scope:** Rental management, not property purchasing, mortgage processing or a landlord marketplace. There is no separate owner role.
- **Data:** The sample catalog contains fictional homes. Stock photography is illustrative, not evidence of actual availability.
- **Origin:** This extends an existing DreamHome repository. The current runtime replaces incomplete React/MySQL pieces with React/Vite, Express and MongoDB. Historical SQL files remain as references; existing SQL records are not automatically migrated.

## 3. Technology choices and tradeoffs

| Technology                                 | Actual responsibility                                   | Interview explanation                                                                                                                           |
| ------------------------------------------ | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| React and JSX                              | Pages, reusable forms, dashboards and interactive state | Components allow repeated UI patterns to be reused; JSX describes UI inside JavaScript. Browsers run the compiled JavaScript, not JSX directly. |
| Vite                                       | Development server and frontend build                   | Separates local development from optimized static production assets.                                                                            |
| Material UI and CSS                        | Inputs, dialogs, tabs, theme and responsive layouts     | Provides consistent interaction patterns, with project-specific layout styling.                                                                 |
| React Router                               | Client-side navigation                                  | Routes between property, authentication and dashboard screens without full-page navigation.                                                     |
| Node.js and Express                        | HTTP API and business workflows                         | JavaScript across both layers simplifies a personal project; Express organizes routes and middleware.                                           |
| MongoDB Atlas                              | Persistent database hosting                             | Documents suit listings and agreement snapshots, while references connect shared entities.                                                      |
| Mongoose                                   | Schemas, queries, references and indexes                | Adds application-level modeling; it does not replace authorization or request validation.                                                       |
| Zod                                        | Incoming request validation                             | Validates IDs, lengths, dates, money and allowed values before business operations.                                                             |
| bcrypt and JWT                             | Password hashing and signed authentication tokens       | Passwords are hashed; signed session tokens identify authenticated users.                                                                       |
| SMTP                                       | Verification email transport                            | Production email depends on an externally configured provider.                                                                                  |
| Vercel                                     | Static frontend and Node.js API function                | One deployment and same-origin API requests simplify configuration.                                                                             |
| Node test runner, Supertest and Playwright | API and browser verification                            | Exercise server behavior and user-visible workflows.                                                                                            |

**Why MongoDB instead of MySQL?**

> MongoDB was selected for this version and supports the document model and Atlas deployment. Referenced collections represent shared entities, while the agreement is embedded as a historical snapshot. SQL would also be a good choice because the domain has strong relationships. MongoDB still requires deliberate indexes, validation and transactions; being a document database does not remove those requirements.

**Why not microservices?** A modular Express application is sufficient for this scope. Microservices would add distributed consistency, deployment and monitoring work without demonstrated benefit. This is a single application, not a microservice architecture.

## 4. Architecture and request lifecycle

```text
Browser
  React pages + auth context + shared API helper
       |
       | same-origin /api request, session cookie
       v
Express application
  configuration / origin checks / security middleware
  authentication -> authorization -> validation -> business rules
       |
       v
Mongoose -> MongoDB Atlas
       |
       +-> SMTP for email verification workflows
```

1. A user submits a form or changes a search filter.
2. The frontend API helper sends a request and handles the JSON response.
3. Protected routes verify the session JWT and load the current user from MongoDB.
4. Role checks decide whether the operation is permitted; ownership filters restrict client data.
5. Zod validates the request. Business rules check availability and valid state transitions.
6. Mongoose executes queries; multi-document consistency-sensitive operations use transactions.
7. The API returns success or a suitable error. React updates the relevant screen or displays feedback.

**Local:** Vite serves the frontend on port 5173 and proxies API requests to the Express server on port 5000.

**Deployed:** Static assets are built into `web-app/client/dist`. `api/index.js` exports the Express app as a Vercel function. `vercel.json` routes API calls and supports direct navigation to SPA pages. MongoDB connections are cached within a warm runtime, with a small pool; this is not one global connection shared across all function instances.

## 5. Repository map: where to explain the code

| Path                                             | What to study                                                    |
| ------------------------------------------------ | ---------------------------------------------------------------- |
| `web-app/client/src/App.jsx`                     | Routing, authentication context and navigation                   |
| `web-app/client/src/api.js`                      | API calls and formatting helpers                                 |
| `web-app/client/src/pages/Properties.jsx`        | Search, details, viewing and application forms                   |
| `web-app/client/src/pages/Dashboard.jsx`         | Role-specific workspace, leases and maintenance                  |
| `web-app/client/src/components/Applications.jsx` | Review, acceptance and simulated checkout dialogs                |
| `web-app/client/src/components/UI.jsx`           | Reusable form and display components                             |
| `web-app/server/app.js`                          | Middleware, route mounting and error handling                    |
| `web-app/server/lib.js`                          | Authentication, ownership, validation, rate limiting and billing |
| `web-app/server/models.js`                       | Collections, references and unique indexes                       |
| `web-app/server/routes/auth.js`                  | Registration, verification and sessions                          |
| `web-app/server/routes/applications.js`          | Application state machine and demo payment transaction           |
| `web-app/server/routes/properties.js`            | Search and listing management                                    |
| `web-app/server/routes/viewings.js`              | Viewing rules and booking consistency                            |
| `web-app/server/routes/rentals.js`               | Manual lease lifecycle and receipts                              |
| `web-app/server/routes/operations.js`            | Summary, users, branches and maintenance                         |
| `web-app/server/config/database.js`              | Connection reuse                                                 |
| `web-app/server/test/`                           | API, billing and concurrency tests                               |
| `scripts/browser-smoke.cjs`                      | Isolated browser walkthrough                                     |
| `docs/README.md`                                 | Full setup and deployment instructions                           |

## 6. Data model and relationships

| Model       | Main purpose                                                            | Relationships                                       |
| ----------- | ----------------------------------------------------------------------- | --------------------------------------------------- |
| User        | Identity, password hash, verification and role                          | Referenced as client, reviewer or recording staff   |
| Branch      | Office information                                                      | Referenced by properties                            |
| Property    | Listing details, rent, availability and archive flag                    | Optional branch; reservation references Application |
| Viewing     | Appointment and status                                                  | Property and client                                 |
| Application | Request, review decision, agreement, acceptance and demo checkout state | Property, client, reviewer and resulting Rental     |
| Rental      | Lease dates, agreed rent, deposit and lifecycle                         | Property, client, staff and optional Application    |
| Payment     | Receipt amount, date, method and reference                              | Rental and recording User                           |
| Maintenance | Repair description, priority, status and resolution                     | Property and reporting client                       |
| Attempt     | Authentication request counters                                         | Has an expiration field with a TTL index            |

- A property can have many historical viewings, applications and rentals, but only one active lease.
- A rental can have multiple payment receipts.
- A client can submit applications to different homes, but only one open application per home.
- `populate()` resolves selected references for API responses; it is not a database foreign-key constraint.
- Referencing avoids duplicating changing identity records. Embedding the approved agreement deliberately preserves the terms the client saw.
- MongoDB references do not automatically enforce relational integrity. Routes enforce related-record checks and lifecycle rules.

**Why archive rather than delete?** Historical leases, receipts and maintenance records should retain meaningful property references. Archival removes a home from active discovery while retaining history. Existing reservations, leases and unresolved operational records constrain archival.

## 7. Complete functional workflows

### Search and discovery

- Show available, non-archived listings with pagination.
- Filter by city, type, bedrooms and budget; support sorting such as price.
- Populate city options from currently available homes, alphabetically, with an All cities option.
- Staff upload a house photo through a file picker with preview and removal. Existing bundled photos and legacy HTTPS image URLs remain supported, with a fallback illustration.
- Property details show staff-supplied owner/authorized contact name, phone and optional email. Missing legacy contacts show an explicit fallback; no owner details are fabricated.
- Validate query inputs and escape user text where used in regular-expression matching.

### Registration and authentication

1. Registration creates a client account with a bcrypt password hash.
2. A verification token is generated; its hash and expiry are stored.
3. Production sends a verification link using SMTP. Local console mode is for development.
4. Verification checks the token, its expiry and single-use lifecycle.
5. A verified user signs in and receives a one-day JWT in an HTTP-only cookie.
6. Subsequent protected requests verify the signature and load the current user.
7. Sign-out clears the browser cookie. There is no implemented per-token revocation list.

### Viewing and staff-created lease

- Viewings use future 30-minute slots, starting on the hour or half-hour, within 90 days.
- Booking assigns the client from the authenticated session.
- Unique indexes prevent conflicting scheduled slots for a property or client.
- Staff can create a lease for a verified client on an available property.
- Lease creation updates availability and cancels outstanding viewings transactionally.
- Staff explicitly close leases to release properties; automatic expiry is not implemented.

### Direct rental application: visit confirmation required before approval

```text
submitted -> approved -> accepted -> paid
    |           |           |
 rejected    withdrawn   withdrawn
    |
  closed

Submitted applications can also be withdrawn.
```

1. Client submits preferred move-in date, occupants and an optional message. Applying itself does not reserve the home or charge anything.
2. Client visits the property and reviews ownership evidence with the owner or authorized representative. In the application dashboard, two explicit confirmations record the visit and document review.
3. The server blocks approval until both confirmations exist. These are applicant assertions; DreamHome does not independently establish ownership or inspect the property.
4. The optional token step is skipped. No token amount, token transfer, token receipt or token-refund flow is implemented.
5. Staff draft/approve dates, monthly rent, deposit, notice days, lock-in months, monthly maintenance charge, annual increase percentage, payment plan/reference and free-text terms. Rejection remains available with a reason.
6. Approval reserves the property and stores a versioned agreement snapshot. It cancels scheduled viewings and rejects competing submitted applications.
7. Client reviews the snapshot, types their full name and explicitly accepts the version.
8. Staff record signing/key-handover readiness with an execution or handover reference. The application must be accepted and have the visit/document confirmations.
9. Client opens demo checkout and confirms that signing and key handover are coordinated with payment. The server requires this acknowledgement and the stored prerequisites.
10. A simulated decline creates no lease or receipt and allows retry. A simulated success transaction creates one demo lease and receipt, marks the application paid and the property rented.
11. Withdrawal before payment releases an existing reservation. Reservations do not automatically time out.

The status sequence remains `submitted -> approved -> accepted -> paid`: verification and handover are timestamped prerequisites, not additional status enum values. A booking through the site's appointment system is optional, but the applicant's physical-visit confirmation is required. The server does not require a completed Viewing record or independently verify the assertion.

This sequence governs the online application checkout. The older staff-created lease and external-receipt workflow remains separate; do not claim that it enforces these application-specific confirmations.

**Important distinction:** `paid` is an application state in this demonstration. It does not mean real funds were collected. The rental and receipt explicitly identify simulation. Typed-name acceptance is a demo workflow, not a claim of a legally binding electronic signature service.

### Maintenance

- A client must have an active lease whose dates include the current time to report a repair for that property.
- Staff can manage requests and move them through pending, in-progress and completed states.
- Resolution text preserves the outcome. Dashboard updates are request/refresh based, not real-time push.

## 8. The strongest technical discussion: concurrency

**What is a race condition?** Two requests read an available home and both try to reserve it before either notices the other. A frontend-disabled button cannot prevent this.

**How is it addressed here?**

- Conditional property updates require the expected availability or matching reservation owner.
- Property revision updates create write contention for coordinated workflows.
- Transactions group related property, application, lease and receipt changes.
- A partial unique index permits only one active rental per property.
- Another partial unique index permits only one open application per property/client pair.
- Viewing indexes protect scheduled slot uniqueness.
- Receipt references are unique; rentals can uniquely reference an application.
- Tests deliberately submit concurrent requests and inspect the resulting database records.

**What happens if checkout is submitted twice?**

> The server first checks the owned application's state. Once paid, it returns the existing rental. During successful fulfillment, the property change, lease, receipt and application update are in one transaction. Concurrent requests conflict and the transaction machinery can retry; the final state prevents a second lease or receipt. This is an idempotent business outcome, not a claim of exactly-once network delivery.

**Why transactions and indexes together?** Transactions prevent partial multi-document state. Indexes enforce uniqueness even when requests overlap. Neither a frontend check nor a simple read-then-write availability check is sufficient.

**Why a replica set?** MongoDB multi-document transactions require a supported replica-set or sharded deployment. Tests use a temporary replica set; a standalone local MongoDB server is insufficient for these workflows.

## 9. Security questions and accurate answers

| Question                                | Answer                                                                                                                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication versus authorization?    | Authentication establishes identity. Authorization determines allowed actions and records. A signed-in client still cannot approve applications or read another client's history. |
| Why hash passwords?                     | A password hash supports verification without storing a recoverable plaintext password. bcrypt is a password-hashing algorithm; hashing is not encryption.                        |
| Is JWT encrypted?                       | No. It is signed to detect tampering. Sensitive secrets should not be placed in its readable payload.                                                                             |
| Why an HTTP-only cookie?                | JavaScript cannot directly read it. Production also uses Secure and SameSite settings. This reduces token theft exposure but does not eliminate XSS or CSRF risk.                 |
| Where is the JWT stored?                | In the session cookie, not localStorage.                                                                                                                                          |
| How are role changes respected?         | Protected requests load the current database user rather than relying only on a role frozen in the JWT.                                                                           |
| How are client records isolated?        | Server-side ownership filters derive the client ID from the session; UI visibility alone is not security.                                                                         |
| How are malicious inputs handled?       | Zod schemas, explicit allowed fields, ID validation, constrained monetary values and escaped search regex input limit invalid or unsafe query construction.                       |
| How are cross-origin writes restricted? | Origin checks enforce the configured application origin, alongside cookie protections. An unmatched preview domain can therefore fail mutations.                                  |
| Is there rate limiting?                 | Authentication routes use shared MongoDB counters: a 15-minute bucket with a limit of 30 requests per derived IP bucket. TTL removes expired documents eventually.                |
| Why store verification token hashes?    | Database access alone should not reveal directly usable verification links. Tokens also expire and are single-use.                                                                |
| Where are secrets?                      | Local ignored server environment files and deployment environment variables. No secret values belong in frontend bundles or this document.                                        |
| Is the app fully secure?                | No blanket claim is justified. It has implemented controls and tests, but no independent penetration-test or comprehensive security-audit result is established.                  |

**JWT limitation:** Clearing a cookie signs that browser out, but an already copied valid token is not individually revoked. A future session store or revocation/version mechanism could address this.

## 10. Billing and payment reasoning

- Currency is USD in the current UI and fixtures. The update does not convert amounts to rupees or impose the example Indian deposit/token ranges.
- Notice, lock-in, maintenance and annual escalation are recorded for review. Maintenance and escalation do not alter the current billing algorithm. Demo checkout charges only the agreed deposit plus first month in its simulated ledger.
- Rent/deposit validation and receipt billing use constrained monetary values. The new maintenance field is a recorded agreement disclosure, not an automatically billed charge.
- Billing converts amounts to integer cents for arithmetic; stored amount fields are numeric, not an assertion that all persistence uses integer cents or Decimal128.
- Monthly installments fall on the lease start-day anniversary. A shorter month clamps the due date to its last day.
- Lease end dates are exclusive.
- Deposit becomes due at the start. Balance equals accrued rent plus due deposit minus recorded payments.
- Example: monthly rent $1,200, deposit $500, two installments due and $1,700 paid gives `$2,400 + $500 - $1,700 = $1,200` outstanding.
- A payment before the start date can display a credit because rent/deposit have not accrued yet.
- Early termination does not automatically prorate already-due installments or process a refund.
- Staff receipts record payments received outside the application. Demo checkout receipts simulate payment and must not be reported as actual revenue.

**How would real payments be added?**

> Replace browser-selected outcomes with a payment-provider integration. Create the checkout session on the server from the approved agreement amount. Verify signed provider webhooks and match the application, amount, currency and payment status. Fulfill idempotently using durable provider identifiers and transactions. Handle retries, abandoned sessions, refunds and reconciliation. The current browser outcome must never be trusted to confirm real payment.

## 11. API discussion

The API is resource-oriented JSON over HTTP. It also uses explicit action endpoints for domain transitions.

| Route group                                   | Responsibility                                      |
| --------------------------------------------- | --------------------------------------------------- |
| `/api/auth`                                   | Registration, verification and authentication       |
| `/api/properties`                             | Listing discovery and staff property management     |
| `/api/viewings`                               | Appointments                                        |
| `/api/rentals`                                | Leases and associated payment operations            |
| `/api/applications`                           | Rental requests                                     |
| `/api/applications/:id/approve`               | Staff approval and reservation                      |
| `/api/applications/:id/accept`                | Version-specific client acceptance                  |
| `/api/applications/:id/simulate-payment`      | Explicit demo outcome                               |
| `/api/applications/:id/withdraw`              | Close an unpaid application and release reservation |
| `/api/maintenance`                            | Repair requests                                     |
| `/api/branches`, `/api/users`, `/api/summary` | Workspace management and counts                     |
| `/api/health`                                 | Service/database health response                    |

- `400`: invalid input; `401`: missing/invalid authentication; `403`: insufficient permission.
- `404`: missing or inaccessible resource where the route uses that behavior.
- `409`: conflict such as duplicate data or invalid current state; `429`: rate limit.
- Central error handling turns validation and database errors into responses rather than requiring each UI to understand raw database exceptions.

## 12. Frontend interview questions

**How is state managed?** React hooks manage component state, shared authentication uses context, and API calls load server state. Redux is not used. Forms track values, submission status and errors; successful mutations refresh affected data.

**Why reusable components?** Shared forms, dialogs and status displays reduce duplicated behavior. Application acceptance and checkout have dedicated components because they have distinct consent and outcome interactions.

**How do you handle failures?** The UI displays server errors and disables controls during relevant submissions. Backend validation remains authoritative. Demo declines are visible and retryable.

**Does a route guard secure the API?** No. It improves navigation experience; server authentication, roles and ownership enforce access.

**Is it responsive?** Layouts support desktop and mobile widths, with scrollable tables and tabs. Browser checks cover selected viewport sizes, not every device or a formal accessibility certification.

**How would you improve state handling at scale?** Consider a server-state library for caching, invalidation and request cancellation when repeated fetching becomes costly. That is a proposed improvement, not an installed feature.

## 13. Testing and evidence

At the image-upload and verification-flow implementation checkpoint (`c6dc321`), `npm test` passed 22 tests including nested cases. The production build and isolated Chrome workflow checks also passed. This is a recorded checkpoint, not a guarantee that every future revision passes.

- API tests cover authentication, email verification, validation, ownership, roles, filters, bookings, leases, receipts, maintenance and billing.
- New tests cover approval blocked before verification, invalid/other-client confirmations, payment blocked before handover, unauthorized handover, invalid image content, staff-only uploads, decoded JPEG retrieval and owner contact persistence.
- Application tests cover duplicate submissions, competing approvals, agreement version/consent, declined payments, repeated successful checkout, withdrawal and archival.
- Browser checks cover search, login, booking, property editing, manual leasing, payment recording, maintenance, image upload and the full visit-confirmation/application/agreement/handover/demo-payment flow.
- Tests use disposable MongoDB replica sets rather than the user's Atlas database.
- Browser checks capture screenshots and inspect mobile overflow.
- Build success establishes that the frontend compiles; it does not prove all runtime behavior.
- No measured throughput, 100-user load result, uptime guarantee, coverage percentage or sub-two-second SLA has been established.

```sh
npm test
npm run build
npm run test:browser
```

**What tests would you add next?** Payment-versus-withdrawal races, delayed acceptance of old agreements, more date boundaries, keyboard accessibility, SMTP failures and representative load testing. Describe these as future coverage rather than existing guarantees.

## 14. Deployment and troubleshooting interview examples

- The repository uses npm workspaces for client/server packages and a shared lockfile.
- Import the repository root for the combined frontend/API deployment.
- Configure the database URI, JWT secret, exact application origin and production SMTP variables server-side.
- Seed the administrator and demo catalog using local administrative configuration; do not publish seed passwords.
- Keep production and preview origins aligned with their configuration; use separate test data when possible.
- Vercel builds the frontend and serves the API function. Durable records live in MongoDB, not process memory.
- Cold starts and database connection limits matter; a small cached connection pool helps but does not remove scaling constraints.
- Check current hosting plans and quotas before commercial use; this document does not guarantee free production capacity.

| Observed issue                   | Explanation and investigation                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Request origin is not allowed    | Compare the browser origin to APP_URL, including protocol and host. Use the intended production domain and redeploy changed configuration. |
| Email delivery is not configured | Inspect SMTP configuration and provider requirements. Production console mail is not a replacement for delivery.                           |
| Database connection failure      | Check URI, credentials, database name, network access and cluster availability without logging secrets.                                    |
| Homepage loads but API fails     | Static assets and backend can fail independently. Check API health, function logs and database connectivity.                               |
| Long deployment-specific URL     | Distinguish a particular deployment URL from the stable production alias; origin checks still apply.                                       |
| Home remains unavailable         | Inspect reserved/rented status. Withdraw an unpaid reservation or explicitly close the active lease through the supported workflow.        |

## 15. HR and behavioral questions

### Why did you choose this project?

> It combines a familiar business problem with frontend, backend and database responsibilities. It goes beyond CRUD because availability, approvals, ownership and payment retries must remain consistent across several steps.

### What was your contribution?

Explain only your actual work. A truthful answer can distinguish selecting requirements, adapting an existing repository, implementing or reviewing code, debugging configuration, testing and deploying. If AI-assisted tools were used, explain their role honestly and demonstrate that you understand the resulting code. Do not present the original repository as entirely authored from scratch.

### What was the hardest technical problem?

> Keeping property availability consistent when requests overlap was a significant design problem. A read-before-write check is vulnerable to races. Conditional updates, transactions and unique indexes protect the final database state, and concurrent API tests exercise those rules.

Use this answer only if you can walk through `routes/applications.js` and the relevant model indexes.

### Describe a deployment problem using STAR

- **Situation:** The deployed frontend loaded, but registration encountered an origin or email-configuration error.
- **Task:** Identify which layer was failing instead of assuming the entire deployment was broken.
- **Action:** Compare the browser origin with APP_URL, inspect API feedback, check backend environment settings and configure SMTP independently.
- **Result:** Describe only the outcome you personally verified. Distinguish frontend loading, successful registration, email delivery and verified login as separate checks.

### What did you learn?

> UI validation improves usability, but correctness must be enforced on the server and database. Deployment settings are part of application behavior. Tests should include concurrent requests and failure paths, not only successful clicks.

### How did you prioritize scope?

> I focused on a complete demonstrable rental lifecycle. Simulated checkout allowed testing acceptance, failure, retry and receipt behavior without collecting funds. Real payment processing, legal agreements and operational automation remain separate future work.

### What would you do differently?

> I would define state transitions and concurrency tests earlier, separate demonstration data clearly from real financial reporting, and add observability and load tests before making scale claims.

### Was this a team project? How long did it take?

Answer with your actual collaboration and timeline. This repository cannot prove team size, hours worked, leadership experience or business impact; do not invent them.

## 16. Limitations and a practical improvement roadmap

**Current limits:**

- Demo payments and agreement acceptance; no real gateway or legally validated contract-signing service.
- No automatic reservation expiry or lease closure, refunds, deposit settlement or daily proration.
- No password recovery, payroll or separate property-owner portal. House-photo uploads exist; private recruitment document scans are now supported separately.
- No independent ownership verification, Aadhaar/biometric signing, e-stamping, legal registration or real token-payment/refund processing.
- Uploaded photos consume Atlas storage; automatic orphan cleanup, upload quotas and dedicated object storage are not implemented.
- Staff access is not restricted by branch.
- Notifications are dashboard based; there is no implemented WebSocket push system.
- Some workspace collections are fetched as lists; large-scale pagination and query tuning would need work.
- No established load-test results, external security audit or full accessibility audit.

**Prioritized next steps:**

1. Improve account recovery, session control, audit trails and operational error monitoring.
2. Add reservation timeouts through a reliable scheduler with guarded state transitions.
3. Paginate large staff lists, inspect query plans and add indexes based on measured queries.
4. Add real payment-provider integration, webhook reconciliation and refund policies when product scope requires it.
5. Separate real and simulated financial reporting; never silently convert demo receipts into real collections.
6. Add branch-specific permissions and owner workflows if required by actual users.
7. Load-test representative searches, approvals and checkout traffic, then make evidence-based capacity decisions.

**How would it support many more users?** Measure first. Review query latency and database indexes, paginate responses, cache safe public data, control connection pools and move slow email work to a reliable job system if needed. Scale database/hosting resources based on bottlenecks. Stateless HTTP handlers help horizontal scaling, but shared database constraints still matter.

## 17. Five-minute interview demonstration

1. Open the property catalog; explain city options, budget filtering and availability.
2. Show staff uploading a sample house photo and entering authorized owner contacts. Sign in as a verified client and apply; demonstrate the visit/document confirmations using a clearly labeled demo scenario.
3. In a separate staff session, show approval blocked until confirmation, then approve with the structured agreement terms.
4. Return to the client, review the snapshot and accept explicitly.
5. Staff confirm signing/key-handover readiness with a reference. Refresh the client application, acknowledge coordination in checkout, simulate a decline and then success, and show the demo lease and receipt.
6. Explain that duplicate checkout cannot create a second lease.
7. Show the route transaction, model indexes and corresponding tests.
8. End with one honest limitation and the next improvement you would prioritize.

Prepare a suitable available home and separate verified demo accounts. Do not display environment files, credentials or personal records. A future-dated lease cannot yet be used to demonstrate tenant maintenance eligibility.

## 18. Final revision checklist

Before an interview, be able to explain without reading:

- The problem, three authenticated roles and one complete rental journey.
- What runs in the browser, API function and database.
- Authentication versus authorization and client ownership checks.
- Why an approved agreement is stored as a snapshot.
- How a transaction and a unique index solve different consistency problems.
- What happens on duplicate submission, payment decline and withdrawal.
- How balance calculation handles deposits, month ends and credits.
- Why demo payments are not real payments.
- Which tests passed and which performance/security claims remain unproven.
- Your actual contribution, use of existing code/tools and strongest learning.

For setup details use [README.md](README.md) and [the full technical guide](docs/README.md). For requirements traceability use [docs/requirements.md](docs/requirements.md). Paths in the repository map are relative to the nested Git repository, `dreamhome-rental-system/`.

## 19. Image uploads: detailed implementation and interview answers

### End-to-end upload pipeline

1. Staff open the property form and choose a JPEG, PNG or WebP file in `components/ImageUpload.jsx`.
2. The browser checks the 1 MB file limit, reads the file as a data URL and posts JSON to `/api/images`. This uses base64 JSON, not multipart form-data or Multer.
3. The shared property form tracks upload activity and prevents Save during upload. It displays a preview after the API returns the stored image URL.
4. The API requires authentication and staff/admin authorization. An ordinary client cannot upload through this endpoint.
5. The image route has a 2 MB JSON parser limit to accommodate base64 overhead. Other JSON APIs retain their 64 KB limit. The image field also has a string-length cap and decoded input size is capped at 1 MB.
6. `sharp` decodes the actual contents and accepts JPEG, PNG or WebP formats with an input limit of 16 million pixels. A filename or claimed MIME type alone is insufficient. SVG is not accepted.
7. The image is auto-oriented, resized inside a 1600 by 1600 box without enlargement and re-encoded as JPEG at quality 80. Original metadata is not retained.
8. A separate `HomeImage` document stores the JPEG Buffer and uploader User reference, with timestamps.
9. The upload returns `/api/images/<id>`. The property stores this path in `imageUrl`; property validation checks that a referenced uploaded image exists.
10. Public image retrieval returns JPEG bytes with a one-day public cache header. Listing queries do not embed the binary payload.

### Why store images in MongoDB?

> For this bounded personal project, MongoDB provides persistent storage without adding a second storage service or credentials. Keeping bytes in a separate collection avoids inflating property-list JSON. It is a convenience tradeoff, not a claim that MongoDB is the best general-purpose image CDN.

### Why not save files inside the deployed project directory?

> Uploaded content needs persistence beyond a function instance or deployment. This implementation writes image data to MongoDB instead of depending on a local runtime folder surviving redeployment.

### What are the costs and limits?

- Base64 increases request size and requires buffering. It is suitable for the deliberately small upload limit, not large videos or galleries.
- Image decoding consumes CPU and memory. Byte and pixel limits constrain accepted inputs but do not amount to a full malicious-content audit.
- Each upload is a separate record. Cancelling a property form, removing its image or replacing it does not delete the old image.
- The Remove photo button clears the property's selected URL; it is not a storage-deletion operation.
- Upload and property save are separate requests. A successful upload followed by a failed save can leave an orphan image.
- There is no dedicated per-user storage quota, orphan collector, malware scanner or image moderation workflow.
- Images are public. This feature must not be presented as secure storage for deeds, identity cards or ownership documents.
- For larger scale, consider object storage, signed uploads, lifecycle cleanup, size variants and a CDN, with database records for ownership and attachment state.

### New files and model

| Location                                        | Responsibility                                                              |
| ----------------------------------------------- | --------------------------------------------------------------------------- |
| `web-app/client/src/components/ImageUpload.jsx` | File selection, client size check, upload progress/error and preview        |
| `web-app/client/src/components/UI.jsx`          | Integrates image fields and blocks Save while uploading                     |
| `web-app/server/routes/images.js`               | Authorization, actual-image decoding, transformation, storage and retrieval |
| `web-app/server/models.js`: HomeImage           | JPEG data Buffer, uploadedBy reference and timestamps                       |
| `web-app/server/app.js`                         | Image-specific body parser and route mounting                               |
| Server dependency `sharp`                       | Image decoding, orientation, resizing and JPEG encoding                     |

## 20. Owner contact details: what they mean

- `Property` now includes `ownerName`, `ownerPhone` and `ownerEmail`.
- The staff property form requests a contact name and phone; email is optional. API fields remain optional for compatibility with older records.
- Phone input is constrained to supported phone characters and length; a populated email must have valid email syntax.
- The property detail view displays the supplied name, a telephone link and an optional email link.
- When no owner name is supplied, it shows an explicit missing-contact message and directs users to the managing branch. Existing demo listings are not assigned invented real contact information.
- Contact data is publicly displayed. Staff should have permission to publish it.
- An owner contact is listing information, not a new authenticated owner account, proof of ownership or branch-specific permission.

**Interview question: Does showing the owner's number prevent fraud?**

> No. It provides a communication path, but the information is staff-supplied and not independently verified. The UI explains that distinction and asks the applicant to visit and review evidence. Confirmation records a claim; it does not prove that the claim is true.

## 21. Verification, agreement and handover: technical detail

### Additional data stored

| Location                   | Fields and meaning                                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| Application                | `visitConfirmedAt`, `ownershipReviewedAt`: applicant confirmation timestamps              |
| Application                | `handoverConfirmedAt`, `handoverConfirmedBy`, `handoverReference`: staff readiness record |
| Agreement snapshot         | `noticeDays`, `lockInMonths`, `maintenanceCharge`, `annualIncreasePercent`, `paymentPlan` |
| Existing acceptance fields | `acceptedAt`, `acceptedName`, matching agreement version                                  |

Notice days are constrained to 0-365, lock-in months to 0-120, annual increase to 0-100 percent, maintenance to a nonnegative bounded number, and payment-plan text is required. These are software input bounds, not statements about legally permitted or recommended rental terms. No standard notice period or annual increase is silently imposed.

### New and changed endpoints

| Request                                       | Caller        | Required conditions / effect                                                                                                                            |
| --------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/images`                            | Staff/admin   | Valid small image; returns stored URL                                                                                                                   |
| `GET /api/images/:id`                         | Public        | Returns JPEG or not-found/invalid-ID response                                                                                                           |
| `POST /api/applications/:id/verification`     | Owning client | Open submitted/approved/accepted application; `visited: true` and `ownershipReviewed: true`                                                             |
| `POST /api/applications/:id/approve`          | Staff/admin   | Submitted application and both stored confirmation timestamps; validates structured terms and reserves home transactionally                             |
| `POST /api/applications/:id/handover`         | Staff/admin   | Accepted application with both confirmations; `ready: true` and a nonempty reference                                                                    |
| `POST /api/applications/:id/simulate-payment` | Owning client | Accepted application, stored verification/handover prerequisites, `confirmSimulation: true` and `signingAndKeysConfirmed: true`; simulated outcome only |

### Why enforce the sequence in the backend?

> Hiding a button only guides normal users. Someone can call an endpoint directly. The server therefore rejects approval without stored visit/document confirmations and rejects new checkout fulfillment without verification and handover readiness. Client acknowledgements are also validated. Authorization determines who can submit each confirmation.

### Are signing, money transfer and keys actually simultaneous?

No. The application records readiness and client acknowledgement of coordination. It cannot physically witness key delivery, execute an agreement or synchronize an external transfer. No real money is moved. Staff handover confirmation is not the same as a legally verified landlord signature.

### Why skip the token step?

The requested order allowed a token to be optional. The implemented path explicitly requires no token. This avoids pretending to support token collection, written financial receipts or refunds. Approval provides the application's reservation behavior without a token payment. UPI/bank-transfer instructions and refundable-token clauses are not implemented payment services.

### What about existing applications?

- Existing unpaid applications can record the new visit/document confirmations. Already accepted ones still require staff handover readiness before new checkout fulfillment.
- Existing agreement snapshots are not silently rewritten; the UI can show missing new fields as not recorded.
- Already-paid requests retain the idempotent existing-rental outcome; the system does not attempt to retroactively collect funds or rerun old verification.
- The new agreement fields are mandatory for new approvals, while historical records remain readable.

### What remains outside billing?

Maintenance charges, lock-in, notice and escalation are visible agreement disclosures. The current ledger still calculates the original monthly rent and deposit rules. It does not automatically apply increases, compute maintenance invoices, enforce lock-in penalties or decide legal consequences. Explain this clearly when demonstrating a nonzero maintenance or escalation term.

## 22. Additional interview practice after the update

**What changed in the product design?**

> The original online flow prioritized convenient application and demo checkout. The revised flow keeps applications online while introducing explicit visit/document checks before approval and signing/key-handover coordination before payment. It separates recorded confirmations from independent verification, and keeps money simulated.

**What was a useful engineering tradeoff?**

> Small normalized images in MongoDB avoided another deployment service. The tradeoff is database storage and orphan management. I would use object storage and attachment lifecycle controls if the volume justified it.

**How did you preserve older data?**

> Existing image URLs remain valid, contact fields are optional at the API layer, old agreement snapshots remain readable, and paid records remain idempotent. New operations enforce the updated prerequisites rather than fabricating historical evidence.

**How did you test the new flow?**

> API tests check rejected bypass attempts, unauthorized actions and invalid image payloads, then verify stored JPEG retrieval and contact persistence. The browser test uploads a photo, confirms the visit, fills agreement terms, accepts, records staff handover readiness and tries decline/retry/success. The recorded checkpoint passed 22 API tests, the production build and browser workflow checks. That does not establish live deployment health or real-world ownership verification.

**What should be improved next?**

> Add image quotas and orphan cleanup, richer audit trails and observability, and stronger evidence workflows if real business requirements justify them. Real signing and payment services would need separate provider integration and review; checkboxes must not be marketed as equivalent to those services.

### Updated interview revision checklist

- Explain the exact sequence from application through confirmations, agreement and handover to simulated payment.
- Distinguish an optional platform viewing appointment from the required applicant visit confirmation.
- Explain why owner contact fields are not an owner login or title-verification system.
- Trace an uploaded file from FileReader through JSON, sharp, HomeImage and the public JPEG endpoint.
- State upload byte/pixel limits, metadata removal and orphan-storage limitations.
- Identify which agreement terms are displayed versus actually used by billing.
- Explain the no-token path and absence of Aadhaar/e-signature/real-payment integrations.
- Distinguish successful local tests and GitHub push from a separately verified production deployment.

## 23. Staff recruitment update (29 November 2026)

## Staff applications and private verification documents

Verified clients can open **Dashboard > staff applications** and request a staff position. They provide a contact phone, address, qualifications/experience, consent to administrator review, and one or two readable document scans. Their verified account email identifies the contact account.

### Applicant and administrator walkthrough

1. Sign in as a verified client and open the staff applications tab.
2. Enter contact details and experience. Upload JPEG, PNG or WebP scans, each at most 1 MB and 16 megapixels. PDF/Word files are not supported. Use qualification or experience evidence and redact unnecessary identity numbers.
3. Submit with consent. One pending application per account is enforced by a partial unique index. Submission does not grant permissions.
4. Administrators open the same tab to see applications, contact details and private document download links. Ordinary staff cannot review other applicants or access their documents.
5. The administrator records verification findings, explicitly confirms document/contact review and approves or rejects. This is manual review, not an automated authenticity check.
6. Approval changes the account to staff and records the decision, reviewer and timestamp in one transaction. Repeated or competing decisions return a conflict after the first decision commits.
7. Rejected applicants can submit a fresh application. Approved users sign out and sign in again to refresh frontend role state; protected APIs load the current database role on each request.

### Permissions and rental history

Approved staff receive the existing property, branch, viewing, application, lease, receipt and maintenance management permissions across all branches. They cannot approve staff applications or manage administrator privileges. This is a role change, not a simultaneous client-and-staff account: existing rental history remains stored, but the workspace changes to staff operations. Pending client-specific rental steps may need attention before promotion because client-only endpoints are no longer available to that account. Administrators should discuss this before approving a current tenant.

The older direct role-edit endpoint still refuses promotion of accounts with client history. The reviewed staff-application route deliberately permits promotion while retaining those records. Neither path deletes rental history. Existing direct admin role management remains available; applications are an additional reviewed route, not a claim that every historical promotion required documents.

### Private storage and API design

`StaffApplication` stores applicant, phone, address, experience, documents, pending/approved/rejected status, review note, reviewer and review timestamp. Documents contain normalized JPEG bytes and submitted display names, and are excluded from normal query results using `select: false`. Files are stored in the application, rather than the public HomeImage collection.

- `GET /api/staff-applications`: administrators see all; other authenticated users see only their own.
- `POST /api/staff-applications`: verified client submission with required consent and one or two documents.
- `GET /api/staff-applications/:id/documents`: authorized document-name/download-link list.
- `GET /api/staff-applications/:id/documents/:index`: applicant or administrator only; attachment download with `private, no-store` caching.
- `POST /api/staff-applications/:id/review`: administrator-only decision, findings and explicit review acknowledgement.

The dedicated request parser allows 4 MB JSON to accommodate two base64 images. Actual file bytes are decoded with sharp, bounded by byte/pixel limits, auto-oriented, resized within 2000 by 2000 and re-encoded as JPEG. Display filenames are not used as filesystem paths or response-header filenames. No document is written to a publicly accessible image URL. No new environment variables or storage-provider account are required.

### Limits and operational considerations

Documents consume Atlas storage and remain after approval/rejection; automated retention/deletion and per-account lifetime quotas are not implemented. Administrators can download copies, which the application cannot subsequently revoke. There is no document authenticity service, background check, malware-scanning service or end-to-end encryption. Application access controls do not substitute for appropriate database access controls and retention policies. No notification email is sent for this workflow; clients refresh their application status.

### Tests and implementation references

The updated checkpoint passes 22 API tests. Recruitment coverage checks unauthenticated requests, consent, invalid image content, duplicate pending applications, applicant isolation, private download authorization/cache headers, admin-only review, rejection/resubmission, competing approvals and effective staff access.

Frontend: `web-app/client/src/components/StaffApplications.jsx`, integrated into `Dashboard.jsx`. Backend: `web-app/server/routes/staff-applications.js`, `models.js` and scoped parser configuration in `app.js`. Browser smoke coverage includes client submission, administrator document-link visibility and approval. The existing rental and image-upload workflows remain covered.

### Interview questions

**Why not reuse the house-image upload endpoint?** House photos are public. Recruitment evidence is private and must require authorization on every retrieval. Separate storage and routes prevent accidentally publishing documents as listing images.

**Can a client become staff by changing the request body?** No. Submission does not accept a role field. Only an administrator can call the review endpoint, and approval updates the applicant role to staff inside the same transaction as the decision.

**Why use a unique index and a transaction?** The index prevents simultaneous pending submissions. The transaction prevents a recorded approval without the role update, or a role update without the corresponding approval record.

**Does approval prove documents are genuine?** No. It records an administrator's manual findings and decision. The implementation does not validate the issuing organization or independently verify identity.

**What happens to an existing client lease?** Its records and references are retained. The account changes role and receives the staff workspace; it is not a dual-role implementation. Existing client-only actions should be considered before promotion.
