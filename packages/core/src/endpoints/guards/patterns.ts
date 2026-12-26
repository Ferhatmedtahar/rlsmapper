export const USER_GETTERS = ["getUser", "getClaims"];
export const SESSION_GETTERS = ["getSession"];
export const NEXT_EXITS = ["redirect", "permanentRedirect", "notFound", "unauthorized", "forbidden"];
export const WEBHOOK_VERIFIERS = ["constructEvent", "constructEventAsync", "verifyWebhook", "verifySignature"];
export const SECRET_COMPARE = /process\.env\.\w*(SECRET|TOKEN)\w*|Deno\.env\.get\(\s*['"]\w*(SECRET|TOKEN)\w*['"]\s*\)/;
export const HEADER_READ = /headers|authorization/i;
