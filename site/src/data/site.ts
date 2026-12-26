export const SITE = {
  name: "rlsmapper",
  title: "rlsmapper: find Next.js endpoints that bypass Supabase RLS",
  description:
    "A free, open-source CLI that maps every Next.js endpoint and edge function that uses the Supabase secret key, and flags the ones that skip the user check.",
  repo: "https://github.com/Ferhatmedtahar/rlsmapper",
  command: "npx rlsmapper scan",
};

export const NAV = [
  { label: "Rules", href: "#rules" },
  { label: "Where it runs", href: "#integrations" },
  { label: "GitHub", href: SITE.repo },
];
