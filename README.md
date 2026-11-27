# CodeBridge

CodeBridge is a React/Vite coding-learning app with student accounts, a separate parent portal, course enrollment, lesson progress, and optional subject-specific tutoring.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Create a Supabase project and set `VITE_SUPABASE_URL` to its full `https://...supabase.co` URL and `VITE_SUPABASE_ANON_KEY` to its public anon/publishable key in `.env.local`.
4. Apply the SQL migrations in `supabase/migrations/` in filename order in the Supabase SQL Editor (or run them with the Supabase CLI).
5. In Supabase Authentication settings, enable email/password sign-in and set the local Site URL and redirect URLs.
6. Start the app with `npm run dev`.

Only the Supabase project URL and public anon/publishable key belong in the Vite environment. Never put a Supabase service-role key or payment secret in a `VITE_` variable or browser code.
If the sign-in page reports missing or invalid Supabase settings, correct `.env.local` and restart the Vite development server.

## Accounts and linked progress

Students, parents, and teachers register using the account-type selector. The account role is stored in `profiles` by a database trigger and is read after Supabase authentication. Routes check the authenticated account role, while row-level security policies control access to records.

To link accounts:

1. The student signs in and generates a one-time code from the learning dashboard.
2. The student shares the code directly with their parent. It expires after 30 minutes.
3. The parent signs in at `/parent-login`, enters the code, and sees only linked student progress.

The database hashes and consumes link codes, and the parent-progress tables allow reads only to the student or linked parent. This is a client application backed by Supabase; keep RLS enabled and never expose a service-role key.

Teachers can generate a one-time class invite from `/teachers`. A student enters that code from their learning dashboard to join the teacher's roster. Teacher access to student profiles, progress, and enrollments is limited by row-level security to students who explicitly joined that teacher's class. Invite codes expire after 30 minutes and can be used once.

## Persisted data

- Profiles and roles are attached to Supabase Auth identities.
- Student progress and course enrollments are stored in Supabase.
- Parents may read progress only for linked students.
- Teachers may read progress only for students who joined their roster with an invite code.
- Students, their linked parents, and roster teachers can view confirmed tutoring sessions in the shared dashboard calendar.
- Direct messages are available between teachers and their linked students, and between teachers and parents linked to those same students.
- Tutoring bookings are stored with database uniqueness constraints for student and tutor time slots. The booking RPC checks tutor availability and raises a conflict if a slot is already taken.

## Payments

Checkout currently remains a **demo only**: no charge is made. Do not collect or accept real payment credentials through this page. To enable real payments, connect a hosted checkout provider (for example, Stripe Checkout) through a server-side/Supabase Edge Function and confirm enrollments/bookings only from a verified payment webhook. Provider credentials and deployment setup are required before this can be activated.

## Validation

- `npm run build`
- `npm run lint`
