import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const output = resolve(process.argv[2] ?? "_site");
const { origin } = JSON.parse(await readFile(new URL("../src/_data/site.json", import.meta.url), "utf8"));
const languages = { en: "", de: "/de", fr: "/fr", es: "/es", it: "/it", "zh-Hans": "/zh-hans" };
const articles = ["hiit", "tabata", "emom", "interval-training", "boxing"];
const routes = ["/", "/training-guide/", "/contact/", "/legal-notice/", "/privacy/",
  ...articles.map((article) => `/training-guide/${article}/`)];

function artifact(path) {
  return readFile(resolve(output, `.${path}`), "utf8");
}

for (const name of ["CNAME", "app-ads.txt", "robots.txt"]) {
  assert.equal(await artifact(`/${name}`), await readFile(name, "utf8"), `${name} differs from its source`);
}
const sitemapDirectives = (await artifact("/robots.txt")).split(/\r?\n/).filter((line) => /^Sitemap:/i.test(line));
assert.deepEqual(sitemapDirectives, [`Sitemap: ${origin}/sitemap.xml`]);

const sitemap = await artifact("/sitemap.xml");
const sitemapLinks = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => url);
const listed = new Set(sitemapLinks);
assert.equal(listed.size, sitemapLinks.length, "Duplicate sitemap URLs");
assert.equal(listed.size, Object.keys(languages).length * routes.length, "Unexpected number of sitemap URLs");

for (const [language, prefix] of Object.entries(languages)) {
  for (const route of routes) {
    const path = `${prefix}${route}`;
    const url = `${origin}${path}`;
    const html = await artifact(`${path}index.html`);
    assert.ok(listed.has(url), `Missing sitemap URL ${url}`);
    assert.ok(html.includes(`<html lang="${language}">`), `Wrong language on ${path}`);
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`), `Wrong canonical on ${path}`);
    assert.ok(html.includes(`<meta property="og:url" content="${url}">`), `Wrong Open Graph URL on ${path}`);
    const socialImage = html.match(/<meta property="og:image" content="([^"]+)">/)?.[1];
    assert.ok(socialImage?.startsWith(`${origin}/`), `Wrong Open Graph image URL on ${path}`);
    assert.doesNotMatch(html, /<meta\b[^>]*\bname="(?:robots|googlebot|bingbot)"[^>]*\bnoindex\b/i, `Unexpected noindex on ${path}`);
    for (const [alternate, target] of Object.entries({ ...languages, "x-default": "" })) {
      assert.ok(html.includes(`hreflang="${alternate}" href="${origin}${target}${route}"`), `Missing ${alternate} hreflang on ${path}`);
    }
    if (route === "/" || route.startsWith("/training-guide/") && route !== "/training-guide/") {
      const schemaType = route === "/" ? "SoftwareApplication" : "Article";
      const schemas = Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
        ([, json]) => JSON.parse(json));
      assert.ok(
        schemas.some((schema) => schema["@type"] === schemaType && schema.inLanguage === language &&
          (schema.url ?? schema.mainEntityOfPage) === url && schema.image === socialImage),
        `Missing or invalid ${schemaType} on ${path}`
      );
    }
  }
}

for (const [from, to, fragment] of [
  ["/contact.html", "/contact/", "#contacts2-z"],
  ["/kontakt.html", "/de/contact/", "#contacts2-10"],
  ["/training-guide/boxing-training/index.html", "/training-guide/boxing/", ""]
]) {
  const html = await artifact(from);
  assert.ok(html.includes(`<link rel="canonical" href="${origin}${to}">`) && html.includes(`href="${to}"`) &&
    html.includes(fragment), `Missing redirect or fallback on ${from}`);
}

const errorPage = await artifact("/404.html");
assert.ok(errorPage.includes('<meta name="robots" content="noindex">') && errorPage.includes('href="/"'), "Invalid 404 page");
assert.ok(!listed.has(`${origin}/404.html`), "404 page should be absent from the sitemap");
for (const asset of ["/assets/relaunch/site.css", "/assets/relaunch/site.js", "/assets/relaunch/itimer-app-icon.png"]) {
  assert.ok((await artifact(asset)).length, `Missing release asset ${asset}`);
}

console.log(`Checked ${Object.keys(languages).length * routes.length} localized pages, sitemap, redirects, 404 and release assets.`);
