// Use the same named controls on desktop and inside the mobile library.
export async function pickCatalog(scope, field, option) {
  await scope
    .getByRole("button", { name: new RegExp("^" + field + ": ") })
    .click();
  await scope
    .getByRole("dialog", { name: field, exact: true })
    .getByRole("button", { name: option, exact: true })
    .click();
}
