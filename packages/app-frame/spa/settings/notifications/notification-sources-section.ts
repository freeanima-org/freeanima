import type { SettingsSection } from "@freeanima/portal-sdk/settings";

export const notificationSourcesSettingsSection: SettingsSection = {
  id: "notification_sources",
  order: 27,
  category: "server",
  title: "通知来源",
  description:
    "控制会自动写入收件箱（并向 Agent 注入）的系统通知来源。默认全部关闭；此设置保存在栖息地数据库，影响所有客户端。环境健康、任务/日历/番茄钟、聊天未读等提醒不在此控制范围内。",
  platforms: {
    desktop: {
      kind: "component",
      load: () => import("./NotificationSourcesSettingsPanel.tsx"),
    },
    mobile: {
      kind: "component",
      load: () => import("./NotificationSourcesSettingsPanel.tsx"),
    },
  },
};
