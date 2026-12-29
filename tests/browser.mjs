import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4188, strictPort: true },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(4500);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const state = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("bolas.v1")));
  const tube = (i) => page.locator(".tube").nth(i).click();
  const settle = async () => {
    await page.locator(".flight").waitFor({ state: "hidden" });
    await page.waitForTimeout(100);
  };
  await page.goto("http://127.0.0.1:4188/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await page.locator(".trophy").waitFor();
  await page.waitForTimeout(120);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.getByText("Mejores marcas").waitFor();
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    const pad = {
      axes: [0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    };
    Object.defineProperty(navigator, "getGamepads", { value: () => [pad] });
    pad.buttons[0].pressed = true;
  });
  await page.waitForTimeout(140);
  await page.evaluate(
    () => (navigator.getGamepads()[0].buttons[0].pressed = false),
  );
  await page.getByText("Mejores marcas").waitFor();
  await page.keyboard.press("Escape");
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1280, 800],
    [1920, 1080],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height });
    for (const name of ["Fácil", "Normal", "Difícil", "Experto"]) {
      await click(name);
      if (await page.locator("dialog").count()) await click("Empezar");
      await page.waitForTimeout(100);
      const valid = await page.evaluate(() =>
        [...document.querySelectorAll(".glass")].every((g) => {
          const t = g.getBoundingClientRect();
          return (
            t.top >= 0 &&
            t.bottom <= innerHeight &&
            t.left >= 0 &&
            t.right <= innerWidth &&
            t.width > 22 &&
            [...g.querySelectorAll(".slot")].every((e) => {
              const r = e.getBoundingClientRect();
              return r.top >= t.top && r.bottom <= t.bottom;
            })
          );
        }),
      );
      assert(valid, name + " " + width);
      await click("Inicio");
    }
    console.log(width, height, "OK");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Cómo jugar");
  for (const i of [0, 1, 2, 0]) {
    await tube(i);
    await settle();
  }
  await click("Elegir dificultad");
  await click("Fácil");
  await click("Empezar");
  await tube(0);
  await tube(1);
  assert.equal((await state()).game.moves.length, 0);
  await click("Pista");
  const [a, d] = (await state()).game.solution[0];
  await page.evaluate(
    ([a, d]) => {
      const t = document.querySelectorAll(".tube");
      for (const i of [d, a, d, a, d]) t[i].click();
    },
    [a, d],
  );
  await settle();
  assert.equal((await state()).game.moves.length, 1);
  await page.reload();
  await page.locator(".resume").click();
  await click("Deshacer");
  assert.equal((await state()).game.moves.length, 0);
  const game = (await state()).game;
  await tube(a);
  await tube(game.board.length - 1);
  await page.reload();
  await page.locator(".resume").click();
  assert.equal((await state()).game.moves.length, 1);
  await click("Pista");
  await page.locator(".lit").waitFor();
  await click("Reiniciar");
  await page.locator("dialog .primary").click();
  assert.equal((await state()).game.moves.length, 0);
  for (const [i, [a, d]] of game.solution.entries()) {
    await click("Pista");
    assert.equal(
      await page.locator(".tube").nth(a).getAttribute("aria-pressed"),
      "true",
    );
    await tube(d);
    await settle();
    if (i + 1 < game.solution.length) {
      const board = (await state()).game.board;
      assert.deepEqual(
        await page
          .locator(".tube")
          .evaluateAll((t) => t.map((x) => x.querySelectorAll(".slot").length)),
        board.map((t) => t.length),
      );
    }
  }
  await page.getByText("¡Victoria!").waitFor();
  assert.equal((await state()).stats[0].wins, 1);
  assert.deepEqual(errors, []);
  console.log("Offline, tutorial, bloqueo, guardado, pistas y victoria OK");
} finally {
  await browser.close();
  await server.close();
}
