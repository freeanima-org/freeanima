import { z } from "zod";

/** 默认关闭、可在设置中按来源开启的自动通知来源 */
export const NOTIFICATION_SOURCE_KEYS = [
  "soft_failure",
  "cron",
  "inprocess_builtin_failure",
  "new_mail",
] as const;

export type NotificationSourceKey = (typeof NOTIFICATION_SOURCE_KEYS)[number];

export const notificationSourcesConfigSchema = z.object({
  soft_failure: z.boolean().optional(),
  cron: z.boolean().optional(),
  inprocess_builtin_failure: z.boolean().optional(),
  new_mail: z.boolean().optional(),
});

export type NotificationSourcesConfig = z.infer<typeof notificationSourcesConfigSchema>;

export const notificationsConfigSchema = z
  .object({
    /** 旧版用户主体 entity id（type=user）；保留兼容旧配置，新库可只存 sources */
    user_subject_id: z.number().int().positive().optional(),
    /** 旧版 Agent 主体 entity id（type=agent）；保留兼容旧配置，新库可只存 sources */
    agent_subject_id: z.number().int().positive().optional(),
    /** 自动通知来源开关；缺省一律关闭 */
    sources: notificationSourcesConfigSchema.optional(),
  })
  .optional();

export type NotificationsConfigInput = z.infer<typeof notificationsConfigSchema>;
