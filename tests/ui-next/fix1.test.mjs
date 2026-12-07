/** Fix round 1: roster preview position, wizard words, em dashes, zero figures. Run under the shared browser lock. */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, launch, open, sample } from "./helpers.mjs";

let srv, browser;
before(async () => { srv = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); srv?.stop(); });

const fresh = async (hash, lang = "en", width = 1280) => {
  const p = await open(browser, srv.base, { hash: "gatherings", lang, width });
  await sample(p);
  await p.evaluate((h) => NC.go(h), hash);
  return p;
};
const body = (p) => p.evaluate(() => document.body.innerText);

test("C18: roster preview starts at 340 px or less at 1280, EN and ES, one filled action", async () => {
  for (const lang of ["en", "es"]) {
    const p = await fresh("gatherings/roster", lang);
    await p.waitForSelector("#wb-pages:not([hidden]) .wb-page");
    const top = await p.evaluate(() => Math.round(document.getElementById("wb-pages").getBoundingClientRect().top + scrollY));
    assert.ok(top <= 340, `${lang}: preview top ${top}`);
    assert.equal(await p.locator("main .btn.primary, main .btn[data-kind=primary], main [data-act=print]").count(), 1);
    await p.context().close();
  }
});

test("K16/L4/A18: wizard says what is added, uses the book term, and has no em dash", async () => {
  for (const lang of ["en", "es"]) {
    const p = await fresh("gatherings/campaign", lang);
    await p.click('[data-act="cp-start"]');
    await p.click('[data-act="cp-wizard"]');
    await p.waitForSelector("#dlg-wz");
    const t = await p.textContent("#dlg-wz");
    assert.ok(!/\+0\b/.test(t), "no +0");
    assert.match(t, lang === "en" ? /No obols added yet/ : /Aún no se añadió ningún óbolo/);
    assert.match(t, lang === "en" ? /The leader was Shattered/ : /El líder fue Hecho añicos/);
    assert.ok(!/Destrozado/.test(t));
    assert.ok(!/ — /.test(t));
    await p.context().close();
  }
});

test("A18/K3: campaign page has no em dash in rule text and no bare 'none' deploy column", async () => {
  const p = await fresh("gatherings/campaign");
  await p.click('[data-act="cp-start"]');
  await p.waitForSelector("#cp-treasury-b, .cp-deps");
  assert.ok(!/ — /.test(await body(p)));
  assert.equal(await p.locator(".cp-deps.one").count(), 1);
  await p.context().close();
});

test("C5: Play shows the turn once (header), no duplicate in the page", async () => {
  const p = await fresh("gatherings/play");
  await p.waitForSelector(".pl");
  assert.equal(await p.locator(".pl .pl-turn").count(), 0);
  assert.ok(!/ — /.test(await body(p)));
  await p.context().close();
});
