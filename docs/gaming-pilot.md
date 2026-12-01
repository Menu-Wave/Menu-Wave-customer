# Customer gaming pilot

## Baseline and rollback target

The live alias `menu-wave-customer.vercel.app` resolved to Vercel deployment `dpl_4dc51zeasUAj5zNMAzuwRAnhhG39`, a READY production deployment from Customer `main` at `6587d6469d698eabc5155a82d8bbce7d942eff6a`. GitHub reported the same branch head. Vercel listed this deployment as a rollback candidate. [Vercel deployment](https://vercel.com/eradela/menu-wave-customer/4dc51zeasUAj5zNMAzuwRAnhhG39)

## Tester access

The Customer server handles the separate `/_menu-wave/pilot/` path. The host and local server switch must both match, and a reachable Global Config item must explicitly enable gaming. If any prerequisite is missing, the gate returns 404. No restaurant links or menu controls point to the pilot. Normal pages make no request to check for gaming.

Use a dedicated Global Config store and its scoped read token. The store needs one `gamingPilot` item with an `enabled` boolean and a `testers` array. Each tester has an opaque `id`, a lowercase SHA-256 hex `digest` of `id:password`, and an `expiresAt` Unix timestamp in milliseconds. Passwords must be 32 random bytes encoded as unpadded base64url, giving 43 characters. Share each password with its tester through the existing secure credential-sharing channel. Keep plaintext passwords out of source, configuration records, and logs. Keep the initial item disabled.

The Customer deployment reads these server-only environment variables. Leave them unset before approval.

| Variable | Purpose |
| --- | --- |
| `GAMING_PILOT_ENABLED` | Explicit deployment-level permit. Anything other than `true` denies access. |
| `GAMING_PILOT_HOSTNAME` | Exact approved HTTPS hostname. |
| `GAMING_PILOT_CONFIG_ID` | Dedicated Global Config store ID. |
| `GAMING_PILOT_CONFIG_READ_TOKEN` | Dedicated read-only store token. |

A tester enters their ID and password in the browser’s HTTPS authentication prompt. The gate checks access on each HTML, asset and status request, including direct chunk requests. Protected responses use `private, no-store`. Each tester can be revoked independently. The app has a synthetic-data banner and a separate browser storage namespace. The embedded bundle is from standalone commit `a5fbbb520fa8c2c59d25ff1cb7004632235d4771`. It has no menu, order, payment, or Supabase code and loads its game components on demand.

## Disable and restore

1. Disable the `gamingPilot` item in Global Config. New requests are denied as soon as the updated config is visible to the runtime. Expect a visible open tab to close within its next 10-second heartbeat plus the request timeout. A background tab also checks when it becomes visible. Configuration outages and invalid responses close access. Measure hosted propagation and session closure during a protected rehearsal. Already delivered synthetic content cannot be recalled.
2. If the gate fails or the Customer app regresses, open the recorded READY deployment in Vercel and use **Instant Rollback**. Verify the live aliases resolve to the recorded deployment ID again. Customer `main` stays at its Git revision until the suspect change is separately reverted. Keep the pilot disabled and verify Vercel’s auto-assignment state before accepting further production releases.
3. Smoke-test menu loading, cart, checkout, order tracking and Call a Waiter using authorized test data. Verify direct pilot HTML and asset requests deny access. Record the restored alias and deployment. The rollback target and candidacy were verified read-only. A live rollback was not executed.

## Local verification

- Built the baseline and the branch with the Vercel Nitro preset. The Customer static outputs matched byte for byte, including all normal route JavaScript and CSS. The pilot bundle is only in the server function output and its module loads after authorization.
- Ran the 17 upstream game tests and three access tests. The access tests check the default-off path, unapproved host, plaintext HTTP, missing credentials, valid credentials, expiration, revocation, bad digest, direct asset access, disabled config and config failure.
- Exercised menu loading, cart quantity, checkout request, tracking status and Call a Waiter on both built versions with synthetic intercepted responses. The requests and outcomes matched. No production backend requests were sent, and the normal flows made no pilot or Global Config requests.
- Exercised the real built gate locally over HTTPS with a simulated Global Config response. Anonymous pilot HTML returned 401 with no content after the switch was enabled. Anonymous assets returned 404. The authorized client loaded Word Kitchen. Flipping the simulated switch off denied new requests and unmounted the running game on heartbeat.

- All six games passed touch interactions in Chromium at 320, 360, 390, and 430 CSS pixels. Tests covered layout, pause/resume, terminal states, restart and visit reset, and restricted requests to the pilot path.
- The uncompressed server function grew by about 506 KiB. The pilot is packaged separately within that function and does not add bytes to ordinary Customer client assets.

Hosted tester access, Global Config propagation, production latency, physical low-end Android performance, and rollback execution remain unverified. Rehearse these in a protected test deployment before enabling the pilot. Production and the standalone project were left untouched.
