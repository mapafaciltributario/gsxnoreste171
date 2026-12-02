import { test, expect } from "@playwright/test";
const boot = {
  user: { name: "Teste", email: "test@example.com" },
  accounts: [
    {
      id: "a",
      username: "test",
      expires_at: Date.now() + 86400000,
      profile: { followers_count: 2881, media_count: 2 },
    },
  ],
  readiness: {
    instagram: true,
    storage: true,
    media: true,
    scheduler: true,
    ai: false,
  },
  redirect_uri: "http://127.0.0.1:4173/auth/instagram/callback",
};
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => console.log("BROWSER ERROR", error.message));
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data = { data: [] };
    if (path === "/api/bootstrap") data = boot;
    if (path === "/api/accounts/sync")
      data = {
        profile: boot.accounts[0].profile,
        fetched_at: Date.now(),
        stale: false,
      };
    if (path === "/api/posts/batch") data = { ids: ["p1", "p2"] };
    await route.fulfill({ json: data });
  });
  await page.goto("/");
  await expect(page.locator(".shell")).toBeVisible();
});
test("mobile drawer scrolls independently, closes outside and on navigation", async ({
  page,
}) => {
  await page.evaluate(() => window.scrollTo(0, 200));

  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(
    page.getByRole("button", { name: "Fechar menu", exact: true }).last(),
  ).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/menu-open/);
  expect(
    await page.locator("body").evaluate((x) => getComputedStyle(x).position),
  ).toBe("fixed");
  const drawer = page.locator(".sidebar");
  const metrics = await drawer.evaluate((x) => ({
    height: x.clientHeight,
    scroll: x.scrollHeight,
  }));
  expect(metrics.scroll).toBeGreaterThan(metrics.height);
  await drawer.evaluate((x) => (x.scrollTop = x.scrollHeight));
  await expect(
    drawer.getByRole("button", { name: "Configurações", exact: true }),
  ).toBeVisible();
  await drawer
    .getByRole("button", { name: "Configurações", exact: true })
    .click();
  await expect(page.locator("body")).not.toHaveClass(/menu-open/);
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.mouse.click(375, 200);
  await expect(page.locator("body")).not.toHaveClass(/menu-open/);
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).not.toHaveClass(/menu-open/);
});
test("wizard reaches review with real progress callback and custom schedules", async ({
  page,
}) => {
  await page.evaluate(() => {
    window.lumenBlobUpload = async (path, file, progress) => {
      progress({ loaded: file.size, total: file.size, percentage: 100 });
      return { pathname: path };
    };
  });
  await page.route("**/api/uploads/prepare", (route) =>
    route.fulfill({
      json: { id: crypto.randomUUID(), pathname: "lumen/test" },
    }),
  );
  await page.route("**/api/uploads/complete", (route) =>
    route.fulfill({ json: { id: crypto.randomUUID() } }),
  );
  await page
    .getByRole("button", { name: "Nova publicação", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Vários vídeos em sequência" })
    .click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.locator("#batch-files").setInputFiles([
    {
      name: "a.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.from("video fixture"),
    },
    {
      name: "b.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.from("video fixture"),
    },
  ]);
  await expect(page.locator(".sequence-item")).toHaveCount(2);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Enviar / tentar novamente" }).click();
  await expect(page.locator("#batch-caption")).toBeVisible();
  await page.locator("#batch-caption").fill("Legenda de teste");
  await page
    .getByRole("button", { name: "Aplicar legenda e comentário a todos" })
    .click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.locator("#batch-schedule .sequence-item")).toHaveCount(2);
  await page.locator("#batch-interval").selectOption("60");
  await expect(page.locator("#batch-schedule .sequence-item")).toHaveCount(2);
  await page.getByRole("button", { name: "Confirmar cronograma" }).click();
  await expect(page.locator(".modal")).toHaveCount(0);
  await expect(page.locator(".toast").last()).toContainText(
    "Sequência agendada",
  );
});
test("no horizontal overflow and details action is reachable", async ({
  page,
}) => {
  await page.route("**/api/media?*", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: "m",
            caption: "Teste",
            media_type: "IMAGE",
            media_url: "https://example.com/image.jpg",
            timestamp: new Date().toISOString(),
            like_count: 0,
            comments_count: 0,
          },
        ],
        fetched_at: Date.now(),
      },
    }),
  );
  await page.locator('.mobile-nav [data-page="content"]').click();
  await page.locator('[data-tab="instagram"]').click();
  await expect(
    page.getByRole("button", { name: "Ver detalhes" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("detail modal shows real zero, unavailable metrics and comment replies", async ({
  page,
}) => {
  await page.route("**/api/media?*", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: "m",
            media_type: "VIDEO",
            caption: "Legenda completa",
            timestamp: new Date().toISOString(),
          },
        ],
        fetched_at: Date.now(),
      },
    }),
  );
  await page.route("**/api/media/details?*", (route) =>
    route.fulfill({
      json: {
        media: {
          id: "m",
          media_type: "VIDEO",
          caption: "Legenda completa",
          timestamp: new Date(Date.now() - 300000).toISOString(),
          like_count: 0,
          comments_count: 1,
          permalink: "https://www.instagram.com/p/test/",
        },
        metrics: { views: 100, reach: null, shares: 3, saved: null },
        fetched_at: Date.now(),
      },
    }),
  );
  await page.route("**/api/comments?*", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: "c",
            username: "comentador",
            text: "Comentário real na fixture",
            timestamp: new Date().toISOString(),
          },
        ],
        fetched_at: Date.now(),
      },
    }),
  );
  let action = null;
  await page.route("**/api/comments/action", async (route) => {
    action = route.request().postDataJSON();
    await route.fulfill({ json: { id: "response" } });
  });
  await page.locator('.mobile-nav [data-page="content"]').click();
  await page.locator('[data-tab="instagram"]').click();
  await page.getByRole("button", { name: "Ver detalhes" }).click();
  await expect(page.locator(".detail-stats")).toContainText("Indisponível");
  await expect(page.locator("[data-elapsed]")).toContainText(
    "Publicado há 5 minutos",
  );
  await expect(page.locator(".real-comment")).toContainText("@comentador");
  await page.getByRole("button", { name: "Responder", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Resposta", exact: true })
    .fill("Resposta do titular");
  await page
    .getByRole("button", { name: "Enviar resposta", exact: true })
    .click();
  await expect.poll(() => action?.message).toBe("Resposta do titular");
  expect(action.action).toBe("reply");
});
test("responsive layouts remain within the viewport and X closes drawer", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page
      .locator(
        width <= 740
          ? '.mobile-nav [data-page="content"]'
          : '.sidebar [data-page="content"]',
      )
      .click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.locator(".sidebar-close").click();
  await expect(page.locator("body")).not.toHaveClass(/menu-open/);
});
