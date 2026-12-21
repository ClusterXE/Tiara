import { test, expect } from "@playwright/test";
test("create, gather, craft, build, combat, save and load from PostgreSQL", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await click("Новая игра");
  await click("Создать мир");
  await page.locator("input").fill("433215");
  await click("Начать игру");
  await expect(page.getByText("E • Древесина")).toBeVisible({ timeout: 20000 });
  const key = (s: string) => page.keyboard.press(s);
  await key("F3");
  await expect(page.locator("pre")).toContainText("FPS");
  const stats = await page.locator("pre").innerText();
  console.log(stats);
  expect(Number(stats.match(/(\d+) calls/)?.[1])).toBeLessThan(1500);
  expect(Number(stats.match(/(\d+) tris/)?.[1])).toBeLessThan(1500000);
  await key("m");
  await expect(page.locator(".chart")).toBeVisible();
  await key("Escape");
  for (const k of "eeecb") await key(k);
  await expect(page.locator(".hud")).toContainText("Победите");
  await key("Backquote");
  await page.locator("form input").fill("tp 4 -4");
  await key("Enter");
  await key("Escape");
  for (let i = 0; i < 3; i++) {
    await key("Space");
    await page.waitForTimeout(480);
  }
  await expect(page.locator(".hud")).toContainText("освоен");
  await key("Escape");
  await click("Сохранить и выйти");
  await expect(page.locator("h1")).toBeVisible();
  await page.evaluate(() => localStorage.clear());
  const loaded = page.waitForResponse((r) => r.url().endsWith("/api/saves"));
  await page.reload();
  expect((await loaded).ok()).toBeTruthy();
  await click("Загрузить игру");
  await page.getByRole("button", { name: /Эйра/ }).click();
  await expect(page.locator(".hud")).toContainText("освоен", {
    timeout: 15000,
  });
  expect(errors).toEqual([]);
});
