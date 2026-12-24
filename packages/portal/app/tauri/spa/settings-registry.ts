import {
  desktopGeneralSettingsSection,
  debugSettingsSection,
  type SettingsBinding,
} from "@freeanima/portal-sdk/settings";
import { companionClientSettingsSection } from "@freeanima/ui-features/companion/ui/spa/settings/companion-client-settings-section.ts";
import { companionHabitatSettingsSection } from "@freeanima/ui-features/companion/ui/spa/settings/companion-settings-section.ts";
import { pomodoroFloatClientSettingsSection } from "@freeanima/ui-features/pomodoro/ui/spa/settings/pomodoro-float-client-settings-section.ts";
import { shellModulesSettingsSection } from "@freeanima/app-frame/spa/settings/modules-section.ts";
import { aboutSettingsSection } from "@freeanima/app-frame/spa/settings/about/about-section.ts";
import { appearanceSettingsSection } from "@freeanima/app-frame/spa/settings/appearance/appearance-section.ts";
import { alertSettingsSection } from "@freeanima/app-frame/spa/settings/alert/alert-settings-section.ts";
import { notificationSourcesSettingsSection } from "@freeanima/app-frame/spa/settings/notifications/notification-sources-section.ts";
import { habitatConfigSettingsBindings } from "@freeanima/app-frame/spa/settings/habitat-config/habitat-config-sections.ts";

import type { DesktopSettingsApis } from "./companion-settings-api.ts";
import type { DesktopSettingsStores } from "../lib/desktop-settings-stores.ts";

export function createDesktopSettingsBindings(
  stores: DesktopSettingsStores,
  apis: DesktopSettingsApis,
): SettingsBinding[] {
  return [
    { section: shellModulesSettingsSection },
    { section: appearanceSettingsSection },
    { section: alertSettingsSection },
    { section: notificationSourcesSettingsSection },
    { section: desktopGeneralSettingsSection, store: stores.habitat },
    { section: companionClientSettingsSection, store: stores.companionShell },
    { section: pomodoroFloatClientSettingsSection },
    ...habitatConfigSettingsBindings,
    {
      section: companionHabitatSettingsSection,
      deps: { companion: apis.companion },
    },
    { section: debugSettingsSection, store: stores.debug },
    { section: aboutSettingsSection },
  ];
}
