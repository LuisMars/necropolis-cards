import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, EXAMPLE_LINK } from "./helpers.js";
import { decodeLink } from "../web/js/builder/codec.js";
import { copyGathering } from "../web/js/builder/gathering.js";
import { encodeShare, decodeShare, shareUrl, sharePayload, isShare } from "../web/js/builder/share.js";
import { createStore, memoryStorage } from "../web/js/builder/store.js";

function campaignGathering() {
  const { gathering: g } = decodeLink(EXAMPLE_LINK, catalog);
  g.name = "Ossuary Ñandú ☠";
  g.models[1].name = "Bonebag";
  g.treasury = 120;
  g.history = Array.from({ length: 8 }, (_, i) => ({ type: "battle", n: i, note: "Won against the Pale Court at dusk" }));
  return g;
}

test("share link round-trips a whole gathering", async () => {
  const g = campaignGathering();
  const back = await decodeShare(await shareUrl(g, "https://example.org/app/"));
  assert.deepEqual(back, g);
});

test("share link stays small enough for a URL", async () => {
  const p = await encodeShare(campaignGathering());
  assert.ok(p.length < 3000, `payload is ${p.length} chars`);
  assert.match(p, /^[A-Za-z0-9_-]+$/);
});

test("share payload is found in a URL, a hash or pasted text, and junk is refused", async () => {
  const p = await encodeShare(campaignGathering());
  assert.equal(sharePayload(`https://x.org/#import=${p}`), p);
  assert.equal(sharePayload(`import=${p}`), p);
  assert.ok(isShare(`#import=${p}`));
  assert.equal(sharePayload("c1;pl0"), null);
  assert.equal(await decodeShare("#import=AAAA"), null);
  assert.equal(await decodeShare("#import=%%%"), null);
  assert.equal(await decodeShare(`#import=${await encodeShare({ a: 1 })}`), null);
});

test("import as a copy gets a fresh id and keeps the campaign; the saved one is untouched", () => {
  const store = createStore(memoryStorage());
  const g = campaignGathering();
  store.save(g);
  const copy = copyGathering(g, "Ossuary (copy)");
  copy.treasury = 5;
  store.save(copy);
  assert.notEqual(copy.id, g.id);
  assert.equal(store.list().length, 2);
  assert.equal(store.get(g.id).treasury, 120);
  assert.deepEqual(copy.history, g.history);
  assert.notEqual(copy.history, g.history);
});
