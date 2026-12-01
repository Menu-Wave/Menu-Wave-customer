# Synthetic Customer rehearsal

This branch starts at `5e2f4a2`. It is for the isolated rehearsal only. Keep it separate from the Customer production merge and the original integration branch.

## Boundaries

- Automatic Git deployment is disabled. Deploy this branch by exact revision to a separate, Vercel Authentication-protected preview project with no production Git binding or environment variables.
- The server returns 404 until `CUSTOMER_REHEARSAL=synthetic-only`. The one restaurant is `/synthetic-menu?table=4`. Menu, checkout, tracking and waiter requests use local synthetic fixtures. Fixture responses keep no persistent order data and do not trigger payments or staff notifications.
- Customer HTML permits only same-origin browser connections. The pilot CSP allows only the exact same-origin access-status endpoint. Game files stay inside the gated server function. The build fails if its output includes a Supabase host or key pattern.
- The only application server network client is the existing pilot config reader. It can reach the fixed Vercel Global Config origin and rejects redirects. Fixture handlers have no network client.
- Keep the config item disabled for the first preview build. Follow the [pilot runbook](gaming-pilot.md) for the dedicated read-only config token and exact allowed hostname. Use only an included or free allocation. Verify the Vercel login challenge and the app's default-off 404 before enabling any tester.
- For phone access, have the tester generate a random 32-byte password encoded as 43 base64url characters in a trusted local environment, save it in their password manager, and submit only the tester ID and lowercase SHA-256 digest of `id:password` to the operator. Add an expiration to that tester record. The tester signs in to Vercel first and then enters their own password at the pilot prompt. The plaintext password stays with the tester.

## Verification so far

- Vercel-format build and 23 automated tests passed. Build scan found no Supabase host or key.
- A local HTTPS browser loaded the actual built rehearsal, exercised menu, cart, checkout, tracking and Call a Waiter end to end, and observed zero external requests. The harness blocked server egress and substituted a response only for the Vercel config read.
- All six games passed touch interaction checks at 320, 360, 390 and 430 CSS pixels through the built HTTPS harness.
- Default-off and missing rehearsal configuration denied access. An authorized tester could load the pilot. Missing, incorrect, expired and revoked credentials were rejected. Direct unauthenticated game assets returned 404.
- Two local HTTPS origins using the same simulated runtime switch denied subsequent status requests after disable. Open pages closed 9.4 and 10.4 seconds after the switch. This is a local heartbeat measurement. Hosted multi-instance propagation has not been measured.
- One local loopback run showed the menu at 544 ms and Word Kitchen ready at 827 ms. These are individual observations rather than hosted performance benchmarks. The raw static Customer build measured about 975 KiB against a 1,184 KiB baseline, and the pilot assets measured about 375 KiB.

## Hosted blocker

Vercel rejected project creation with HTTP 403 on `POST /v11/projects` in the intended team. No separate project, config store or deployment was created. Direct CLI access is unavailable in the Cloud runtime. A team member with the necessary permissions can create an empty protected preview project or enable project-creation access for the connection. Use only permissions for the separate rehearsal project and its dedicated switch store.

The live alias still resolves to `dpl_4dc51zeasUAj5zNMAzuwRAnhhG39` at `6587d64`. No production database, Vercel settings, payment workflow, or Customer main branch was changed.
