# HouseReFix mobile

Cross-platform Expo app for home-service booking, cash payments, customer booking status, and an owner dashboard.

## Run frontend and backend locally

The Expo app, Supabase database schema, auth settings, and migrations are all in this repository. Local Supabase requires Docker Desktop.

1. Install Node.js and Docker Desktop, then start Docker Desktop.
2. Install project dependencies with `npm install`.
3. Start the local backend with `npm run supabase:start`. Supabase CLI starts the local database, Auth, API, Studio, and email test inbox.
4. Copy `.env.example` to `.env`. Run `npm run supabase:status` and copy the local API URL and anon key into `.env`. Set `EXPO_PUBLIC_OWNER_WHATSAPP` to the owner's WhatsApp number in international format, digits only (for example `919876543210`).
5. Apply the database migrations with `npm run supabase:reset`.
6. Start the app with `npm start` and open the web preview or run it on a simulator.

The local Supabase Studio is available at `http://127.0.0.1:54323`. Local signups do not need email confirmation. To stop the backend, run `npm run supabase:stop`.

For the Android emulator, use `http://10.0.2.2:54321` as the Supabase API URL. For testing on a physical phone, use your computer's LAN IP instead of `127.0.0.1` and allow the local Supabase ports through your firewall. The local database runs on the developer's computer and is not shared with other devices or customers. To go live, link the same migrations to a hosted Supabase project and deploy them with `npx supabase db push`.

The Supabase anon key is intended for client apps. Never put a service-role key in the mobile app or a `EXPO_PUBLIC_` variable. Row-level security in the migrations protects customer and staff data.

## Explore the frontend before backend setup

When Supabase is not configured, use **Sign in** and select a preview account to explore the app. Preview mode uses clearly marked, in-memory sample data: try the customer booking flow, then exit and open the owner preview to review and update sample requests. These changes do not contact a real professional or persist after the app restarts.

## Customer sign-in before booking

Visitors may browse the service list without signing in. Selecting a service opens a sign-in gate; customers must sign in or create an account before choosing an appointment slot or submitting a booking. After successful authentication, the app returns to the selected service booking form. The customer bookings screen also requires sign-in. Preview accounts are clearly marked and only create local sample data.

## Customer and owner access

Customers can create accounts in the app. To give an account owner access, find the user's UUID in Supabase Authentication and run:

```sql
update public.profiles
set role = 'owner'
where id = 'AUTH_USER_UUID';
```

Superadmin accounts can be granted with `role = 'superadmin'`. Roles are not accepted from public signup metadata. Apply role changes through the local Studio SQL editor during development or the hosted Supabase SQL editor for production.

## WhatsApp handoff

After a booking is saved, the app opens WhatsApp with a prefilled booking summary addressed to the configured owner number. The customer must tap **Send** in WhatsApp. This is not an automated WhatsApp message; automatic delivery requires the WhatsApp Business Cloud API and a trusted server-side integration.

## Booking behavior

Bookings use one-hour appointment windows shown as local device time. Customers pay the service professional in cash after the work is complete. Staff can confirm, decline, or advance a booking's status in the owner dashboard.
