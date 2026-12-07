# HouseRefix Website

A responsive React and TypeScript website for HouseReFix cleaning services in Madanapalle. The booking form opens WhatsApp with the customer's booking details prefilled to the HouseReFix business number.

## Local development

For local development:

```sh
npm install
npm run dev
```

When a visitor submits the form, WhatsApp opens to HouseReFix at `+91 9492507909` with the name, contact details, chosen service, date, and notes in a draft message. The visitor must tap **Send** in WhatsApp to deliver it. No SMS API key or backend is required. The number is configured in the `wa.me` link in `src/App.tsx`.

## Checks

```sh
npm run lint
npm run build
```

## Customer login

The **Customer Login** button opens the HouseReFix customer app at `/customer/`. The website build exports the Expo app and includes it in the site's `dist/customer` directory. The web app's static pages are served at clean URLs such as `/customer/login`.

For real customer accounts and bookings, configure `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, and `EXPO_PUBLIC_OWNER_WHATSAPP` in local `.env.local` and in the Vercel project environment. Without Supabase configuration, the app only offers browse and preview modes; preview accounts do not create real bookings.

## Admin login

The admin login is verified by server-side Vercel Functions; credentials are never bundled into the frontend. Before using it locally or deploying:

1. Generate a password hash in an interactive terminal with `node scripts/hash-admin-password.mjs`. Choose a unique password with at least 12 characters; the script does not display or save the password.
2. Set these environment variables in `.env.local` for local development and in the Vercel project settings for deployment:
   - `ADMIN_USERNAME` — the admin username.
   - `ADMIN_PASSWORD_HASH` — the complete value printed by the hash command.
   - `ADMIN_SESSION_SECRET` — a random secret of at least 32 characters. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
3. Restart the local dev server or redeploy after changing environment variables.

The login uses an HTTP-only, same-site session cookie that expires after eight hours. Successful sign-in opens `admin billing page/index.html`; the page checks the server session before showing its billing UI and includes a sign-out action. The build copies this folder into `dist`.

Do not put credentials in source code or commit `.env.local`. The billing calculator runs in the browser; saved bill records are stored in Neon after the database is configured. Its page-level session check is a UI gate, while all bill data operations are authorized by the server.

For production, also configure platform-level rate limiting for `POST /api/admin/login`; serverless instances do not share in-memory rate-limit state.

## Saved bills

Saved bills use Neon Postgres so they persist across browsers and devices. To enable saving:

1. Create a Neon Postgres project and set its connection string as `DATABASE_URL` in local `.env.local` and in Vercel's environment variables. Do not share the connection string in chat or commit it.
2. Run [`db/schema.sql`](./db/schema.sql) once in the Neon SQL editor.
3. Restart local development or redeploy Vercel.

The admin API requires the signed-in session for listing, creating, editing, and permanently deleting bills. Delete requires confirmation and cannot be undone.

## Deploy to Vercel and connect houserefix.in

1. Push this project to a GitHub repository and import that repository in Vercel. Use `npm run build` as the build command and `dist` as the output directory. The build also exports the customer app to `/customer/`.
2. Deploy once to get a working Vercel URL.
3. In Vercel, open the project settings, add `houserefix.in` and `www.houserefix.in` under Domains, and follow the DNS records Vercel displays.
4. At the domain registrar where `houserefix.in` was purchased, add those exact DNS records. Avoid replacing existing mail-related MX/TXT records unless you intend to change email service.
5. Wait for DNS verification and HTTPS certificate provisioning in Vercel. Choose one hostname as primary and redirect the other to it.

Domain registration and DNS changes must be completed by someone with access to the registrar account. Do not share registrar passwords or verification codes in chat.
