import { test } from "./support/fixtures";
for (const who of ["admin", "officer"] as const) test("shot " + who, async ({ page, app }) => {
  await app.open(who, "/admin");
  await page.locator("table").first().locator("tbody tr").first().waitFor();
  await page.waitForTimeout(800);
  await page.screenshot({ path: "/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-61/sbs/shot-" + test.info().project.name + "-" + who + ".png", fullPage: true, animations: "disabled" });
});
