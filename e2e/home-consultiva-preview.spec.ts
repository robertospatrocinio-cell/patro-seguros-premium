import { expect, test } from "@playwright/test";

// Usar com o servidor local em execução ou HOME_PREVIEW_URL apontando
// para a origem de revisão. Não enviar leads nem abrir conversas reais.
const origin = process.env.HOME_PREVIEW_URL ?? "http://localhost:8080";
for (const width of [360, 768, 1440]) {
  test(`prévia consultiva: navegação e contato a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => localStorage.setItem("patro-cookies-accepted", "false"));
    await page.goto(new URL("/previa/home-consultiva", origin).href);
    const main = page.locator("main").filter({ has: page.locator("#hc-title") });
    await expect(main.getByRole("heading", { level: 1 })).toHaveText("Seguros para você, sua família e sua empresa.");
    const pillars = main.getByRole("region", { name: "Soluções principais" });
    const products = [["Seguro Auto", "/seguro-auto"], ["Seguro Residencial", "/seguro-residencial"], ["Planos de Saúde", "/planos-de-saude"]] as const;
    for (const [name, path] of products) {
      await expect(pillars.getByRole("heading", { name, exact: true })).toBeVisible();
      await expect(pillars.getByRole("link", { name: new RegExp(name) })).toHaveAttribute("href", path);
    }
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const nav = page.getByRole("navigation", { name: "Navegação principal", exact: true });
    if (width < 1160) {
      const menu = page.getByRole("button", { name: "Abrir menu" });
      await menu.focus(); await page.keyboard.press("Enter");
      await expect(nav).toBeVisible(); await page.keyboard.press("Escape");
      await expect(menu).toBeFocused(); await menu.click();
    }
    for (const [name, path] of products) {
      await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("href", path);
    }
    await nav.getByRole("link", { name: "Empresas", exact: true }).click();
    await expect(page).toHaveURL(/#empresas$/);
    await expect(main.locator("#empresas a[href='/seguro-empresarial']")).toBeVisible();
    const question = main.locator("summary").first();
    await question.focus(); await page.keyboard.press("Enter");
    await expect(main.locator("details[open]")).toHaveCount(1);
    await expect(main.getByRole("link", { name: "Falar pelo WhatsApp" })).toHaveAttribute("href", "https://wa.me/551151997500");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await main.getByRole("link", { name: "Enviar solicitação pelo site" }).click();
    await expect(page.getByRole("form", { name: "Enviar mensagem para a Patro Seguros" })).toBeVisible();
  });
}
