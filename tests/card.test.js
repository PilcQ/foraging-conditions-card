import { test, before } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";

let mod;
const win = new Window();

before(async () => {
  for (const key of ["HTMLElement", "customElements", "document", "CustomEvent"]) {
    globalThis[key] = win[key];
  }
  globalThis.window = win;
  mod = await import("../foraging-conditions-card.js");
});

const DEVICE = "dev1";
function hassFixture({ flush = "5", chanterelle = "82", inSeason = true } = {}) {
  const reg = (entity_id, translation_key) => ({
    entity_id,
    translation_key,
    platform: "foraging_conditions",
    device_id: DEVICE,
  });
  return {
    language: "en",
    locale: { language: "en" },
    devices: { [DEVICE]: { name: "Home forest" } },
    entities: {
      "sensor.home_forest_chanterelle_index": reg("sensor.home_forest_chanterelle_index", "index_chanterelle"),
      "sensor.home_forest_bilberry_index": reg("sensor.home_forest_bilberry_index", "index_bilberry"),
      "sensor.home_forest_best_day_for_chanterelles": reg("sensor.home_forest_best_day_for_chanterelles", "best_day_chanterelle"),
      "sensor.home_forest_next_mushroom_flush": reg("sensor.home_forest_next_mushroom_flush", "next_flush"),
      "sensor.home_forest_rain_last_14_days": reg("sensor.home_forest_rain_last_14_days", "rain_14d"),
      "sensor.home_forest_ground_frost": reg("sensor.home_forest_ground_frost", "frost_nights_14d"),
      "sensor.other": { entity_id: "sensor.other", platform: "met", device_id: "x" },
    },
    states: {
      "sensor.home_forest_chanterelle_index": {
        state: chanterelle,
        attributes: { friendly_name: "Home forest Chanterelle index", in_season: inSeason },
      },
      "sensor.home_forest_bilberry_index": {
        state: "0",
        attributes: { friendly_name: "Home forest Bilberry index", in_season: false },
      },
      "sensor.home_forest_best_day_for_chanterelles": {
        state: "2026-08-22",
        attributes: { score: 90 },
      },
      "sensor.home_forest_next_mushroom_flush": { state: flush, attributes: {} },
      "sensor.home_forest_rain_last_14_days": {
        state: "41.0",
        attributes: { unit_of_measurement: "mm", daily: { "2026-08-19": 12, "2026-08-20": 0 } },
      },
      "sensor.home_forest_ground_frost": {
        state: "1",
        attributes: { daily_ground_min: { "2026-08-19": 4, "2026-08-20": -3 } },
      },
    },
  };
}

test("scoreColor buckets", () => {
  assert.match(mod.scoreColor(90), /success/);
  assert.equal(mod.scoreColor(50), "#7cb342");
  assert.match(mod.scoreColor(25), /warning/);
  assert.match(mod.scoreColor(5), /disabled/);
  assert.match(mod.scoreColor(null), /disabled/);
});

test("translations fall back to English", () => {
  assert.equal(mod.t("fi", "best"), "Paras");
  assert.equal(mod.t("fi-FI", "best"), "Paras");
  assert.equal(mod.t("xx", "best"), "Best");
  assert.equal(mod.t("en", "flush_in", { d: 4 }), "Flush in 4 d");
});

test("flush text", () => {
  assert.equal(mod.flushText("en", "0"), "Mushroom flush now");
  assert.equal(mod.flushText("en", "6"), "Flush in 6 d");
  assert.equal(mod.flushText("en", "unknown"), "No flush expected");
});

test("discover maps entities by translation key", () => {
  const hass = hassFixture();
  assert.deepEqual(mod.findDevices(hass), [DEVICE]);
  const found = mod.discover(hass, DEVICE);
  assert.equal(found.index.chanterelle, "sensor.home_forest_chanterelle_index");
  assert.equal(found.best.chanterelle, "sensor.home_forest_best_day_for_chanterelles");
  assert.equal(found.flush, "sensor.home_forest_next_mushroom_flush");
  assert.equal(found.rain_14d, "sensor.home_forest_rain_last_14_days");
});

