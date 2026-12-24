import { useEffect, useState } from "react";
import { Button, Card, CardContent } from "@freeanima/ui-kit";
import { FormToggle } from "@freeanima/ui-kit/form/FormFieldset.tsx";
import { StatusAlert } from "@freeanima/ui-kit/composite";
import {
  fetchHabitatConfigSection,
  patchHabitatConfigSection,
} from "@freeanima/portal-sdk/habitat-config-api";
import { isRecord } from "@freeanima/shared/util";
import type { SettingsPanelProps } from "@freeanima/portal-sdk/settings";

const SOURCE_OPTIONS = [
  {
    key: "soft_failure",
    label: "软失败通知",
    hint: "记忆、向量、全文索引、MCP、Redis、压缩摘要等后台失败时的系统通知",
  },
  {
    key: "cron",
    label: "Cron 任务通知",
    hint: "定时任务执行结果；失败始终可通知，成功还需任务自身开启通知",
  },
  {
    key: "inprocess_builtin_failure",
    label: "内置维护任务失败",
    hint: "记忆维护、环境健康、邮件同步、时间摘要等进程内任务失败时的通知",
  },
  {
    key: "new_mail",
    label: "新邮件通知",
    hint: "自动同步发现新邮件时，按账户所属世界汇总写入收件箱",
  },
] as const;

type NotificationSourceKey = (typeof SOURCE_OPTIONS)[number]["key"];
type NotificationSourceState = Record<NotificationSourceKey, boolean>;

function emptySourceState(): NotificationSourceState {
  return {
    soft_failure: false,
    cron: false,
    inprocess_builtin_failure: false,
    new_mail: false,
  };
}

function parseSourceState(section: unknown): NotificationSourceState {
  const root = isRecord(section) ? section : {};
  const sources = isRecord(root.sources) ? root.sources : {};
  const next = emptySourceState();
  for (const option of SOURCE_OPTIONS) {
    next[option.key] = sources[option.key] === true;
  }
  return next;
}

export default function NotificationSourcesSettingsPanel(_props: SettingsPanelProps) {
  const [sources, setSources] = useState<NotificationSourceState>(emptySourceState);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedHint, setSavedHint] = useState("");

  useEffect(() => {
    let cancelled = false;
    void fetchHabitatConfigSection("notifications")
      .then((section) => {
        if (cancelled) return;
        setSources(parseSourceState(section));
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async () => {
    setSaving(true);
    setError("");
    setSavedHint("");
    try {
      await patchHabitatConfigSection("notifications", { sources });
      setSavedHint("通知来源设置已保存并立即生效。");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-lg">
      {error ? <StatusAlert variant="error">{error}</StatusAlert> : null}
      {savedHint ? <StatusAlert variant="success">{savedHint}</StatusAlert> : null}
      {loading ? (
        <p className="text-sm text-muted-foreground">加载通知来源设置…</p>
      ) : (
        <Card className="bg-muted py-0">
          <CardContent className="gap-4 py-4">
            {SOURCE_OPTIONS.map((option) => (
              <FormToggle
                key={option.key}
                className="w-full"
                label={option.label}
                hint={option.hint}
                checked={sources[option.key]}
                onChange={(checked) => setSources((prev) => ({ ...prev, [option.key]: checked }))}
              />
            ))}
            <Button type="button" isDisabled={saving} onClick={() => void save()}>
              {saving ? "保存中…" : "保存通知来源设置"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
