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
  assert.equal(mod.t("en", "flush_in", { d: 4 }), "Mushroom flush in 4 d");
});

test("flush text", () => {
  assert.equal(mod.flushText("en", "0"), "Mushroom flush now");
  assert.equal(mod.flushText("en", "6"), "Mushroom flush in 6 d");
  assert.equal(mod.flushText("en", "unknown"), "No mushroom flush in sight");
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
  assert.match(html, /Mushroom flush in 5 d/);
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
  card.shadowRoot.querySelector("[data-toggle]").click();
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

/** hass with the find actions; `calls` records them. */
function findHass(calls, { fail = false } = {}) {
  let finds = [];
  return {
    ...hassFixture(),
    config: { time_zone: "Europe/Helsinki" },
    locale: { language: "en", date_format: "DMY" },
    services: { foraging_conditions: { log_find: {} } },
    callWS: async (msg) => {
      calls.push(msg);
      const data = msg.service_data;
      if (msg.service === "get_finds") return { response: { finds } };
      if (fail) throw new Error("no <b>connection</b>");
      if (msg.service === "remove_find") {
        finds = finds.filter((f) => f.id !== data.find_id);
        return {};
      }
      const old = finds.find((f) => f.group === data.group && f.date === data.date);
      const find = old || { id: `f${calls.length}`, group: data.group, date: data.date };
      if (!old) finds = [find, ...finds];
      return { response: { find, created: !old } };
    },
  };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

async function openPanel(options) {
  const calls = [];
  const card = document.createElement("foraging-conditions-card");
  document.body.appendChild(card);
  card.setConfig({});
  card.hass = findHass(calls, options);
  const root = card.shadowRoot;
  root.querySelector(".finds .open").click();
  await settle();
  return { card, root, calls, log: () => calls.filter((c) => c.service === "log_find") };
}

test("no find button without the action, or when turned off", () => {
  const card = document.createElement("foraging-conditions-card");
  card.setConfig({});
  card.hass = hassFixture();
  assert.equal(card.shadowRoot.querySelector(".open"), null);
  card.hass = findHass([]);
  assert.ok(card.shadowRoot.querySelector(".open"));
  card.setConfig({ show_find_button: false });
  assert.equal(card.shadowRoot.querySelector(".open"), null);
});

test("logging a find, saving it twice and undoing it", async () => {
  const { root, card, log, calls } = await openPanel();
  assert.equal(root.querySelectorAll(".species button").length, 2);
  root.querySelector('[data-group="chanterelle"]').click();
  await settle();
  const today = mod.isoDay(card._hass);
  assert.deepEqual(log()[0].service_data, { device_id: DEVICE, group: "chanterelle", date: today });
  assert.match(root.querySelector(".status").textContent, /Chanterelle saved/);
  assert.equal(root.querySelectorAll(".find").length, 1);

  root.querySelector('[data-group="chanterelle"]').click();
  await settle();
  assert.match(root.querySelector(".status").textContent, /already saved/);
  assert.equal(root.querySelector(".undo"), null); // would remove the earlier find

  root.querySelector('[data-group="bilberry"]').click();
  await settle();
  root.querySelector(".undo").click();
  await settle();
  assert.equal(calls.filter((c) => c.service === "remove_find").length, 1);
  assert.equal(root.querySelectorAll(".find").length, 1);
});

test("a sensor update leaves the open panel and the chosen day alone", async () => {
  const { root, card, log } = await openPanel();
  const select = root.querySelector("select");
  assert.equal(select.querySelectorAll("option").length, 31);
  select.value = mod.shiftDay(mod.isoDay(card._hass), -3);
  select.dispatchEvent(new win.Event("change"));
  card.hass = { ...card._hass, states: { ...card._hass.states } };
  assert.equal(root.querySelector("select"), select);
  root.querySelector('[data-group="bilberry"]').click();
  await settle();
  assert.equal(log()[0].service_data.date, mod.shiftDay(mod.isoDay(card._hass), -3));
});

test("a failed save shows the reason as text", async () => {
  const { root } = await openPanel({ fail: true });
  root.querySelector('[data-group="chanterelle"]').click();
  await settle();
  assert.match(root.querySelector(".status.error").textContent, /Saving failed: no <b>connection/);
  assert.equal(root.querySelector(".status b"), null);
});

test("days follow Home Assistant's time zone and date format", () => {
  const late = new Date("2026-08-20T22:30:00Z");
  assert.equal(mod.isoDay({ config: { time_zone: "Europe/Helsinki" } }, late), "2026-08-21");
  assert.equal(mod.isoDay({ config: { time_zone: "America/New_York" } }, late), "2026-08-20");
  assert.equal(mod.shiftDay("2026-03-01", -1), "2026-02-28");
  const as = (language, date_format) => mod.formatDay({ locale: { language, date_format } }, "2026-08-02");
  assert.equal(as("fi", "language"), "2.8.2026");
  assert.equal(as("en", "DMY"), "2/8/2026");
  assert.equal(as("en", "MDY"), "8/2/2026");
  assert.equal(as("fi", "YMD"), "2026.8.2");
  const best = (language, date_format) =>
    mod.bestText(language, "2026-08-02", 90, new Date(), { locale: { language, date_format } });
  assert.equal(best("en", "DMY"), "Best: Sun 2/8 · 90");
  assert.equal(best("en", "language"), "Best: Sun, 8/2 · 90");
  assert.equal(best("fi", "language"), "Paras: su 2.8. · 90");
});

test("the row tells how much own finds changed the score", () => {
  const card = document.createElement("foraging-conditions-card");
  card.setConfig({});
  const hass = hassFixture();
  hass.states["sensor.home_forest_chanterelle_index"].attributes.base_score = 74;
  card.hass = hass;
  assert.match(card.shadowRoot.innerHTML, /own finds \+8/);
  hass.states["sensor.home_forest_chanterelle_index"].attributes = { in_season: true, base_score: 82 };
  card.hass = { ...hass, states: { ...hass.states, "sensor.home_forest_chanterelle_index": { ...hass.states["sensor.home_forest_chanterelle_index"] } } };
  assert.doesNotMatch(card.shadowRoot.innerHTML, /own finds/);
});

test("numbers follow the number format chosen in Home Assistant", () => {
  const as = (language, number_format, value = "1047.5") =>
    mod.formatNumber({ locale: { language, number_format } }, value).replace(/\s/g, " ");
  assert.equal(as("fi", "language"), "1 047,5");
  assert.equal(as("fi", "comma_decimal"), "1,047.5");
  assert.equal(as("en", "decimal_comma"), "1.047,5");
  assert.equal(as("en", "space_comma"), "1 047,5");
  assert.equal(as("fi", "none"), "1047.5");
  assert.equal(as("fi", "language", "unavailable"), "unavailable");
  assert.equal(as("fi", undefined, 0), "0");

  const card = document.createElement("foraging-conditions-card");
  card.setConfig({});
  const hass = hassFixture();
  hass.locale = { language: "fi", number_format: "language", date_format: "language" };
  const rain = hass.states["sensor.home_forest_rain_last_14_days"];
  rain.state = "47.5";
  rain.attributes.daily = { "2026-08-19": 12.5 };
  card.hass = hass;
  assert.match(card.shadowRoot.innerHTML, /Sade 14 vrk: 47,5 mm/);
  assert.match(card.shadowRoot.innerHTML, /ke 19\.8\.: 12,5 mm, maan pinta 4 °C/);
});

/** A card with the given groups: { group: { score, inSeason, best, bestDay, attributes } }. */
function cardWith(groups, config = {}, language = "en") {
  const hass = { ...hassFixture(), language, locale: { language }, entities: {}, states: {} };
  for (const [g, x] of Object.entries(groups)) {
    for (const [key, state, attributes] of [
      [`index_${g}`, String(x.score), { in_season: x.inSeason !== false, ...x.attributes }],
      [`best_day_${g}`, x.bestDay || "2026-08-22", { score: x.best ?? x.score }],
    ]) {
      const entity_id = `sensor.${key}`;
      hass.entities[entity_id] = { entity_id, translation_key: key, platform: "foraging_conditions", device_id: DEVICE };
      hass.states[entity_id] = { state, attributes };
    }
  }
  const card = document.createElement("foraging-conditions-card");
  card.setConfig(config);
  card.hass = hass;
  return { card, root: card.shadowRoot, hass };
}
const order = (root) => [...root.querySelectorAll(".row")].map((r) => r.dataset.row);

test("the verdict names the best groups of a good day", () => {
  const groups = {
    chanterelle: { score: 91 }, bolete: { score: 74 }, lingonberry: { score: 100 },
    morel: { score: 0, inSeason: false },
  };
  const { root } = cardWith(groups, {}, "fi");
  assert.equal(root.querySelector(".verdict").textContent, "Hyvä päivä: Puolukka 100, Kantarelli 91");
  assert.deepEqual(order(root), ["lingonberry", "chanterelle", "bolete", "morel"]);
  // An order chosen by the user stays.
  const own = cardWith(groups, { groups: ["morel", "chanterelle", "lingonberry"] });
  assert.deepEqual(order(own.root), ["morel", "chanterelle", "lingonberry"]);
});

test("the verdict tells when to wait, and when not to go at all", () => {
  const text = (groups) => cardWith(groups).root.querySelector(".verdict").textContent;
  assert.match(text({ bolete: { score: 50, best: 88 } }), /^Fair day: Bolete 50Better: Sat.* Bolete 88$/);
  assert.equal(text({ bolete: { score: 50, best: 60 } }), "Fair day: Bolete 50");
  assert.equal(text({ bolete: { score: 30, best: 30 } }), "Poor day: Bolete 30");
  assert.equal(text({ bolete: { score: 0 } }), "Not worth a trip today");
  assert.equal(cardWith({ bolete: { score: 0, inSeason: false } }).root.querySelector(".verdict"), null);
  assert.equal(cardWith({ bolete: { score: "unavailable" } }).root.querySelector(".verdict"), null);
});

test("no best day is named when the whole week is poor", () => {
  const { root } = cardWith({ chanterelle: { score: 0 } }, {}, "fi");
  assert.equal(root.querySelector(".sub").textContent, "Ei hyvää päivää viikkoon");
});

test("a row opens the reasons for its score, weakest first", () => {
  const { card, root, hass } = cardWith({
    bolete: {
      score: 40,
      attributes: {
        rain_26d: "12.0 mm (0.03)", air_temp_20d: "12.5 °C (1.00)", season: "241.0 day (1.00)",
        frost_nights_7d: "0.0 (1.00)", drought: "unknown (0.50)", finds: 2, last_find: "2026-08-20",
        notes: ["cold-shock trigger 7-14 days ago"],
      },
    },
  }, {}, "fi");
  assert.equal(root.querySelector(".why"), null);
  root.querySelector(".row").click();
  assert.equal(root.querySelector(".row").getAttribute("aria-expanded"), "true");
  assert.equal(root.querySelector(".weakest").textContent, "Heikoin: Sade, 26 vrk");
  const lines = [...root.querySelectorAll(".factor")].map((f) => [...f.children].map((c) => c.textContent));
  assert.deepEqual(lines[0], ["Sade, 26 vrk", "12 mm", "heikko"]);
  assert.deepEqual(lines[1], ["Päiviä kunnon sateesta", "", "kohtalainen"]);
  assert.deepEqual(lines.find((l) => l[0] === "Vuodenaika"), ["Vuodenaika", "", "hyvä"]);
  assert.equal(lines.length, 5); // finds and last_find are not factors
  assert.match(root.querySelector(".why").textContent, /Viileä jakso/);

  let asked;
  card.addEventListener("hass-more-info", (ev) => { asked = ev.detail.entityId; });
  root.querySelector("[data-history]").click();
  assert.equal(asked, "sensor.index_bolete");

  // Other state changes in the house do not redraw the card.
  const row = root.querySelector(".row");
  card.hass = { ...hass, states: { ...hass.states, "light.hall": { state: "on" } } };
  assert.equal(root.querySelector(".row"), row);
  row.click();
  assert.equal(root.querySelector(".why"), null);
});

test("every factor of the integration has a name in every language", () => {
  const names = ["rain_26d", "rain_35d", "rain_14d", "rain_7d", "air_temp_20d", "drought", "frost_nights_7d",
    "season", "freezing_degree_days", "degree_days", "hot_days_7d", "flowering_frost_nights"];
  for (const name of names) {
    const { base } = mod.parseFactor(name, "1.0 (0.50)");
    for (const lang of ["fi", "sv", "de"]) assert.notEqual(mod.t(lang, `f_${base}`), mod.t("en", `f_${base}`));
  }
  assert.equal(mod.parseFactor("data_source", "fmi+open_meteo"), undefined);
  assert.deepEqual(mod.parseFactor("air_temp_20d", "-3.5 °C (0.00)"),
    { base: "air_temp", days: "20", value: -3.5, unit: "°C", score: 0 });
});

test("the editor lists the groups in the user's language", () => {
  const options = mod.editorSchema("fi").find((f) => f.name === "groups").selector.select.options;
  assert.deepEqual(options[0], { value: "chanterelle", label: "Kantarelli" });
  assert.equal(options.length, mod.GROUPS.length);
});

test("out of season the card shows the forest and what comes next, not a list of zeros", () => {
  const off = { score: 0, inSeason: false };
  const { card, root } = cardWith({ chanterelle: off, morel: off, bilberry: off }, {}, "fi");
  assert.equal(root.querySelectorAll(".row").length, 0);
  assert.ok(root.querySelector(".offseason svg"));
  assert.equal(root.querySelector(".verdict"), null);
  const toggle = () => root.querySelector("[data-toggle]");
  assert.equal(toggle().textContent, "Näytä lajit");
  toggle().click();
  assert.equal(root.querySelectorAll(".row").length, 3);
  assert.equal(toggle().getAttribute("aria-expanded"), "true");
  toggle().click();
  assert.equal(root.querySelectorAll(".row").length, 0);
  card.setConfig({ hide_out_of_season: true });
  assert.equal(toggle(), null);
});

test("the find button is small out of season", () => {
  const card = document.createElement("foraging-conditions-card");
  card.setConfig({});
  const hass = findHass([]);
  card.hass = hass;
  const finds = card.shadowRoot.querySelector(".finds");
  assert.equal(finds.classList.contains("small"), false);
  card.hass = { ...hass, states: hassFixture({ inSeason: false }).states };
  assert.equal(finds.classList.contains("small"), true);
});

test("the next season follows the calendar of the hemisphere", () => {
  assert.equal(mod.nextSeason(["morel", "bilberry"], 1, 62), "next_spring");
  assert.equal(mod.nextSeason(["morel"], 6, 62), "next_summer");
  assert.equal(mod.nextSeason(["morel"], 6, -42), "next_spring");
  assert.equal(mod.nextSeason(["morel"], 12, -42), "next_summer");
  assert.equal(mod.nextSeason(["bilberry"], 1, undefined), "next_summer");
});

test("the flush chip is about mushrooms only", () => {
  const withFlush = (g, inSeason) => {
    const { card, hass } = cardWith({ [g]: { score: 50, inSeason } });
    hass.entities = { ...hass.entities, f: { entity_id: "sensor.f", translation_key: "next_flush", platform: "foraging_conditions", device_id: DEVICE } };
    hass.states = { ...hass.states, "sensor.f": { state: "unknown", attributes: {} } };
    card.hass = { ...hass };
    return card.shadowRoot.querySelector(".chip");
  };
  assert.equal(withFlush("bolete", true).textContent, "No mushroom flush in sight");
  assert.equal(withFlush("bolete", false), null);
  assert.equal(withFlush("bilberry", true), null);
});

test("an empty best day still says that the week is poor", () => {
  const { root } = cardWith({ bolete: { score: 0, bestDay: "unknown" } });
  assert.equal(root.querySelector(".sub").textContent, "No good day this week");
});

test("the rain chart has a scale, and a tapped day shows its numbers", () => {
  assert.deepEqual([[0], [5], [12.5], [41, "x"], [900]].map(mod.rainScale), [5, 5, 20, 50, 900]);
  const card = document.createElement("foraging-conditions-card");
  document.body.appendChild(card);
  card.setConfig({});
  card.hass = hassFixture();
  const root = card.shadowRoot;
  const read = () => root.querySelector(".read").textContent;
  const day = (d) => root.querySelector(`[data-day="${d}"]`);
  assert.equal(root.querySelector(".scale").textContent, "20 mm0");
  assert.match(read(), /last 14 days/);
  day("2026-08-19").click();
  assert.equal(read(), "Wed, 8/19: 12 mm, ground 4 °C");
  assert.equal(day("2026-08-19").getAttribute("aria-pressed"), "true");
  day("2026-08-19").focus();
  day("2026-08-19").dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowRight" }));
  assert.equal(read(), "Thu, 8/20: 0 mm, ground -3 °C ❄");
  assert.equal(root.activeElement, day("2026-08-20"));
  day("2026-08-20").click();
  assert.match(read(), /last 14 days/);
  root.activeElement.blur();
});

test("old weather is told, fresh is not", () => {
  const stale = (hours) => {
    const weather_updated = new Date(Date.now() - hours * 3600000).toISOString();
    return cardWith({ bolete: { score: 50, attributes: { weather_updated } } }).root.querySelector(".stale");
  };
  assert.equal(stale(4), null);
  assert.match(stale(30).textContent, /^Latest weather data: /);
});

test("a saved find tells what it did to the index", async () => {
  const say = async (answer) => {
    const { card, root } = await openPanel();
    const ask = card._hass.callWS;
    card._hass.callWS = async (msg) => {
      const result = await ask(msg);
      if (msg.service === "log_find") {
        Object.assign(result.response.find, answer.find);
        result.response.index = answer.index;
      }
      return result;
    };
    root.querySelector('[data-group="chanterelle"]').click();
    await settle();
    return [root.querySelector(".status small")?.textContent, root.querySelector(".find small")?.textContent];
  };
  const counts = { affects_index: true };
  assert.deepEqual(await say({ find: counts, index: { before: 45, after: 48 } }), ["Index 45 → 48", undefined]);
  assert.deepEqual(await say({ find: counts, index: { before: 90, after: 90 } }), ["Index unchanged", undefined]);
  assert.deepEqual(await say({ find: { affects_index: false } }), ["Does not affect the index", "does not affect the index"]);
  assert.deepEqual(await say({}), [undefined, undefined]); // an older integration
});

test("only changes of what the card shows redraw it", () => {
  const card = document.createElement("foraging-conditions-card");
  card.setConfig({});
  let hass = hassFixture();
  card.hass = hass;
  let draws = 0;
  const render = card._render;
  card._render = function () { draws += 1; return render.call(this); };
  for (let i = 0; i < 1000; i += 1) {
    hass = { ...hass, states: { ...hass.states, "light.hall": { state: String(i) } } };
    card.hass = hass;
  }
  assert.equal(draws, 0);

  const ids = ["chanterelle_index", "bilberry_index", "best_day_for_chanterelles", "next_mushroom_flush",
    "rain_last_14_days", "ground_frost"].map((id) => `sensor.home_forest_${id}`);
  for (const id of ids) {
    hass = { ...hass, states: { ...hass.states, [id]: { ...hass.states[id] } } };
    card.hass = hass;
  }
  assert.equal(draws, ids.length);
  for (const change of [
    { locale: { language: "fi" } }, { language: "fi" }, { config: { time_zone: "Europe/Helsinki" } },
    { devices: { [DEVICE]: { name: "New forest" } } }, { entities: { ...hass.entities } }, { services: {} },
  ]) {
    const before = draws;
    hass = { ...hass, ...change };
    card.hass = hass;
    assert.equal(draws, before + 1, Object.keys(change)[0]);
  }
  assert.match(card.shadowRoot.innerHTML, /New forest/);
  assert.match(card.shadowRoot.innerHTML, /Kantarelli/);
});
