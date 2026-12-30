import { expect, test } from "@playwright/test";

/**
 * Smoke suite for the static export in out/ (the exact artifact Vercel ships).
 *
 * Goal: catch "the deploy is broken" mistakes in seconds — routing, SEO
 * plumbing, structured data, media pipeline, consent — not exhaustive
 * coverage. Data comes from src/content/*.ts, so assertions target
 * structure and invariants, never specific sample strings.
 *
 * Never runs on Vercel; see docs/adr/0014-testing-and-telemetry.md.
 */

const SITE_URL = "https://www.smlynski.pl";

test.describe("page shell", () => {
  test("home loads with the site title and lang=pl", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Sebastian Młyński/);
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("every header nav link resolves to a page with an h1", async ({ page }) => {
    await page.goto("/");
    const hrefs = await page
      .locator("header a[href^='/']")
      .evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute("href")))]);
    expect(hrefs.length).toBeGreaterThan(3);
    for (const href of hrefs) {
      const response = await page.goto(href!);
      expect(response?.status(), `${href} should return 200`).toBe(200);
      await expect(
        page.getByRole("heading", { level: 1 }),
        `${href} should have a visible h1`,
      ).toBeVisible();
    }
  });

  test("header and footer render on home", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("header")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
  });
});

test.describe("SEO plumbing", () => {
  // Next.js normalizes the home canonical to the bare origin (no slash).
  const canonicalCases: Array<[string, string]> = [
    ["/", SITE_URL],
    ["/projects", `${SITE_URL}/projects`],
    ["/offer", `${SITE_URL}/offer`],
    ["/contact", `${SITE_URL}/contact`],
  ];

  for (const [path, canonical] of canonicalCases) {
    test(`canonical on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        canonical,
      );
    });
  }

  test("404 page has no canonical (must not claim to be a real page)", async ({
    page,
  }) => {
    await page.goto("/definitely-not-a-page");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  });

  test("social card + icons are emitted (og:image, og:site_name, twitter)", async ({
    page,
  }) => {
    await page.goto("/offer");
    // No page-specific ogImage on the listing — the default card applies.
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      `${SITE_URL}/og-default.jpg`,
    );
    await expect(page.locator('meta[property="og:site_name"]')).toHaveCount(1);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
      "href",
      "/apple-touch-icon.png",
    );
  });

  test("sitemap.xml: all URLs on the www https host, includes slugs", async ({
    request,
  }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain(`<loc>${SITE_URL}/</loc>`);
    expect(body).toContain(`<loc>${SITE_URL}/projects</loc>`);
    expect(body).toContain(`${SITE_URL}/projects/`); // at least one slug
    expect(body).toContain(`${SITE_URL}/offer/`); // at least one slug
    // Every URL must be canonical-host https — catches a reverted siteUrl.
    expect(body).not.toMatch(/<loc>http:\/\//);
    expect(body).not.toMatch(/<loc>https:\/\/(?!www\.smlynski\.pl)/);
    const estimatedProject = body.match(
      /<url>\s*<loc>https:\/\/www\.smlynski\.pl\/projects\/schody-gdansk-jasinskiego<\/loc>[\s\S]*?<\/url>/,
    );
    expect(estimatedProject).not.toBeNull();
    expect(estimatedProject![0]).not.toContain("<lastmod>");
  });

  test("robots.txt points at the www sitemap", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  test("LocalBusiness JSON-LD parses with a real address", async ({ page }) => {
    await page.goto("/");
    const raw = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    expect(raw).toBeTruthy();
    const data = JSON.parse(raw!);
    expect(data["@type"]).toBe("HomeAndConstructionBusiness");
    expect(data.address.addressLocality).toBeTruthy();
    expect(data.address.addressCountry).toBe("PL");
  });
});

test.describe("detail pages", () => {
  test("project detail: canonical, breadcrumb JSON-LD, gallery", async ({ page }) => {
    await page.goto("/projects");
    // Enter the first project from the listing (content-driven, no hardcoded slug).
    await page.locator("main a[href^='/projects/']").first().click();
    await expect(page).toHaveURL(/\/projects\/[a-z0-9-]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`^${SITE_URL}/projects/[a-z0-9-]+$`),
    );

    const crumb = await page.evaluate(() => {
      // hasText filters ignore <script> contents, so match in page JS instead.
      const raw = [...document.querySelectorAll('script[type="application/ld+json"]')]
        .map((s) => s.textContent)
        .find((text) => text?.includes("BreadcrumbList"));
      return raw ? JSON.parse(raw) : null;
    });
    expect(crumb).toBeTruthy();
    expect(crumb["@type"]).toBe("BreadcrumbList");
    expect(crumb.itemListElement).toHaveLength(3);
    // First crumb is home on the canonical host; the last crumb is the
    // current page and MUST carry its own item URL — Google's breadcrumb
    // guidance (see docs/adr/0017-seo-canonicals.md).
    expect(crumb.itemListElement[0].item).toBe(`${SITE_URL}/`);
    expect(crumb.itemListElement.at(-1).item).toMatch(
      new RegExp(`^${SITE_URL}/projects/[a-z0-9-]+$`),
    );
  });

  test("offer detail renders with canonical + h1", async ({ page }) => {
    await page.goto("/offer");
    await page.locator("main a[href^='/offer/']").first().click();
    await expect(page).toHaveURL(/\/offer\/[a-z0-9-]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`^${SITE_URL}/offer/[a-z0-9-]+$`),
    );
  });

  test("missing project slug returns 404, not an empty shell", async ({ page }) => {
    const response = await page.goto("/projects/nie-ma-takiego");
    expect(response?.status()).toBe(404);
  });
});

test.describe("media pipeline", () => {
  test("hero uses <picture> with a WebP source and a jpg fallback", async ({
    page,
  }) => {
    await page.goto("/");
    const webp = page.locator('picture source[type="image/webp"]').first();
    await expect(webp).toHaveAttribute("srcset", /^\/optimized\/images\//);
    // The <img> fallback keeps the original path for legacy browsers.
    const img = page.locator("picture img").first();
    await expect(img).toHaveAttribute("src", /^\/images\//);
  });

  test("the hero preloads the same responsive WebP sources it displays", async ({
    page,
  }) => {
    await page.goto("/");
    const source = page.locator('picture source[type="image/webp"]').first();
    const preload = page.locator('link[rel="preload"][as="image"][imagesrcset]');
    await expect(preload).toHaveAttribute(
      "imagesrcset",
      (await source.getAttribute("srcset"))!,
    );
    await expect(preload).toHaveAttribute("imagesizes", "100vw");
    await expect(preload).not.toHaveAttribute("href", /hero-image\.jpg$/);
  });

  test("the browser selects responsive static files instead of Next image optimization", async ({
    page,
  }) => {
    const imageRequests: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "image") imageRequests.push(request.url());
    });
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/");
    const hero = page.locator("section picture img").first();
    await expect(hero).toBeVisible();
    await expect
      .poll(() => hero.evaluate((image: HTMLImageElement) => image.currentSrc))
      .toContain("/optimized/images/");
    const small = await hero.evaluate((image: HTMLImageElement) => image.currentSrc);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect
      .poll(() => hero.evaluate((image: HTMLImageElement) => image.currentSrc))
      .toMatch(/-1920\.webp$/);
    const large = await hero.evaluate((image: HTMLImageElement) => image.currentSrc);
    expect(small).toMatch(/-640\.webp$/);
    expect(large).toMatch(/-1920\.webp$/);
    expect(
      imageRequests.some((url) => new URL(url).pathname.startsWith("/_next/image")),
    ).toBe(false);
    expect(
      imageRequests.some((url) => new URL(url).pathname === "/images/hero-image.jpg"),
    ).toBe(false);
  });

  test("every image on the projects listing points into /images or /optimized", async ({
    page,
  }) => {
    await page.goto("/projects");
    const srcs = await page
      .locator("main img")
      .evaluateAll((imgs) => imgs.map((i) => i.getAttribute("src")));
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) {
      expect(src).toMatch(/^\/(images|optimized)\//);
    }
  });
});

test.describe("new portfolio projects", () => {
  const galleries = [
    { slug: "lazienka-i-wnetrza-bakowo-forsycji", count: 7, date: "2025-09-04" },
    {
      slug: "schody-gdansk-jasinskiego",
      count: 7,
      date: "2026-10",
      label: "Data orientacyjna:",
    },
    { slug: "lazienka-i-korytarz-jelenska-huta", count: 5, date: "2026-12-04" },
    { slug: "wykonczenie-wnetrz-jagodnik", count: 6, date: "2025-06-16" },
  ];

  test("home project cards hide photo dates but keep known completion dates", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator('section[aria-labelledby="latest-projects-heading"]');
    const photoProject = section.locator("article").filter({
      has: page.locator('a[href="/projects/lazienka-i-korytarz-jelenska-huta"]'),
    });
    await expect(photoProject).toBeVisible();
    await expect(photoProject.locator("time")).toHaveCount(0);
    await expect(photoProject).toContainText("Jeleńska Huta");
    const estimatedProject = section.locator("article").filter({
      has: page.locator('a[href="/projects/schody-gdansk-jasinskiego"]'),
    });
    await expect(estimatedProject.locator("time")).toHaveAttribute(
      "datetime",
      "2026-10",
    );
    await expect(estimatedProject.locator("time")).toHaveText(
      "Data orientacyjna: październik 2026",
    );
    const completedProject = section.locator("article").filter({
      has: page.locator('a[href="/projects/wykonczenie-wnetrza-mieszkania"]'),
    });
    await expect(completedProject.locator("time")).toHaveAttribute(
      "datetime",
      "2024-06-11",
    );
  });

  test("galleries serve all photos as static WebP, including the lightbox", async ({
    page,
    request,
  }) => {
    const optimizedRequests: string[] = [];
    page.on("request", (req) => {
      if (new URL(req.url()).pathname.startsWith("/_next/image")) {
        optimizedRequests.push(req.url());
      }
    });

    for (const project of galleries) {
      const response = await page.goto(`/projects/${project.slug}`);
      expect(response?.status()).toBe(200);
      await expect(
        page.locator('section[aria-labelledby="details-heading"]'),
      ).not.toContainText(
        /w trakcie prac|na etapie prac|przygotowywan[ey] do dalszego/i,
      );
      const images = page.locator('section[aria-labelledby="gallery-heading"] img');
      await expect(images).toHaveCount(project.count);
      await images.first().scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          images.first().evaluate((image: HTMLImageElement) => image.currentSrc),
        )
        .toContain("/optimized/images/projects/");
      const sources = await images.evaluateAll((elements) =>
        elements.map((image) => image.getAttribute("src")),
      );
      for (const src of sources) {
        expect(src).toMatch(/^\/images\/projects\/.*\.webp$/);
        const imageResponse = await request.get(src!);
        expect(imageResponse.status(), src!).toBe(200);
        expect(imageResponse.headers()["content-type"]).toContain("image/webp");
      }
      await page.getByRole("button", { name: /Powiększ zdjęcie 1/ }).click();
      await expect(page.getByRole("dialog").locator("img")).toHaveAttribute(
        "src",
        sources[0]!,
      );
      await expect
        .poll(() =>
          page
            .getByRole("dialog")
            .locator("img")
            .evaluate((image: HTMLImageElement) => image.currentSrc),
        )
        .toContain("/optimized/images/projects/");
      await page.getByRole("button", { name: "Zamknij podgląd" }).click();
      const date = page.locator("main header time");
      if (project.date) {
        await expect(date).toHaveAttribute("datetime", project.date);
        await expect(date).toContainText(project.label ?? "Zdjęcia:");
        if (project.label) {
          await expect(date).toHaveText("Data orientacyjna: październik 2026");
        }
      } else {
        await expect(date).toHaveCount(0);
      }
    }
    expect(optimizedRequests).toEqual([]);
  });

  test("project dates are ordered consistently, including estimated months", async ({
    page,
    request,
  }) => {
    await page.goto("/projects");
    const entries: Array<{ href: string | null; date: string | null }> = [];
    const next = page.getByRole("button", { name: "Następna strona" });
    while (true) {
      entries.push(
        ...(await page.locator("main article").evaluateAll((articles) =>
          articles.map((article) => ({
            href: article.querySelector("a")?.getAttribute("href") ?? null,
            date: article.querySelector("time")?.getAttribute("datetime") ?? null,
          })),
        )),
      );
      if (await next.isDisabled()) break;
      await next.click();
    }
    const dates = entries.map((entry) => entry.date ?? "");
    expect(dates).toEqual([...dates].sort().reverse());
    expect(
      entries.find((entry) => entry.href === "/projects/schody-gdansk-jasinskiego"),
    ).toEqual({ href: "/projects/schody-gdansk-jasinskiego", date: "2026-10" });

    await page.goto("/");
    const home = await page
      .locator("section article a")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    expect(home).toEqual(entries.slice(0, 6).map((entry) => entry.href));

    await page.goto("/projects/remont-lazienki-gdynia-strzelcow");
    const photographed = page.locator("main header time");
    await expect(photographed).toHaveAttribute("datetime", "2025-12-04");
    await expect(photographed).toContainText("Zdjęcia:");

    await page.goto("/projects/wykonczenie-wnetrza-mieszkania");
    const completed = page.locator("main header time");
    await expect(completed).toHaveAttribute("datetime", "2024-06-11");
    await expect(completed).not.toContainText("Zdjęcia:");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const project of galleries) {
      const entry = sitemap
        .split("<url>")
        .find((item) => item.includes(`${SITE_URL}/projects/${project.slug}</loc>`));
      expect(entry).toBeDefined();
      expect(entry).not.toContain("<lastmod>");
    }
    const gdynia = sitemap
      .split("<url>")
      .find((item) =>
        item.includes(`${SITE_URL}/projects/remont-lazienki-gdynia-strzelcow</loc>`),
      );
    expect(gdynia).toBeDefined();
    expect(gdynia).not.toContain("<lastmod>");
  });
});

test.describe("project highlights", () => {
  const slides = [
    {
      heading: "Doświadczenie od 2018 roku",
      image: "/images/projects/bakowo-forsycji/10322.webp",
      href: "/contact",
      link: "Porozmawiajmy o Twoim wnętrzu",
      detail: "Od 2018 roku działamy w Trójmieście",
    },
    {
      heading: "Szeroki zakres prac",
      image: "/images/projects/jagodnik/9316.webp",
      href: "/offer",
      link: "Poznaj naszą ofertę",
      detail: "Od ścian i sufitów po podłogi i łazienki",
    },
    {
      heading: "Dbałość o detale",
      image: "/images/projects/gdansk-jasinskiego/24671.webp",
      href: "/projects/schody-gdansk-jasinskiego",
      link: "Zobacz schody w Gdańsku",
      detail: "Wykończenie krawędzi schodów",
    },
    {
      heading: "Praktyczne rozwiązania",
      image: "/images/projects/jelenska-huta-jarzebinowa/26103.webp",
      href: "/projects/lazienka-i-korytarz-jelenska-huta",
      link: "Zobacz łazienkę w Jeleńskiej Hucie",
      detail: "Wnęki w strefie prysznica",
    },
  ];

  for (const path of ["/", "/about"]) {
    for (const width of [375, 1440]) {
      test(`shows real project details on ${path} at ${width}px`, async ({
        page,
        request,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        const imageRequests: string[] = [];
        page.on("request", (req) => {
          if (new URL(req.url()).pathname.startsWith("/_next/image")) {
            imageRequests.push(req.url());
          }
        });
        await page.goto(path);
        const section = page.locator(
          'section[aria-labelledby="project-highlights-heading"]',
        );
        await expect(
          section.getByRole("heading", { name: "Co wyróżnia nasze realizacje" }),
        ).toBeVisible();
        await expect(page.getByText("Opinie naszych klientów")).toHaveCount(0);
        for (const slide of slides) {
          await expect(
            section.getByRole("button", { name: slide.heading }),
          ).toBeVisible();
        }
        for (const slide of slides) {
          const button = section.getByRole("button", { name: slide.heading });
          await button.click();
          await expect(button).toHaveAttribute("aria-expanded", "true");
          await expect(section.getByText(slide.detail, { exact: false })).toBeVisible();
          const image = section.locator("img");
          await expect(image).toHaveAttribute("src", slide.image);
          await expect
            .poll(() =>
              image.evaluate((element: HTMLImageElement) => element.currentSrc),
            )
            .toContain("/optimized/images/projects/");
          const link = section.getByRole("link", { name: slide.link });
          await expect(link).toHaveAttribute("href", slide.href);
          expect((await request.get(slide.href)).status()).toBe(200);
        }
        expect(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth,
          ),
        ).toBe(true);
        expect(imageRequests).toEqual([]);
      });
    }
  }

  test("highlights photos grow on desktop while keeping their mobile width", async ({
    page,
  }) => {
    for (const { viewport, minWidth, maxWidth } of [
      { viewport: 375, minWidth: 342, maxWidth: 344 },
      { viewport: 1024, minWidth: 379, maxWidth: 383 },
      { viewport: 1440, minWidth: 433, maxWidth: 437 },
    ]) {
      await page.setViewportSize({ width: viewport, height: 900 });
      await page.goto("/");
      const figure = page.locator(
        'section[aria-labelledby="project-highlights-heading"] figure',
      );
      const bounds = await figure.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.width).toBeGreaterThanOrEqual(minWidth);
      expect(bounds!.width).toBeLessThanOrEqual(maxWidth);
    }
  });

  test("desktop controls appear on hover or keyboard focus without a visible pause label", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const section = page.locator(
      'section[aria-labelledby="project-highlights-heading"]',
    );
    await section.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    const controls = section.locator(".highlight-controls");
    await expect(controls).toHaveCSS("opacity", "0");
    await expect(
      section.getByText("Zatrzymaj przewijanie", { exact: true }),
    ).toHaveCount(0);
    await section.hover();
    await expect(controls).toHaveCSS("opacity", "1");
    await page.mouse.move(0, 0);
    await section.getByRole("button", { name: "Następny wyróżnik" }).focus();
    await expect(controls).toHaveCSS("opacity", "1");
  });

  test("rotation pauses on hover and with the pause button, then resumes", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/");
    const section = page.locator(
      'section[aria-labelledby="project-highlights-heading"]',
    );
    const nextImage = page.waitForResponse(
      "**/optimized/images/projects/jagodnik/9316.webp*",
    );
    await section.scrollIntoViewIfNeeded();
    await nextImage;
    await expect(
      section.getByRole("button", { name: slides[0].heading, expanded: true }),
    ).toBeVisible();
    await page.clock.runFor(100);
    await page.clock.runFor(4800);
    await expect(
      section.getByRole("button", { name: slides[0].heading, expanded: true }),
    ).toBeVisible();
    await page.clock.runFor(300);
    await expect(
      section.getByRole("button", { name: slides[1].heading, expanded: true }),
    ).toBeVisible();

    await section.hover();
    await page.clock.runFor(11000);
    await expect(
      section.getByRole("button", { name: slides[1].heading, expanded: true }),
    ).toBeVisible();
    await page.mouse.move(0, 0);
    await page.clock.runFor(5200);
    await expect(
      section.getByRole("button", { name: slides[2].heading, expanded: true }),
    ).toBeVisible();

    await section.getByRole("button", { name: "Zatrzymaj przewijanie" }).click();
    await page.mouse.move(0, 0);
    await page.clock.runFor(11000);
    await expect(
      section.getByRole("button", { name: slides[2].heading, expanded: true }),
    ).toBeVisible();
    await section.getByRole("button", { name: "Wznów przewijanie" }).click();
    await page.mouse.move(0, 0);
    await page.clock.runFor(5200);
    await expect(
      section.getByRole("button", { name: slides[3].heading, expanded: true }),
    ).toBeVisible();
  });

  test("keyboard controls remain usable with reduced motion and do not auto-rotate", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.install();
    await page.goto("/about");
    const section = page.locator(
      'section[aria-labelledby="project-highlights-heading"]',
    );
    await section.scrollIntoViewIfNeeded();
    await page.clock.runFor(11000);
    await expect(
      section.getByRole("button", { name: slides[0].heading, expanded: true }),
    ).toBeVisible();
    const next = section.getByRole("button", { name: "Następny wyróżnik" });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(
      section.getByRole("button", { name: slides[1].heading, expanded: true }),
    ).toBeVisible();
    await expect(next).toBeFocused();
    await page.clock.runFor(11000);
    await expect(
      section.getByRole("button", { name: slides[1].heading, expanded: true }),
    ).toBeVisible();
  });

  test("keyboard focus pauses rotation until focus leaves", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    const section = page.locator(
      'section[aria-labelledby="project-highlights-heading"]',
    );
    await section.scrollIntoViewIfNeeded();
    await page.keyboard.press("Tab");
    const next = section.getByRole("button", { name: "Następny wyróżnik" });
    await next.focus();
    await page.clock.runFor(11000);
    await expect(
      section.getByRole("button", { name: slides[0].heading, expanded: true }),
    ).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(
      section.getByRole("button", { name: slides[1].heading, expanded: true }),
    ).toBeVisible();
    await page.clock.runFor(11000);
    await expect(
      section.getByRole("button", { name: slides[1].heading, expanded: true }),
    ).toBeVisible();
    await page.locator("header a").first().focus();
    await page.clock.runFor(5200);
    await expect(
      section.getByRole("button", { name: slides[2].heading, expanded: true }),
    ).toBeVisible();
  });

  test("keeps the previous slide until the next image loads", async ({ page }) => {
    let releaseImage = () => {};
    const imageReady = new Promise<void>((resolve) => {
      releaseImage = resolve;
    });
    await page.route("**/optimized/images/projects/jagodnik/**", async (route) => {
      await imageReady;
      await route.continue();
    });
    await page.goto("/");
    const section = page.locator(
      'section[aria-labelledby="project-highlights-heading"]',
    );
    const requested = page.waitForRequest("**/optimized/images/projects/jagodnik/**");
    await section.getByRole("button", { name: slides[1].heading }).click();
    await requested;
    await expect(
      section.getByRole("button", { name: slides[0].heading, expanded: true }),
    ).toBeVisible();
    await expect(section.locator("img")).toHaveAttribute("src", slides[0].image);
    await expect(section.getByRole("link", { name: slides[0].link })).toHaveAttribute(
      "href",
      slides[0].href,
    );
    releaseImage();
    await expect(
      section.getByRole("button", { name: slides[1].heading, expanded: true }),
    ).toBeVisible();
    await expect(section.locator("img")).toHaveAttribute("src", slides[1].image);
    await expect(section.getByRole("link", { name: slides[1].link })).toHaveAttribute(
      "href",
      slides[1].href,
    );
  });

  test("reports an image loading failure and allows retry", async ({ page }) => {
    const pattern = "**/optimized/images/projects/jagodnik/**";
    await page.route(pattern, (route) => route.abort());
    await page.goto("/");
    const section = page.locator(
      'section[aria-labelledby="project-highlights-heading"]',
    );
    const button = section.getByRole("button", {
      name: slides[1].heading,
    });
    await button.click();
    await expect(section.getByRole("alert")).toContainText(
      "Nie udało się wczytać zdjęcia",
    );
    await expect(
      section.getByRole("button", { name: slides[0].heading, expanded: true }),
    ).toBeVisible();
    await page.unroute(pattern);
    await button.click();
    await expect(
      section.getByRole("button", { name: slides[1].heading, expanded: true }),
    ).toBeVisible();
    await expect(section.getByRole("alert")).toHaveCount(0);
  });

  test("first slide remains visible without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    const section = page.locator(
      'section[aria-labelledby="project-highlights-heading"]',
    );
    await expect(
      section.getByRole("button", { name: slides[0].heading, expanded: true }),
    ).toBeVisible();
    await expect(section.getByRole("link", { name: slides[0].link })).toHaveAttribute(
      "href",
      slides[0].href,
    );
    await context.close();
  });

  test.describe("touchscreen", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 812 } });

    test("holding pauses rotation and release or cancellation resumes it", async ({
      page,
      context,
    }) => {
      await page.clock.install();
      await page.goto("/");
      const section = page.locator(
        'section[aria-labelledby="project-highlights-heading"]',
      );
      await section.scrollIntoViewIfNeeded();
      await expect(section.locator(".highlight-controls")).toHaveCSS("opacity", "1");
      await page.clock.runFor(100);
      const box = await section.boundingBox();
      expect(box).not.toBeNull();
      const point = { x: box!.x + 25, y: Math.max(100, box!.y + 40), id: 1 };
      const cdp = await context.newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [point],
      });
      await page.clock.runFor(11000);
      await expect(
        section.getByRole("button", { name: slides[0].heading, expanded: true }),
      ).toBeVisible();
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.clock.runFor(5200);
      await expect(
        section.getByRole("button", { name: slides[1].heading, expanded: true }),
      ).toBeVisible();
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [point],
      });
      await page.clock.runFor(11000);
      await expect(
        section.getByRole("button", { name: slides[1].heading, expanded: true }),
      ).toBeVisible();
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchCancel",
        touchPoints: [],
      });
      await page.clock.runFor(5200);
      await expect(
        section.getByRole("button", { name: slides[2].heading, expanded: true }),
      ).toBeVisible();
    });
  });
});

test.describe("contact", () => {
  test("form renders its fields and submit button", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Matched by label text (Polish), not brittle ids.
    await expect(page.getByLabel(/imię i nazwisko/i)).toBeVisible();
    await expect(page.getByLabel(/e-mail/i)).toBeVisible();
    await expect(page.getByLabel(/wiadomość/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "Wyślij" })).toBeVisible();
  });

  test("click-to-call works from the sticky header", async ({ page }) => {
    await page.goto("/");
    const tel = page.locator("header a[href^='tel:']").first();
    await expect(tel).toBeVisible();
    // International format, whitespace stripped.
    await expect(tel).toHaveAttribute("href", /^tel:\+48\d{9}$/);
  });

  test("honeypot field is present, off-screen, and hidden from a11y", async ({
    page,
  }) => {
    await page.goto("/contact");
    const honeypot = page.locator("form input[name='website']");
    await expect(honeypot).toHaveCount(1);
    // Must be off-screen but NOT display:none (bots skip display:none traps).
    const styles = await honeypot.evaluate((el) => {
      const wrapper = el.closest("div[aria-hidden='true']");
      const computed = wrapper ? getComputedStyle(wrapper) : null;
      return {
        display: computed?.display,
        position: computed?.position,
        left: computed?.left,
      };
    });
    expect(styles.display).not.toBe("none");
    expect(styles.position).toBe("absolute");
    // Far off-screen to the left.
    expect(parseInt(styles.left ?? "0", 10)).toBeLessThan(-1000);
  });
});

test.describe("consent & analytics", () => {
  const banner = (page: import("@playwright/test").Page) =>
    // NB: the aria-label reads "plikach" (genitive), not "plików".
    page.getByRole("region", { name: "Informacja o plikach cookie" });

  test("accepting hides the banner and persists the cookie across reloads", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(banner(page)).toBeVisible();

    await page.getByRole("button", { name: "Akceptuję wszystkie" }).click();
    await expect(banner(page)).toBeHidden();

    const cookie = (await page.context().cookies()).find(
      (c) => c.name === "cookie-consent",
    );
    expect(cookie?.value).toBe("true");

    // Decision must survive a fresh navigation — no banner reappearing.
    await page.reload();
    await expect(banner(page)).toBeHidden();
  });

  test("rejecting also persists and never shows the banner again", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Tylko niezbędne" }).click();
    await expect(banner(page)).toBeHidden();
    await page.reload();
    await expect(banner(page)).toBeHidden();
    const cookie = (await page.context().cookies()).find(
      (c) => c.name === "cookie-consent",
    );
    expect(cookie?.value).toBe("false");
  });

  test("GA4 is not injected at all when unconfigured (local builds)", async ({
    page,
  }) => {
    // Gate on the build config (loaded from .env*.local by
    // playwright.config.ts), NOT on observed output — deciding from the
    // output would let a regression that injects gtag on an unconfigured
    // build silently self-skip.
    test.skip(
      Boolean(process.env.NEXT_PUBLIC_GA_ID),
      "GA configured in this build (NEXT_PUBLIC_GA_ID set) — gtag present by design",
    );
    await page.goto("/");
    // NEXT_PUBLIC_GA_ID unset => no gtag scripts, nothing to consent to.
    const gaCount = await page.evaluate(
      () => document.querySelectorAll("script[src*='googletagmanager']").length,
    );
    expect(gaCount).toBe(0);
  });

  test("Consent Mode v2: denied by default, granted only after accept", async ({
    page,
  }) => {
    // Gate on the build config, not on observed dataLayer contents — the
    // assertions below are meaningless (and must not fail) without GA.
    test.skip(
      !process.env.NEXT_PUBLIC_GA_ID,
      "GA not configured in this build (NEXT_PUBLIC_GA_ID unset)",
    );
    await page.goto("/");

    // NB: gtag() pushes Arguments objects (NOT arrays) onto dataLayer, so
    // these checks index positionally — Array.isArray would never match.
    // The ga-init inline script runs afterInteractive: wait for its
    // consent defaults to land before reading them.
    const sawDefaults = await page
      .waitForFunction(
        () =>
          (
            (window as unknown as { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? []
          ).some((cmd) => cmd[0] === "consent" && cmd[1] === "default"),
        undefined,
        { timeout: 5_000 },
      )
      .then(() => true)
      .catch(() => false);
    expect(sawDefaults, "ga-init should queue consent defaults").toBe(true);

    // Consent Mode v2: the default state must be denied for every category.
    const defaults = await page.evaluate(() =>
      ((window as unknown as { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? [])
        .filter((cmd) => cmd[0] === "consent" && cmd[1] === "default")
        .map((cmd) => cmd[2] as Record<string, string>),
    );
    expect(defaults.length).toBeGreaterThan(0);
    for (const state of defaults) {
      expect(state.analytics_storage).toBe("denied");
      expect(state.ad_storage).toBe("denied");
    }

    // Accepting must push a consent update granting analytics_storage.
    await page.getByRole("button", { name: "Akceptuję wszystkie" }).click();
    const granted = await page
      .waitForFunction(
        () =>
          (
            (window as unknown as { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? []
          ).some(
            (cmd) =>
              cmd[0] === "consent" &&
              cmd[1] === "update" &&
              (cmd[2] as Record<string, string> | undefined)?.analytics_storage ===
                "granted",
          ),
        undefined,
        { timeout: 5_000 },
      )
      .then(() => true)
      .catch(() => false);
    expect(granted).toBe(true);
  });
});

test.describe("cookies policy page", () => {
  test("renders, has a canonical, and is linked from the footer", async ({ page }) => {
    await page.goto("/polityka-cookies");
    await expect(page).toHaveTitle(/Polityka plików cookie/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE_URL}/polityka-cookies`,
    );
    // The cookie inventory must be described in plain language.
    await expect(page.getByText("Niezbędne", { exact: true })).toBeVisible();
    await expect(page.getByText("Statystyczne (Google Analytics)")).toBeVisible();
    // Both consent choices are explained.
    await expect(page.getByText("„Akceptuję wszystkie”")).toBeVisible();
    await expect(page.getByText("„Tylko niezbędne”")).toBeVisible();

    // Linked from the footer (discoverable for users + crawlers).
    await page.goto("/");
    await expect(page.locator("footer a[href='/polityka-cookies']")).toBeVisible();
  });

  test("cookie banner links to the cookies policy", async ({ page }) => {
    await page.goto("/");
    const banner = page.getByRole("region", { name: "Informacja o plikach cookie" });
    await expect(banner).toBeVisible();
    await expect(banner.locator("a[href='/polityka-cookies']")).toBeVisible();
  });
});
