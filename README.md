# DreamHome

A complete rental workflow built with **React/JSX, Vite, Material UI, Node.js/Express and MongoDB**, configured for a single Vercel deployment.

- Property search, filters and detail pages
- Verified client accounts and secure role-based access
- Conflict-safe viewing bookings
- Staff property, branch and client management
- Apply to rent without a viewing, staff approval and agreement acceptance
- Simulated checkout for the deposit and first month, demo receipts and balances
- Maintenance requests and responsive dashboards

Read the [full setup, architecture and free deployment guide](docs/README.md) and [requirements mapping](docs/requirements.md).

## Run locally

Install Node.js 24 LTS, create a MongoDB Atlas free cluster, then run from this directory:

```powershell
npm install
Copy-Item web-app/server/.env.example web-app/server/.env
# Fill in MongoDB URI, JWT secret and your chosen administrator credentials.
npm run seed
npm run dev
```

Open http://localhost:5173. Local verification links appear in the API terminal.

```sh
npm test
npm run build
npm run test:browser
```

Browser tests require Google Chrome. Tests use isolated temporary databases.

## Deploy

Follow the [MongoDB Atlas + Vercel steps](docs/README.md#free-deployment-mongodb-atlas--vercel). Import the **repository root**, configure server environment variables and SMTP, then deploy. Pushes to the connected production branch trigger a new Vercel deployment.

Vercel Hobby is for personal, non-commercial projects. Online checkout simulates success or decline; it never charges money or asks for card details. Staff can also record external payment receipts. The original SQL files are historical references and are not used by the running app.

## Apply online and verify before payment

1. Sign in with a verified client account and click **Apply to rent** on an available home. Before staff approval, visit in person and confirm you reviewed ownership evidence.
2. Submit your preferred move-in date, occupants and optional message.
3. Staff open **Dashboard > Applications**, approve the application and set lease dates, rent, deposit and terms. Approval reserves the home and closes competing applications.
4. The client opens **Applications**, reviews the agreement, types their name and accepts the terms.
5. Staff confirm signing/key-handover readiness with an execution reference. Then choose **Pay deposit & first month (demo)** and confirm coordination. Try a simulated decline or successful payment. Success creates one active demo lease and a clearly labeled demo receipt in **Leases & payments**.

No payment-provider account or keys are required. Clients or staff can withdraw unpaid applications to release the home; reservations do not expire automatically. Agreement acceptance and checkout are for demonstration, not real contracts or collections. See the [implementation details](docs/README.md#rental-applications-and-demo-checkout) before adding real payments.

## House photos, owner contacts and verification order

Staff property forms now accept a JPEG, PNG or WebP file (maximum 1 MB and 16 megapixels) instead of asking for an image link. The API decodes, resizes and re-encodes it as JPEG, stripping original metadata, and stores it in MongoDB. No additional storage credentials are required. Existing image URLs remain supported for older records.

Staff enter the owner/authorized contact name, phone and optional email, with permission to publish them. The listing detail page displays these contacts; old listings without contact data show an explicit fallback rather than invented details.

The updated demo order is: apply -> applicant confirms physical visit and ownership-document review -> staff draft/approve terms -> client reviews and accepts -> staff confirm signing/key-handover readiness -> client confirms coordination and simulates balance payment. Approval and checkout enforce these prerequisites on the server. An appointment booked through DreamHome is optional; confirmation of an actual visit is required. These are self-reported checks, not independent title verification.

The optional token is skipped: this project requests no token advance. It does not implement token receipts/refunds, UPI, Aadhaar, biometrics, e-stamping or registration. Currency remains USD for the existing catalog; no rupee conversion or mandatory city-based rent/deposit rules are assumed. Notice, lock-in, maintenance, escalation and payment-plan terms are entered by staff and displayed for review. Maintenance and escalation are agreement disclosures, not automatically applied to the billing ledger. Only deposit and first month's rent are included in demo checkout.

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
