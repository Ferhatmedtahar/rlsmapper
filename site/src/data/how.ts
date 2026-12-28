export const DANGER = {
  muted: "Your publishable key is public.",
  bright: "RLS is the lock.",
  body: [
    "The publishable key ships in your JavaScript bundle, so anyone can copy it and query your tables straight from a terminal, without your app. Row level security decides which rows each caller gets back.",
    "The secret key skips RLS on purpose, for crons, webhooks and admin work. So every route that uses it has to check the caller itself. Miss that check once and the route hands out other people's data.",
  ],
  attacks: [
    {
      label: "A table with RLS turned off",
      file: "terminal",
      lang: "bash",
      code: `# The key is copied from your site's JavaScript.
curl "https://<project>.supabase.co/rest/v1/payments?select=*" \\
  -H "apikey: <publishable key>"

# Response: every payment of every user.`,
    },
    {
      label: "A route that uses the secret key and skips the check",
      file: "app/api/bookings/[id]/route.ts",
      lang: "ts",
      code: `const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  // No getUser() here, so anyone can read any booking by changing the id.
  const { data } = await admin.from("bookings").select("*").eq("id", params.id);
  return Response.json(data);
}`,
    },
  ],
};

export const STEPS = [
  {
    icon: "database",
    title: "Reads your schema",
    body: "Replays your supabase/migrations in a throwaway Postgres in memory, or reads your live database read-only with rlsmapper pull. It learns which tables have RLS, what each policy allows and which functions skip it.",
  },
  {
    icon: "code",
    title: "Maps your code",
    body: "Reads your code as text and never runs it. It finds every route handler, server action, pages/api route and edge function, and follows each Supabase query through your own helpers and @/ imports.",
  },
  {
    icon: "gauge",
    title: "Checks and scores",
    body: "Each finding says what's wrong in plain words, where it is and how to fix it. Your project gets a score out of 100, and the hook or CI can stop a change that adds a new hole.",
  },
];

export const LIMITS = [
  "Admin routes are checked for a role, using the role names and folders in your config. A role check it can't read is reported as worth a look.",
  "Auth helpers that come from an npm package aren't followed. Add their names to guards in rlsmapper.config.json.",
  "A check that lives only in middleware.ts counts as worth a look, not as a pass.",
  "It finds likely holes. It doesn't prove a route is safe, so treat a clean score as a good sign, not a guarantee.",
];
