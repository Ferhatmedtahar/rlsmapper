export const DANGER = {
  title: "Your publishable key is public. RLS is the lock.",
  body: [
    "The publishable key ships in your JavaScript bundle, so anyone can copy it and query your tables straight from a terminal, without your app. Row level security decides which rows each caller gets back.",
    "The secret key skips RLS on purpose, for crons, webhooks and admin work. So every route that uses it has to check the caller itself. Miss that check once and the route hands out other people's data.",
  ],
  attacks: [
    {
      label: "A table with RLS off",
      code: `curl "https://<project>.supabase.co/rest/v1/payments?select=*" \\
  -H "apikey: <key copied from your site>"

# every row of every user`,
    },
    {
      label: "A route that uses the secret key and skips the check",
      code: `// app/api/bookings/[id]/route.ts
export async function GET(_req, { params }) {
  const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  return Response.json(await db.from("bookings").select("*").eq("id", params.id));
}

# anyone can read any booking by changing the id`,
    },
  ],
};

export const STEPS = [
  {
    title: "Reads your schema",
    body: "It replays your supabase/migrations in a throwaway Postgres in memory, or reads your live database read-only with rlsmapper pull. It learns which tables have RLS, what each policy allows and which functions skip it. It never writes to your database.",
  },
  {
    title: "Maps your code",
    body: "It reads your code as text and never runs it. It finds every route handler, server action, pages/api route and edge function, then follows each Supabase query: which key, which table, and whether the user is checked before it. It follows your own helpers, like requireUser(), across files and @/ imports.",
  },
  {
    title: "Checks and scores",
    body: "Each finding says what's wrong in plain words, where it is and how to fix it. The project gets a score out of 100, and the hook or the GitHub Action can stop a commit or a pull request that adds a new hole.",
  },
];

export const LIMITS = [
  "It checks that a signed-in user is there, not that the user is an admin.",
  "Auth helpers that come from an npm package aren't followed. Add their names to guards in rlsmapper.config.json.",
  "A check that lives only in middleware.ts counts as worth a look, not as a pass.",
  "It finds likely holes. It doesn't prove a route is safe, so treat a clean score as a good sign, not a guarantee.",
];
