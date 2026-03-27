# Parallel Play Live Testing

Parallel Play now supports two modes:

- Local fallback: current single-browser demo with persona switching.
- Live mode: real multi-device sync through Supabase.

Live mode automatically turns on when both of these env vars are present:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

## 1. Create a Supabase project

1. Create a new project in Supabase.
2. In `Authentication -> Providers`, enable `Anonymous Sign-Ins`.
3. Copy the project URL and anon key into `.env.local` using [.env.example](./.env.example).

## 2. Create the database + storage

1. Open the Supabase SQL editor.
2. Run [supabase/schema.sql](./supabase/schema.sql).
3. Confirm the tables exist:
   - `couples`
   - `couple_members`
   - `daily_prompt_sets`
   - `prompt_instances`
   - `responses`
   - `custom_prompts`
4. Confirm the storage buckets exist:
   - `parallel-play-photos`
   - `parallel-play-voice`

## 3. Run locally in live mode

```bash
npm install
npm run dev
```

Then open the app in two separate browsers or devices:

1. Person A opens the app and chooses `Create a couple`.
2. Person A finishes onboarding and copies the invite link or invite code from Home or Settings.
3. Person B opens the invite link or goes to onboarding and chooses `Join with code`.
4. Once Person B joins, both devices will share:
   - the same daily prompts
   - the same response state
   - the same reveal unlocks
   - the same custom prompt queue
   - the same weekly recap inputs

## 4. Deploy for real device testing

### Vercel

1. Push the repo to GitHub.
2. Import the repo into Vercel.
3. Add the same env vars in the Vercel project settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy.

After deploy, both people can use the Vercel URL on their own phones.

## 5. What changed in the app

- Onboarding now supports both `Create a couple` and `Join with code`.
- Live mode uses anonymous Supabase auth for low-friction MVP testing.
- Home surfaces an invite code and share link.
- Settings now shows live sync status and lets you copy the pairing info again.
- Photo and voice uploads move into Supabase Storage when live mode is enabled.
- Realtime subscriptions refresh prompts, responses, reactions, and pairing state across devices.

## 6. Important MVP notes

- Without Supabase env vars, the app intentionally stays in local demo mode.
- Live mode is meant for MVP testing, not production-hard security.
- Storage buckets are configured as public for fast media previews in the MVP.
- If you want stricter privacy later, the next pass should replace public media URLs with signed URLs and move invite resolution into a tighter RPC flow.
