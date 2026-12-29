import { afterEach, describe, expect, it } from "vitest";
import { getConfiguredAdminEmails, isAdminUser } from "@/lib/auth/admin";
import { getPreviewAdminDashboardData } from "@/lib/data/admin-queries";
import { adminUserActionSchema } from "@/lib/validation/schemas";

describe("Admin authorization & configuration", () => {
  const originalEnv = process.env.LINGORA_ADMIN_EMAILS;

  afterEach(() => {
    process.env.LINGORA_ADMIN_EMAILS = originalEnv;
  });

  it("parses LINGORA_ADMIN_EMAILS case-insensitively", () => {
    process.env.LINGORA_ADMIN_EMAILS = " Admin@Lingora.com , owner@lingora.com ";
    expect(getConfiguredAdminEmails()).toEqual([
      "admin@lingora.com",
      "owner@lingora.com",
    ]);
  });

  it("grants admin access to app_metadata.role=admin or allowlisted email", () => {
    process.env.LINGORA_ADMIN_EMAILS = "owner@lingora.com";

    expect(
      isAdminUser({ email: "owner@lingora.com", app_metadata: {} })
    ).toBe(true);
    expect(
      isAdminUser({ email: "OWNER@LINGORA.COM", app_metadata: {} })
    ).toBe(true);
    expect(
      isAdminUser({
        email: "anyone@example.com",
        app_metadata: { role: "admin" },
      })
    ).toBe(true);

    expect(
      isAdminUser({ email: "learner@example.com", app_metadata: {} })
    ).toBe(false);
    expect(isAdminUser(null)).toBe(false);
  });
});

describe("Admin Zod validation & preview data", () => {
  it("validates all supported admin user actions", () => {
    expect(adminUserActionSchema.safeParse({ action: "suspend" }).success).toBe(
      true
    );
    expect(
      adminUserActionSchema.safeParse({ action: "unsuspend" }).success
    ).toBe(true);
    expect(
      adminUserActionSchema.safeParse({ action: "set_role", role: "admin" })
        .success
    ).toBe(true);
    expect(
      adminUserActionSchema.safeParse({
        action: "update_level",
        proficiencyLevel: "upper_intermediate",
      }).success
    ).toBe(true);
    expect(
      adminUserActionSchema.safeParse({ action: "clear_history" }).success
    ).toBe(true);

    // Rejects invalid actions/roles
    expect(
      adminUserActionSchema.safeParse({ action: "set_role", role: "supergod" })
        .success
    ).toBe(false);
    expect(
      adminUserActionSchema.safeParse({ action: "drop_database" }).success
    ).toBe(false);
  });

  it("returns consistent preview dashboard stats matching user counts", () => {
    const data = getPreviewAdminDashboardData();
    expect(data.users.length).toBe(data.stats.totalUsers);
    expect(data.stats.activeUsers + data.stats.suspendedUsers).toBe(
      data.stats.totalUsers
    );
    expect(data.stats.dailyActivity).toHaveLength(7);
    expect(data.stats.growthSeries["7D"].length).toBeGreaterThan(0);
    expect(data.stats.growthSeries["30D"].length).toBeGreaterThan(0);
    expect(data.stats.growthSeries["90D"].length).toBeGreaterThan(0);
    expect(data.stats.growthSeries["1Y"].length).toBeGreaterThan(0);
    const totalSkillPct = data.stats.skillsBreakdown.reduce(
      (sum, slice) => sum + slice.percent,
      0
    );
    expect(totalSkillPct).toBe(100);
    expect(data.stats.recentActivity.length).toBeGreaterThan(0);
    expect(data.stats.recentSessions.length).toBeGreaterThan(0);
  });
});
