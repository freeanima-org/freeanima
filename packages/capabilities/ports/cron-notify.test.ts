import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { bindActiveRuntimeConfig, Config, resetActiveConfigForTest } from "@freeanima/core/config";
import type { CronJob } from "@freeanima/capabilities/connectors/cron/models";
import {
  formatInprocessBuiltinFailureText,
  notifyCronResult,
  notifyInprocessBuiltinFailure,
  registerCronNotify,
  registerInprocessBuiltinFailureNotify,
  shouldNotifyCronJobResult,
  unregisterCronNotify,
  unregisterInprocessBuiltinFailureNotify,
} from "./cron-notify.ts";

const testJob = {
  id: "job-1",
  name: "test-job",
  notify_on_success: true,
} as CronJob;

beforeEach(() => {
  bindActiveRuntimeConfig(Config.fromSnapshot({}));
});

afterEach(() => {
  unregisterCronNotify();
  unregisterInprocessBuiltinFailureNotify();
  resetActiveConfigForTest();
});

describe("shouldNotifyCronJobResult", () => {
  it("skips success when notify_on_success is false", () => {
    expect(shouldNotifyCronJobResult({ notify_on_success: false }, true)).toBe(false);
  });

  it("notifies success when notify_on_success is true", () => {
    expect(shouldNotifyCronJobResult({ notify_on_success: true }, true)).toBe(true);
  });

  it("always notifies failure", () => {
    expect(shouldNotifyCronJobResult({ notify_on_success: false }, false)).toBe(true);
  });
});

describe("notification source gates", () => {
  it("skips cron and inprocess notifications by default", async () => {
    let cronCalls = 0;
    let builtinCalls = 0;
    registerCronNotify(async () => {
      cronCalls += 1;
    });
    registerInprocessBuiltinFailureNotify(async () => {
      builtinCalls += 1;
    });

    await notifyCronResult(testJob, {
      jobName: testJob.name,
      success: false,
      output: "err",
      error: "err",
    });
    await notifyInprocessBuiltinFailure({
      id: "builtin-env-health",
      name: "env-health",
      error: "boom",
      run_count: 1,
    });

    expect(cronCalls).toBe(0);
    expect(builtinCalls).toBe(0);
  });

  it("delivers cron and inprocess notifications when sources are enabled", async () => {
    bindActiveRuntimeConfig(
      Config.fromSnapshot({
        notifications: { sources: { cron: true, inprocess_builtin_failure: true } },
      }),
    );
    let cronCalls = 0;
    let builtinCalls = 0;
    registerCronNotify(async () => {
      cronCalls += 1;
    });
    registerInprocessBuiltinFailureNotify(async () => {
      builtinCalls += 1;
    });

    await notifyCronResult(testJob, {
      jobName: testJob.name,
      success: true,
      output: "ok",
    });
    await notifyInprocessBuiltinFailure({
      id: "builtin-env-health",
      name: "env-health",
      error: "boom",
      run_count: 1,
    });

    expect(cronCalls).toBe(1);
    expect(builtinCalls).toBe(1);
  });
});

describe("formatInprocessBuiltinFailureText", () => {
  it("titles with builtin name", () => {
    const text = formatInprocessBuiltinFailureText({
      id: "builtin-env-health",
      name: "env-health",
      error: "disk full",
      run_count: 3,
    });
    expect(text.title).toBe("Builtin failed: env-health");
    expect(text.body).toContain("builtin-env-health");
    expect(text.body).toContain("disk full");
  });
});
