import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";

import * as notificationMod from "@freeanima/capabilities/tools/notification";
import { bindActiveRuntimeConfig, Config, resetActiveConfigForTest } from "@freeanima/core/config";
import {
  notifySoftFailure,
  registerSoftFailureNotify,
  unregisterSoftFailureNotify,
} from "@freeanima/core/soft-failure";
import { deliverSoftFailureNotify } from "./soft-failure-notify.ts";

beforeEach(() => {
  bindActiveRuntimeConfig(
    Config.fromSnapshot({
      notifications: { sources: { soft_failure: true } },
    }),
  );
});

afterEach(() => {
  unregisterSoftFailureNotify();
  resetActiveConfigForTest();
});

function withNotificationPort(
  port: NonNullable<ReturnType<typeof notificationMod.getNotificationPort>>,
  run: () => Promise<void>,
): Promise<void> {
  const spy = spyOn(notificationMod, "getNotificationPort").mockReturnValue(port);
  return run().finally(() => {
    spy.mockRestore();
  });
}

describe("deliverSoftFailureNotify / notifySoftFailure", () => {
  it("notifies both recipients when no prior source_ref", async () => {
    const created: Array<{ recipient_kind: string; source_ref?: string | null; title: string }> =
      [];
    await withNotificationPort(
      {
        getUserRecipient: () => ({ kind: "user" as const, id: 1 }),
        getAgentRecipient: () => ({ kind: "agent" as const, id: 2 }),
        existsBySourceRef: async () => false,
        create: async (input) => {
          created.push(input);
          return {} as never;
        },
        list: async () => [],
        markRead: async () => null,
        markReadBySourceRef: async () => 0,
      },
      async () => {
        registerSoftFailureNotify(deliverSoftFailureNotify);
        const action = await notifySoftFailure({
          sourceRef: "test:soft:2026-07-28",
          title: "测试旁路失败",
          body: "详情",
          payload: { kind: "test_soft_failure" },
        });
        expect(action).toBe("notified");
        expect(created).toHaveLength(2);
        expect(created.every((c) => c.source_ref === "test:soft:2026-07-28")).toBe(true);
      },
    );
  });

  it("dedupes when both recipients already have source_ref", async () => {
    const created: unknown[] = [];
    await withNotificationPort(
      {
        getUserRecipient: () => ({ kind: "user" as const, id: 1 }),
        getAgentRecipient: () => ({ kind: "agent" as const, id: 2 }),
        existsBySourceRef: async () => true,
        create: async (input) => {
          created.push(input);
          return {} as never;
        },
        list: async () => [],
        markRead: async () => null,
        markReadBySourceRef: async () => 0,
      },
      async () => {
        registerSoftFailureNotify(deliverSoftFailureNotify);
        const action = await notifySoftFailure({
          sourceRef: "test:soft:2026-07-28",
          title: "测试旁路失败",
          body: "详情",
        });
        expect(action).toBe("deduped");
        expect(created).toHaveLength(0);
      },
    );
  });

  it("notifies user only when audience is user", async () => {
    const created: Array<{ recipient_kind: string }> = [];
    await withNotificationPort(
      {
        getUserRecipient: () => ({ kind: "user" as const, id: 1 }),
        getAgentRecipient: () => ({ kind: "agent" as const, id: 2 }),
        existsBySourceRef: async () => false,
        create: async (input) => {
          created.push(input);
          return {} as never;
        },
        list: async () => [],
        markRead: async () => null,
        markReadBySourceRef: async () => 0,
      },
      async () => {
        registerSoftFailureNotify(deliverSoftFailureNotify);
        const action = await notifySoftFailure({
          sourceRef: "test:soft:user-only",
          title: "仅用户",
          body: "详情",
          audience: "user",
        });
        expect(action).toBe("notified");
        expect(created).toHaveLength(1);
        expect(created[0]?.recipient_kind).toBe("user");
      },
    );
  });

  it("skips when soft_failure source is disabled by default", async () => {
    bindActiveRuntimeConfig(Config.fromSnapshot({}));
    const spy = spyOn(notificationMod, "getNotificationPort");
    try {
      registerSoftFailureNotify(deliverSoftFailureNotify);
      const action = await notifySoftFailure({
        sourceRef: "test:soft:disabled",
        title: "x",
        body: "y",
      });
      expect(action).toBe("skipped");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it("skips when notification port missing", async () => {
    const spy = spyOn(notificationMod, "getNotificationPort").mockReturnValue(null);
    try {
      registerSoftFailureNotify(deliverSoftFailureNotify);
      const action = await notifySoftFailure({
        sourceRef: "test:soft:2026-07-28",
        title: "x",
        body: "y",
      });
      expect(action).toBe("skipped");
    } finally {
      spy.mockRestore();
    }
  });

  it("skips when soft-failure notify not registered", async () => {
    const action = await notifySoftFailure({
      sourceRef: "test:soft:2026-07-28",
      title: "x",
      body: "y",
    });
    expect(action).toBe("skipped");
  });
});
