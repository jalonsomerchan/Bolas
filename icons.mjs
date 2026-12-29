import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const b = await chromium.launch();
const p = await b.newPage();
await p.setContent(
  "<style>body{margin:0}</style>" + readFileSync("public/favicon.svg", "utf8"),
);
for (const size of [192, 512]) {
  await p.locator("svg").evaluate((e, s) => {
    e.style.width = e.style.height = s + "px";
  }, size);
  await p
    .locator("svg")
    .screenshot({ omitBackground: true, path: "public/icon-" + size + ".png" });
}
await b.close();
