import { expect, isMobile, test } from './fixtures'

// PWA: manifest (o'rnatish), service worker va internetsiz ochilish (lokal rejim butunlay internetsiz ishlaydi)
test('PWA: manifest va service worker; internet o\'chsa ham ilova ochiladi', async ({ page, context, consoleErrors }) => {
  test.skip(isMobile(page), 'kompyuterda yetarli')
  await page.goto('/app')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBe('/manifest.webmanifest')
  const manifest = await (await page.request.get(href ?? '')).json()
  expect(manifest).toMatchObject({ start_url: '/app', display: 'standalone' })
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512', '512x512'])
  // Service worker o'rnatildi va kod keshlandi
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).some((k) => k.startsWith('eduflow-')))).toBe(true)
  await page.reload()
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)

  const failed: string[] = []
  page.on('requestfailed', (r) => failed.push(r.url()))
  await context.setOffline(true)
  await page.goto('/app')
  await expect(page.getByRole('heading', { level: 1, name: 'Markazni ro\'yxatdan o\'tkazish' })).toBeVisible()
  // Ilova kodi to'liq keshdan (birorta so'rov ham tarmoqqa chiqib yiqilmadi)
  expect(failed).toEqual([])
  // Landing (boshqa sahifa) ham keshdagi qobiqdan
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await context.setOffline(false)
  expect(consoleErrors.filter((e) => !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(e))).toEqual([])
  consoleErrors.length = 0
})
