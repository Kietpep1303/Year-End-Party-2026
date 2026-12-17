import type { Locale } from "./config";
import { common as enCommon } from "./messages/en/common";
import { draws as enDraws } from "./messages/en/draws";
import { errors as enErrors } from "./messages/en/errors";
import { nav as enNav } from "./messages/en/nav";
import { participants as enParticipants } from "./messages/en/participants";
import { prizes as enPrizes } from "./messages/en/prizes";
import { settings as enSettings } from "./messages/en/settings";
import { ui as enUi } from "./messages/en/ui";
import { common as viCommon } from "./messages/vi/common";
import { draws as viDraws } from "./messages/vi/draws";
import { errors as viErrors } from "./messages/vi/errors";
import { nav as viNav } from "./messages/vi/nav";
import { participants as viParticipants } from "./messages/vi/participants";
import { prizes as viPrizes } from "./messages/vi/prizes";
import { settings as viSettings } from "./messages/vi/settings";
import { ui as viUi } from "./messages/vi/ui";

// One namespace per area of the app. English is the source: its shape is the type every other language must match,
// so a key missing in Vietnamese fails the build.
const en = {
  common: enCommon,
  errors: enErrors,
  nav: enNav,
  ui: enUi,
  draws: enDraws,
  prizes: enPrizes,
  settings: enSettings,
  participants: enParticipants,
};

export type Messages = typeof en;

const vi: Messages = {
  common: viCommon,
  errors: viErrors,
  nav: viNav,
  ui: viUi,
  draws: viDraws,
  prizes: viPrizes,
  settings: viSettings,
  participants: viParticipants,
};

export const DICTIONARIES: Record<Locale, Messages> = { en, vi };
