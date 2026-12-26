// Your menu (js/app/me-menu.js) for the other specs: open Settings on a part, or use one of its buttons.
export async function openSettings(page, part) {
  if (!(await page.locator('#me-menu').count())) await page.locator('[data-me-menu]:visible').first().click();
  if (await page.locator('#me-menu [data-me=settings]').count()) await page.locator('#me-menu [data-me=settings]').click();
  await page.locator('#me-menu .me-tabs').getByRole('button', { name: part, exact: true }).click();
}
export async function menuButton(page, part, name) {
  await openSettings(page, part);
  await page.locator('#me-menu').getByRole('button', { name, exact: true }).click();
}
/* Admin (js/app/me-admin.js, owner only): open it, and one of its rows. */
export async function openAdmin(page, name) {
  await page.locator('[data-me-menu]:visible').first().click();
  await page.locator('#me-menu [data-me=admin]').click();
  if (name) await page.locator('#me-menu').getByText(name, { exact: true }).click();
}
