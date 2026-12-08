import { describe, expect, it } from "vitest";
import { can, roles, type Permission, type Role } from "./permissions";

const allowed: Record<Permission, Role[]> = {
  "events:view": ["owner", "manager", "finance", "door_staff", "volunteer"],
  "events:edit": ["owner", "manager"],
  "events:delete": ["owner"],
  "orders:view": ["owner", "finance"],
  "attendees:check-in": ["owner", "manager", "door_staff"],
  "organization:edit": ["owner"],
  "members:manage": ["owner"],
};

describe("can", () => {
  for (const [permission, who] of Object.entries(allowed) as [Permission, Role[]][]) {
    it(`${permission} is limited to ${who.join(", ")}`, () => {
      expect(roles.filter((role) => can(role, permission))).toEqual(who);
    });
  }
});
