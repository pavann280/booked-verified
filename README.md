# EliteBook Pro · Appointment booking

[Open the booking app](https://verified-booking-buddy.lovable.app) · [Booking queries](src/lib/queries.ts) · [Database migrations](supabase/migrations) · [Slot tests](booking.test.mjs)

A customer can filter providers by category, location and price, choose a time and manage a booking. The important case is when two customers want the same slot at once.

## What happens when two customers click Confirm?

The availability query hides occupied times. Two browsers can still display the same opening before either one submits. A unique database index covers the provider, date and time for every appointment whose status is different from `Cancelled`. The app maps PostgreSQL error `23505` to a prompt to pick another time.

| Action | Expected result |
|---|---|
| Reserve the same slot twice | Only one active reservation succeeds |
| Change the provider, day or time | The new slot can be reserved |
| Cancel a reservation | The slot becomes available again |
| Mark the appointment completed | The original slot stays occupied |

Run `node --test booking.test.mjs` with Node 22.13+ to check these cases without credentials. The tests extract the index from the SQL migration and run it against an in-memory SQLite table. They cover the uniqueness rule. PostgreSQL permissions and live scheduling require a configured Supabase project.

## Try the app

Sign in, browse a provider, and choose an available date and time. Check **My bookings**, cancel the appointment and revisit the same slot. The admin view depends on the role assigned to the account. The deployment link retains the original Booked & Verified name.

## Run locally

The repository includes a Bun lockfile. For the npm path below, use Node.js 22.13 or later in the 22.x line, a new Supabase project and the [Supabase CLI](https://supabase.com/docs/guides/cli). Use the same Supabase project for browser and server settings. Apply the migrations in [supabase/migrations](supabase/migrations) in filename order to the empty project.

```bash
git clone https://github.com/pavann280/booked-verified.git
cd booked-verified
npm install --no-package-lock
npm run dev
```

Before starting the server, provide these variables in your local environment. Keep local credentials out of Git.

| Where | Variables |
|---|---|
| Browser | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
| Server | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` |

Run `npx tsc --noEmit` and `npm run build` to check types and the production bundle.

Configure sign-in redirects in Supabase Auth. To verify the full booking flow, open the same slot in two separate signed-in sessions before submitting. Check that the second customer gets a conflict message and that only one active appointment remains.

Built with React, TanStack Query, TypeScript, Supabase and Lovable.