test("card renders rows, flush chip and history", () => {
  const card = document.createElement("foraging-conditions-card");
  card.setConfig({});
  card.hass = hassFixture();
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /Home forest/);
  assert.match(html, />Chanterelle</);
  assert.match(html, />82</);
  assert.match(html, /Flush in 5 d/);
  assert.match(html, /Out of season/);
  assert.match(html, /❄/);
  assert.equal(card.shadowRoot.querySelectorAll(".row").length, 2);
  assert.equal(card.shadowRoot.querySelectorAll(".row .icon svg").length, 2);
  assert.doesNotMatch(html, /ha-icon/);
});

test("every group has its own species icon", () => {
  for (const g of mod.GROUPS) assert.match(mod.ICON_SVG[g], /^<svg viewBox="0 0 24 24">/);
  assert.equal(new Set(mod.GROUPS.map((g) => mod.ICON_SVG[g])).size, mod.GROUPS.length);
});

test("hide_out_of_season and groups filter rows", () => {
  const card = document.createElement("foraging-conditions-card");
  card.setConfig({ hide_out_of_season: true });
  card.hass = hassFixture();
  assert.equal(card.shadowRoot.querySelectorAll(".row").length, 1);
  card.setConfig({ groups: ["bilberry"] });
  assert.equal(card.shadowRoot.querySelectorAll(".row").length, 1);
  assert.match(card.shadowRoot.innerHTML, /Bilberry/);
  assert.equal(mod.t("fi", "group_cloudberry"), "Lakka");
});

test("card shows a hint without a device", () => {
  const card = document.createElement("foraging-conditions-card");
  card.setConfig({});
  card.hass = { language: "en", entities: {}, states: {}, devices: {} };
  assert.match(card.shadowRoot.innerHTML, /No Foraging Conditions device found/);
});

test("stub config picks the first device", () => {
  const Card = customElements.get("foraging-conditions-card");
  assert.deepEqual(Card.getStubConfig(hassFixture()), { device_id: DEVICE });
});

test("winter scene when every group is hidden as out of season", () => {
  const card = document.createElement("foraging-conditions-card");
  card.setConfig({ hide_out_of_season: true, groups: ["bilberry"] });
  card.hass = hassFixture();
  const root = card.shadowRoot;
  assert.equal(root.querySelectorAll(".row").length, 0);
  assert.ok(root.querySelector(".offseason svg"));
  assert.match(root.innerHTML, /All groups are out of season/);
  assert.match(root.innerHTML, /chanterelles and berries in summer|next rains/);
  assert.equal(mod.t("fi", "off_rest", { next: "x" }), "Metsä lepää. Seuraavaksi: x.");
});

test("off-season scene follows the local weather", () => {
  assert.equal(mod.sceneKind(8, -1.6), "winter");
  assert.equal(mod.sceneKind(0, 1), "winter");
  assert.equal(mod.sceneKind(0, 9), "rest");
  assert.equal(mod.sceneKind(0, 22), "dry");
  assert.equal(mod.sceneKind(undefined, undefined), "rest");
  for (const k of ["winter", "rest", "dry"]) assert.match(mod.offSeasonSvg(k), /^<svg viewBox="0 0 320 120"/);
  assert.match(mod.offSeasonSvg("winter"), /#F4F8FC/);
  assert.doesNotMatch(mod.offSeasonSvg("dry"), /#F4F8FC/);
});

test("no winter scene when the option is off", () => {
  const card = document.createElement("foraging-conditions-card");
  card.setConfig({});
  card.hass = hassFixture();
  assert.equal(card.shadowRoot.querySelector(".offseason"), null);
});

test("editor labels follow the language", () => {
  assert.equal(mod.editorLabel("fi", "hide_out_of_season"), "Piilota lajit, joiden kausi ei ole käynnissä");
  assert.equal(mod.editorLabel("xx", "title"), "Title");
});
