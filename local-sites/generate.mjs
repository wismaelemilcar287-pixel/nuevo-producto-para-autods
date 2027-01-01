#!/usr/bin/env node
// Genera una landing page HTML por cada ficha de negocio.
//
// Uso:
//   node local-sites/generate.mjs                  -> todas las fichas de local-sites/businesses/*.json
//   node local-sites/generate.mjs ruta/ficha.json  -> solo las fichas indicadas
//
// Salida: local-sites/dist/<slug>/index.html (página única, sin dependencias externas).

import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const businessesDir = path.join(here, "businesses");
const outDir = path.join(here, "dist");

const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const slugify = (text) =>
  String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "negocio";

const telHref = (phone) => "tel:" + String(phone).replace(/[^+\d]/g, "");

const safeUrl = (value, fallback) => (/^https:\/\//i.test(value ?? "") ? value : fallback);

const accentColor = (value) => (/^#[0-9a-f]{6}$/i.test(value ?? "") ? value : "#1f6feb");

const stars = (rating) => {
  const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return "★".repeat(n) + "☆".repeat(5 - n);
};

function validate(business) {
  const problems = [];
  if (!business.name) problems.push("falta 'name'");
  if (!business.phone && !business.address) problems.push("falta 'phone' o 'address'");
  if (problems.length) throw new Error(problems.join(", "));
}

function render(b) {
  const accent = accentColor(b.color);
  const year = new Date().getFullYear();
  const tagline =
    b.tagline || [b.category, b.city && `en ${b.city}`].filter(Boolean).join(" ");

  const rating = Number(b.rating);
  const hasRating = Number.isFinite(rating) && rating > 0;
  const ratingLine = hasRating
    ? `<p class="rating"><span class="stars">${stars(rating)}</span> ${rating.toFixed(1)}${
        b.reviewCount ? ` · ${esc(b.reviewCount)} reseñas` : ""
      }</p>`
    : "";

  const mapsSearch = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [b.name, b.address].filter(Boolean).join(" "),
  )}`;
  const mapsUrl = safeUrl(b.mapsUrl, mapsSearch);

  const callButton = b.phone
    ? `<a class="btn primary" href="${esc(telHref(b.phone))}">Llamar ahora</a>`
    : "";

  const services = (b.services ?? []).map((s) => `<li>${esc(s)}</li>`).join("");
  const servicesSection = services
    ? `<section><div class="wrap"><h2>Servicios</h2><ul class="services">${services}</ul></div></section>`
    : "";

  const reviews = (b.reviews ?? [])
    .slice(0, 6)
    .map(
      (r) => `
        <figure class="review">
          <div class="stars" aria-label="${esc(r.rating)} de 5">${stars(r.rating)}</div>
          <blockquote>${esc(r.text)}</blockquote>
          <figcaption>${esc(r.author || "Cliente")}</figcaption>
        </figure>`,
    )
    .join("");
  const reviewsSection = reviews
    ? `<section class="alt"><div class="wrap"><h2>Lo que dicen los clientes</h2><div class="reviews">${reviews}</div></div></section>`
    : "";

  const hoursItems = Array.isArray(b.hours) ? b.hours : b.hours ? [b.hours] : [];
  const hoursBlock = hoursItems.length
    ? `<div><strong>Horario</strong><ul>${hoursItems.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></div>`
    : "";
  const addressBlock = b.address
    ? `<p><strong>Dirección</strong><br>${esc(b.address)}</p>`
    : "";
  const phoneBlock = b.phone
    ? `<p><strong>Teléfono</strong><br><a href="${esc(telHref(b.phone))}">${esc(b.phone)}</a></p>`
    : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(b.name)}${b.city ? ` · ${esc(b.city)}` : ""}</title>
<meta name="description" content="${esc(tagline)}">
<style>
:root{--accent:${accent};--ink:#1b1f24;--muted:#5b6470;--alt:#f5f6f8}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);line-height:1.5;background:#fff}
.wrap{max-width:960px;margin:0 auto}
.hero{background:var(--accent);color:#fff;padding:64px 20px;text-align:center}
.hero h1{margin:0 0 8px;font-size:clamp(28px,6vw,48px);line-height:1.15}
.hero .tagline{margin:0 auto;max-width:640px;font-size:18px;opacity:.95}
.rating{margin:14px 0 0;font-size:15px}
.stars{color:#ffd166;letter-spacing:2px}
.btns{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:24px}
.btn{display:inline-block;padding:14px 22px;border-radius:999px;text-decoration:none;font-weight:600}
.btn.primary{background:#fff;color:var(--accent)}
.btn.ghost{border:2px solid #fff;color:#fff}
section{padding:48px 20px}
section.alt{background:var(--alt)}
h2{margin:0 0 20px;font-size:28px}
.services{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.services li{background:#fff;border-left:4px solid var(--accent);padding:14px 16px;border-radius:8px;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.reviews{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.review{margin:0;background:#fff;padding:18px;border-radius:12px}
.review .stars{color:var(--accent)}
.review blockquote{margin:8px 0;font-style:normal}
.review figcaption{color:var(--muted);font-size:14px}
.contact{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px}
.contact ul{margin:4px 0 0;padding-left:18px}
.contact a{color:var(--accent);font-weight:600}
footer{text-align:center;color:var(--muted);font-size:14px;padding:24px 20px}
</style>
</head>
<body>
<header class="hero">
  <div class="wrap">
    <h1>${esc(b.name)}</h1>
    <p class="tagline">${esc(tagline)}</p>
    ${ratingLine}
    <div class="btns">
      ${callButton}
      <a class="btn ghost" href="${esc(mapsUrl)}" target="_blank" rel="noopener">Cómo llegar</a>
    </div>
  </div>
</header>
${servicesSection}
${reviewsSection}
<section id="contacto">
  <div class="wrap">
    <h2>Contacto</h2>
    <div class="contact">
      ${addressBlock}
      ${phoneBlock}
      ${hoursBlock}
    </div>
  </div>
</section>
<footer>© ${year} ${esc(b.name)}</footer>
</body>
</html>
`;
}

async function listBusinessFiles() {
  const names = (await readdir(businessesDir)).filter((f) => f.endsWith(".json"));
  return names.map((f) => path.join(businessesDir, f));
}

async function main() {
  const args = process.argv.slice(2);
  const files = args.length ? args.map((f) => path.resolve(f)) : await listBusinessFiles();

  if (files.length === 0) {
    console.error("No hay fichas de negocio para generar.");
    process.exitCode = 1;
    return;
  }

  let failed = 0;
  for (const file of files) {
    const label = path.basename(file);
    try {
      const business = JSON.parse(await readFile(file, "utf8"));
      validate(business);
      const slug = slugify(business.slug || business.name);
      const dir = path.join(outDir, slug);
      await mkdir(dir, { recursive: true });
      const target = path.join(dir, "index.html");
      await writeFile(target, render(business), "utf8");
      console.log(`OK  ${path.relative(process.cwd(), target)}`);
    } catch (err) {
      failed += 1;
      console.error(`ERR ${label}: ${err.message}`);
    }
  }
  if (failed) process.exitCode = 1;
}

main();
