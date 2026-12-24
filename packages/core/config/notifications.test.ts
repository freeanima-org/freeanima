import { afterEach, describe, expect, it } from "bun:test";

import {
  isActiveNotificationSourceEnabled,
  isNotificationSourceEnabled,
  resolveNotificationRecipients,
} from "./notifications.ts";
import {
  bindResolvedWorldContext,
  resetResolvedWorldContextForTest,
} from "./resolved-world-context.ts";
import { bindActiveRuntimeConfig, Config, resetActiveConfigForTest } from "./config-store.ts";
import { parseRuntimeConfig } from "./schemas/runtime-config.ts";
import type { RuntimeConfig } from "./schemas/runtime-config.ts";

describe("resolveNotificationRecipients", () => {
  afterEach(() => {
    resetResolvedWorldContextForTest();
  });

  it("uses ResolvedWorldContext when bound", () => {
    bindResolvedWorldContext({
      user_subject_id: 10,
      agent_subject_id: 20,
      user_world_id: 11,
      agent_world_id: 21,
      default_chat_agent_subject_id: 20,
      default_chat_agent_world_id: 200,
      commons_world_id: 30,
    });
    const config = {
      connections: {},
    } as RuntimeConfig;

    expect(resolveNotificationRecipients(config)).toEqual({
      user: { kind: "user", id: 10 },
      agent: { kind: "agent", id: 20 },
    });
  });

  it("throws when ResolvedWorldContext unbound", () => {
    const config = {
      connections: {},
    } as RuntimeConfig;

    expect(() => resolveNotificationRecipients(config)).toThrow(/ResolvedWorldContext not bound/);
  });
});

describe("notification sources config", () => {
  afterEach(() => {
    resetActiveConfigForTest();
  });

  it("allows sources-only notifications section (legacy ids optional)", () => {
    const parsed = parseRuntimeConfig({
      notifications: { sources: { soft_failure: true, new_mail: false } },
    });
    expect(parsed.notifications?.sources?.soft_failure).toBe(true);
    expect(parsed.notifications?.sources?.new_mail).toBe(false);
  });

  it("still accepts legacy subject ids", () => {
    const parsed = parseRuntimeConfig({
      notifications: { user_subject_id: 1, agent_subject_id: 2 },
    });
    expect(parsed.notifications?.user_subject_id).toBe(1);
    expect(parsed.notifications?.agent_subject_id).toBe(2);
  });

  it("defaults every source to disabled when unset", () => {
    const config = {} as RuntimeConfig;
    expect(isNotificationSourceEnabled(config, "soft_failure")).toBe(false);
    expect(isNotificationSourceEnabled(config, "cron")).toBe(false);
    expect(isNotificationSourceEnabled(config, "inprocess_builtin_failure")).toBe(false);
    expect(isNotificationSourceEnabled(config, "new_mail")).toBe(false);
    expect(isActiveNotificationSourceEnabled("cron")).toBe(false);
  });

  it("reads enabled source from active runtime config", () => {
    bindActiveRuntimeConfig(
      Config.fromSnapshot({
        notifications: { sources: { cron: true } },
      }),
    );
    expect(isActiveNotificationSourceEnabled("cron")).toBe(true);
    expect(isActiveNotificationSourceEnabled("soft_failure")).toBe(false);
  });
});
