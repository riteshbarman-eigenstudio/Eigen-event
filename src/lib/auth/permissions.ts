import type { TeamMember } from "@/types";

// What each role may do. The UI uses this to hide controls; the database enforces
// the same rules with row-level security (supabase/migrations).

export const roles = ["owner", "manager", "finance", "door_staff", "volunteer"] as const;
export type Role = (typeof roles)[number];

export const roleLabels: Record<Role, TeamMember["role"]> = {
  owner: "Owner",
  manager: "Manager",
  finance: "Finance",
  door_staff: "Door staff",
  volunteer: "Volunteer",
};

const rules = {
  "events:view": roles,
  "events:edit": ["owner", "manager"],
  "events:delete": ["owner"],
  "orders:view": ["owner", "manager", "finance"],
  "orders:cancel": ["owner", "manager"],
  "orders:mark-paid": ["owner", "manager", "finance", "door_staff"],
  "orders:undo-paid": ["owner", "finance"],
  "attendees:import": ["owner", "manager"],
  "attendees:check-in": ["owner", "manager", "door_staff"],
  "organization:edit": ["owner"],
  "members:manage": ["owner"],
} satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof rules;

export function can(role: Role, permission: Permission) {
  return (rules[permission] as readonly Role[]).includes(role);
}
