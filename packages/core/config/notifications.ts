import type { NotificationRecipientKind } from "@freeanima/core/db/pg/notifications/types";
import type { RuntimeConfig } from "./schemas/runtime-config.ts";
import type { NotificationSourceKey } from "./schemas/notifications.ts";
import { getResolvedWorldContext } from "./resolved-world-context.ts";
import { peekActiveRuntimeConfig } from "./config-store.ts";

export type { NotificationSourceKey } from "./schemas/notifications.ts";

export type NotificationRecipientRef = {
  kind: NotificationRecipientKind;
  id: number;
};

export type ResolvedNotificationRecipients = {
  user: NotificationRecipientRef;
  agent: NotificationRecipientRef;
};

/** 从 ResolvedWorldContext（boot 后）解析通知收件主体；agent = 默认聊天 agent（收件别名，非 LLM 行动主体） */
export function resolveNotificationRecipients(
  config: RuntimeConfig,
): ResolvedNotificationRecipients {
  void config;
  const ctx = getResolvedWorldContext();
  return {
    user: { kind: "user", id: ctx.user_subject_id },
    agent: { kind: "agent", id: ctx.default_chat_agent_subject_id },
  };
}

/** 某一自动通知来源是否开启；未绑定运行时配置或未显式写 true 时默认关闭。 */
export function isNotificationSourceEnabled(
  config: RuntimeConfig | null | undefined,
  source: NotificationSourceKey,
): boolean {
  return config?.notifications?.sources?.[source] === true;
}

/** 读取当前活跃运行时配置判断来源开关（设置保存后热生效）。 */
export function isActiveNotificationSourceEnabled(source: NotificationSourceKey): boolean {
  const active = peekActiveRuntimeConfig();
  if (!active) return false;
  return isNotificationSourceEnabled(active.data, source);
}
