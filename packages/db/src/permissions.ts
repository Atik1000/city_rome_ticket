// Admin scopes: what each admin account may do per topic. Shared by the admin
// API (enforcement) and the dashboard (hiding what an admin cannot use).

export const SCOPE_TOPICS = ["tours", "bookings", "contacts", "notices", "blogs"] as const;
export type ScopeTopic = (typeof SCOPE_TOPICS)[number];

export const SCOPE_ACTIONS = ["read", "write", "delete"] as const;
export type ScopeAction = (typeof SCOPE_ACTIONS)[number];

export type Scopes = Record<ScopeTopic, ScopeAction[]>;

export const SCOPE_TOPIC_LABELS: Record<ScopeTopic, string> = {
  tours: "Tours",
  bookings: "Bookings",
  contacts: "Contact Request",
  notices: "Notices",
  blogs: "Blogs",
};

const build = (actions: readonly ScopeAction[]): Scopes =>
  Object.fromEntries(SCOPE_TOPICS.map((t) => [t, [...actions]])) as Scopes;

/** What a newly added admin gets unless changed: Read + Write everywhere. */
export const defaultScopes = (): Scopes => build(["read", "write"]);
export const fullScopes = (): Scopes => build(SCOPE_ACTIONS);

/** Keep only known topics and actions; anything else is dropped. */
export function normalizeScopes(input: unknown): Scopes {
  const out = build([]);
  if (!input || typeof input !== "object") return out;
  for (const topic of SCOPE_TOPICS) {
    const raw = (input as Record<string, unknown>)[topic];
    if (!Array.isArray(raw)) continue;
    out[topic] = SCOPE_ACTIONS.filter((a) => raw.includes(a));
  }
  return out;
}

type ScopedUser = { role: string; scopes?: string | null };

/** Owner accounts (no stored scopes) can do everything, including managing admins. */
export function hasFullAccess(user: ScopedUser): boolean {
  return user.role === "admin" && (user.scopes === null || user.scopes === undefined);
}

export function scopesOf(user: ScopedUser): Scopes {
  if (user.role !== "admin" && user.role !== "moderator") return build([]);
  if (user.scopes === null || user.scopes === undefined) return fullScopes();
  try {
    return normalizeScopes(JSON.parse(user.scopes));
  } catch {
    return build([]);
  }
}

export function can(user: ScopedUser, topic: ScopeTopic, action: ScopeAction): boolean {
  return scopesOf(user)[topic].includes(action);
}
