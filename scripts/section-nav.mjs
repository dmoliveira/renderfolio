// Secondary workspace destinations share the More menu on every screen size.
export async function openSection(page, name) {
  const title = name === "Prompts" ? "Library" : name;
  const primary = page
    .getByRole("navigation", { name: "Main" })
    .getByRole("button", { name: title, exact: true });
  if (await primary.isVisible()) return primary.click();
  await page.getByRole("button", { name: "All sections", exact: true }).click();
  await page
    .locator("#site-sections")
    .getByRole("button", { name: title, exact: true })
    .click();
}
