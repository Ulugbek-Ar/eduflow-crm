#!/usr/bin/env node
// PWA belgilari: public/favicon.svg dan 192 va 512 px PNG, Android uchun "maskable" (xavfsiz zona — markazdagi 80%).
// Ishlatish: node scripts/pwa-icons.mjs  (brend logosi o'zgarsa qayta yarating)
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { chromium } = require('@playwright/test')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const svg = await readFile(path.join(root, 'public', 'favicon.svg'), 'utf8')
const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {})
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  for (const [name, size, maskable] of [['pwa-192.png', 192, false], ['pwa-512.png', 512, false], ['pwa-maskable-512.png', 512, true]]) {
    await page.setViewportSize({ width: size, height: size })
    // Maskable: to'liq fon (brend rangi), belgi markazda 60% — doira yoki kvadrat kesilsa ham ko'rinadi
    const inner = maskable ? Math.round(size * 0.6) : size
    await page.setContent(`<html><body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:${maskable ? '#4f46e5' : 'transparent'}">
      <img src="${src}" width="${inner}" height="${inner}" style="display:block"></body></html>`)
    await page.locator('img').evaluate((img) => img.decode())
    await writeFile(path.join(root, 'public', name), await page.screenshot({ omitBackground: !maskable, type: 'png' }))
    console.log(`public/${name}`)
  }
} finally {
  await browser.close()
}
