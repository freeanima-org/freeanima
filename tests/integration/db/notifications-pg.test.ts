import { it, expect, beforeEach, afterEach, afterAll } from "bun:test";
import { getDb } from "@freeanima/core/db/pg";
import { countNotifications } from "@freeanima/core/db/pg/notifications";
import { notifications } from "@freeanima/core/db/schema";
import { getResolvedWorldContext } from "@freeanima/core/config/world-context";
import { describePg } from "../../helpers/pg-test-gate.ts";
import {
  beginIntegrationCase,
  endIntegrationCase,
  restoreIntegrationHome,
} from "../../helpers/integration-case.ts";
import { getTestEngine } from "../../helpers/pg-test.ts";
import {
  createNotification,
  listNotifications,
  markNotificationRead,
} from "@freeanima/features/notification/habitat/service";
import type { RuntimeDeps } from "@freeanima/capabilities/ports/runtime-deps.ts";

function testRuntimeDeps(): RuntimeDeps {
  return {
    kernel: {} as RuntimeDeps["kernel"],
    engine: getTestEngine(),
    conversation: {} as RuntimeDeps["conversation"],
  };
}

describePg("notifications PG", () => {
  const prev = process.env.FREEANIMA_HOME;

  beforeEach(async () => {
    await beginIntegrationCase("freeanima-notif-");
    // 集成测同进程共享库；清掉其它用例可能写入的 user/agent 通知，保持本用例计数独立
    await getDb().delete(notifications);
  });

  afterEach(async () => {
    await restoreIntegrationHome(prev);
  });

  afterAll(async () => {
    await endIntegrationCase();
  });

  it("create, list unread, markRead", async () => {
    const deps = testRuntimeDeps();
    const { user_subject_id, agent_subject_id } = getResolvedWorldContext();

    const created = await createNotification(deps, {
      recipient_kind: "user",
      recipient_id: user_subject_id,
      title: "测试通知",
      body: "正文",
      source_kind: "system",
    });
    expect(created.read_at).toBeNull();

    await createNotification(deps, {
      recipient_kind: "agent",
      recipient_id: agent_subject_id,
      title: "Agent 通知",
      body: "agent body",
    });

    const userUnread = await listNotifications(deps, {
      recipient_kind: "user",
      recipient_id: user_subject_id,
      read_filter: "unread",
    });
    expect(userUnread.total).toBe(1);
    expect(userUnread.items[0]?.title).toBe("测试通知");

    const marked = await markNotificationRead(deps, created.id);
    expect(marked?.read_at).not.toBeNull();

    const stillUnread = await listNotifications(deps, {
      recipient_kind: "user",
      recipient_id: user_subject_id,
      read_filter: "unread",
    });
    expect(stillUnread.total).toBe(0);

    const all = await listNotifications(deps, {
      recipient_kind: "user",
      recipient_id: user_subject_id,
      read_filter: "all",
    });
    expect(all.total).toBe(1);
    expect(all.items[0]?.read_at).not.toBeNull();

    const agentUnread = await countNotifications({
      recipient_kind: "agent",
      recipient_id: agent_subject_id,
      read_filter: "unread",
    });
    expect(agentUnread).toBe(1);
  });
});
