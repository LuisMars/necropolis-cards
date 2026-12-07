// Set the value behind a choice control (the hidden native <select> that
// choice.js keeps as the source of truth) and say so as the control does.
// Tests of the visible controls click them; this is for setting up state.
export async function chosen(page, selector, value) {
  await page.$eval(selector, (s, v) => {
    const o = typeof v === "object" ? s.options[v.index] : [...s.options].find(x => x.value === v);
    if (!o) throw new Error(`no option ${JSON.stringify(v)} in ${s.id || s.dataset.act}`);
    s.value = o.value;
    s.dispatchEvent(new Event("input", { bubbles: true }));
    s.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
  await page.waitForTimeout(60);
}
