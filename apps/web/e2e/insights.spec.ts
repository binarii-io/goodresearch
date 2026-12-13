import {
  ADMIN,
  acceptAllAndClose,
  createProject,
  ensureHome,
  expect,
  expectAccessible,
  runId,
  signedInPage,
  test,
} from './fixtures.ts'

test.describe('spec 013 — Project insights', () => {
  test('finds insights in the accepted facts of a project, a person decides them', async ({
    browser,
  }) => {
    // Inventory, a Fieldwork analysis, a facts reading, then an insights run: a long flow.
    test.setTimeout(240_000)
    const page = await signedInPage(browser, ADMIN)
    await ensureHome(page)
    const projectName = `Insights ${runId}`
    await createProject(page, projectName)
    await page.getByRole('button', { name: 'New study' }).click()
    await page.getByRole('dialog').getByLabel('Name').fill(`Insights study ${runId}`)
    await page.getByRole('dialog').getByRole('button', { name: 'Create study' }).click()
    const main = page.getByRole('main')

    const connect = page
      .getByRole('link', { name: 'Continue to Google' })
      .or(page.getByRole('button', { name: 'Continue to Google' }))
    const folderLink = page.getByLabel('Link of the Drive folder')
    await expect(connect.or(folderLink).first()).toBeVisible()
    if (await connect.isVisible()) {
      await connect.click()
      await page.getByRole('tab', { name: '2 · Fieldwork' }).click()
    }
    await folderLink.fill('https://drive.google.com/drive/folders/dev-study-folder')
    await page.getByRole('button', { name: 'Attach folder' }).click()
    const interviews = main.getByRole('region', { name: 'Interviews' })
    await expect(interviews.getByRole('row')).toHaveCount(6, { timeout: 30_000 })
    await interviews.getByRole('button', { name: 'Analyze Interview Sam Example' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Agree and analyze' }).click()
    const sam = interviews.getByRole('row', { name: /Interview Sam Example/ })
    await expect(sam.getByText(/Analyzed · \$/)).toBeVisible({ timeout: 30_000 })
    await sam.getByRole('button', { name: 'Review Interview Sam Example' }).click()
    await acceptAllAndClose(page)
    const validated = interviews.getByRole('switch', {
      name: 'Validated: 2026-10-20 – Sam Example – Lee Example',
    })
    await validated.click()
    await expect(validated).toBeChecked()

    // Facts found and accepted in the study (spec 012): what insights read.
    await page.getByRole('tab', { name: '6 · Analysis' }).click()
    await main.getByRole('button', { name: 'Find facts' }).first().click()
    await page
      .getByRole('alertdialog', { name: 'Find the facts?' })
      .getByRole('button', { name: /find the facts/i })
      .click()
    const toDecide = main.getByRole('button', { name: /Facts to decide \(/ })
    await expect(toDecide).toBeVisible({ timeout: 60_000 })
    await toDecide.click()
    await main.getByRole('button', { name: /Accept all shown/ }).click()
    // A decided fact stays shown, its choice highlighted.
    await expect(
      main
        .getByRole('region', { name: 'Facts' })
        .getByRole('button', { name: 'Accepted', pressed: true }),
    ).toBeVisible()

    // US1: the project's Insights tab, then a run after its own consent (FR-017).
    await page.getByRole('link', { name: projectName }).first().click()
    await main.getByRole('tab', { name: 'Insights' }).click()
    await expect(page).toHaveURL(/tab=insights/)
    const tab = main.getByRole('tabpanel', { name: 'Insights' })
    await main.getByRole('button', { name: 'Find insights' }).click()
    const dialog = page.getByRole('alertdialog', { name: 'Find insights?' })
    await expect(dialog).toContainText('No name, no verbatim and no interview title is sent.')
    await expect(
      dialog.getByRole('checkbox', { name: /Also read the facts still to decide/ }),
    ).not.toBeChecked()
    await expect(dialog.getByText(/1 facts, 1 calls to the AI/)).toBeVisible()
    await expectAccessible(page)
    await dialog.getByRole('button', { name: 'Agree and find insights' }).click()
    const card = tab.getByRole('article').first()
    await expect(card).toBeVisible({ timeout: 60_000 })
    await expect(card.getByText('To decide')).toBeVisible()
    await expect(card.getByRole('button', { name: /confidence/ })).toBeVisible()
    await expect(main.getByText(/Last run \$/)).toBeVisible()
    await expectAccessible(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectAccessible(page)
    await page.emulateMedia({ colorScheme: 'light' })

    // US2: the first insight is open in the right pane, its facts by participant; validated.
    const view = tab.getByRole('region', { name: 'Insight selected' })
    await expect(card.getByRole('button', { pressed: true })).toBeVisible()
    // Spec 041: an insight with facts to review opens on Fact review; Content on demand.
    await expect(view.getByRole('article', { name: /Fact 1 of/ })).toBeVisible()
    await view.getByRole('button', { name: 'Content' }).click()
    await expect(view.getByRole('region', { name: /P01|Sam Example/ })).toBeVisible()
    // Spec 046: the role is a list on the role itself; no separate button. A role change keeps
    // the link's review, so the fact review below still starts unreviewed.
    const role = view.getByRole('combobox', { name: 'Role of this fact in the insight' }).first()
    await expect(role).toHaveText(/Supports/)
    await expect(view.getByRole('button', { name: /^Move to / })).toHaveCount(0)
    await role.click()
    await expect(page.getByRole('option', { name: 'Goes against' })).toBeVisible()
    await expectAccessible(page)
    await page.getByRole('option', { name: 'Goes against' }).click()
    await expect(role).toHaveText(/Goes against/)
    await role.click()
    await page.getByRole('option', { name: 'Supports' }).click()
    await expect(role).toHaveText(/Supports/)
    await view.getByRole('button', { name: 'Validate' }).click()
    await expect(view.getByText('Validated').first()).toBeVisible()
    await expect(tab.getByRole('article').first().getByText('Validated')).toBeVisible()
    // A validated insight keeps one support: the change is refused, the saved role stays.
    await role.click()
    await page.getByRole('option', { name: 'Goes against' }).click()
    await expect(page.getByText(/needs at least one accepted supporting fact/)).toBeVisible()
    await expect(role).toHaveText(/Supports/)

    // US3: the facts panel, then an insight written by hand.
    await main.getByRole('button', { name: /^Facts \(/ }).click()
    const panel = page.getByRole('dialog', { name: 'Accepted facts' })
    await expect(panel.getByText('1 facts')).toBeVisible()
    await expectAccessible(page)
    await page.keyboard.press('Escape')
    await main.getByRole('button', { name: 'New insight' }).click()
    const create = page.getByRole('dialog', { name: 'New insight' })
    await create.getByLabel('Statement').fill('Planning happens at the end of the week')
    await create.getByRole('button', { name: 'Supports' }).first().click()
    await expectAccessible(page)
    await create.getByRole('button', { name: 'Create the insight' }).click()
    await expect(create).toBeHidden()
    await expect(tab.getByRole('article')).toHaveCount(2)
    // The whole card opens it, not only its statement: a click in its corner.
    const second = tab.getByRole('article').nth(1)
    const box = await second.boundingBox()
    if (!box) throw new Error('no card')
    await page.mouse.click(box.x + box.width - 8, box.y + box.height - 8)
    await expect(second.getByRole('button', { pressed: true })).toBeVisible()

    // Spec 041: the first insight's facts, card by card, with the keys; its chosen mode stays.
    // The card's own toggle (its confidence badge is a button too).
    await tab.getByRole('article').first().locator('button[aria-pressed="false"]').click()
    await view.getByRole('button', { name: 'Fact review' }).click()
    const factCard = view.getByRole('article', { name: /Fact 1 of/ })
    await expect(factCard).toBeVisible()
    await expect(view.getByText('Card 1 / 1')).toBeVisible()
    await expectAccessible(page)
    // Spec 043: the statement corrected in place; keys typed in the field decide nothing.
    await factCard.getByRole('button', { name: /^Statement: / }).click()
    const field = factCard.getByRole('textbox', { name: 'Statement' })
    await field.fill('Planning happens on Friday afternoons, says the participant')
    await field.press('ArrowRight')
    await expectAccessible(page)
    await field.press('ControlOrMeta+Enter')
    // Saved once, the field closed on the new statement, with no error.
    await expect(
      factCard.getByRole('button', {
        name: 'Statement: Planning happens on Friday afternoons, says the participant',
      }),
    ).toBeVisible()
    await expect(factCard.getByRole('alert')).toHaveCount(0)
    await expect(view.getByText('Card 1 / 1')).toBeVisible()
    await expect(view.getByText('All the facts of this insight are reviewed.')).toBeHidden()
    await page.keyboard.press('ArrowRight')
    await expect(view.getByText('All the facts of this insight are reviewed.')).toBeVisible()
    await expect(tab.getByRole('article').first().getByText('1/1')).toBeVisible()
    await page.keyboard.press('z')
    await expect(view.getByRole('article', { name: /Fact 1 of/ })).toBeVisible()
    // A validated insight keeps its last supporting fact: dismissing it is refused.
    await view.getByRole('button', { name: 'Dismiss', exact: true }).click()
    await expect(
      page.getByText(/needs at least one supporting fact|supporting fact/i).first(),
    ).toBeVisible()
    // Spec 046: the card's role is a list too; refused here for the same reason, the card stays.
    const cardRole = view
      .getByRole('article', { name: /Fact 1 of/ })
      .getByRole('combobox', { name: 'Role of this fact in the insight' })
    await cardRole.click()
    await page.getByRole('option', { name: 'Goes against' }).click()
    await expect(cardRole).toHaveText(/Supports/)
    await expect(view.getByRole('article', { name: /Fact 1 of/ })).toBeVisible()
    // The second insight holds the fact already: the move dialog says so.
    await view.getByRole('button', { name: 'Add to an insight' }).click()
    const move = page.getByRole('dialog', { name: 'Add this fact to an insight' })
    await expect(move.getByText('Already holds this fact')).toBeVisible()
    await expectAccessible(page)
    await move.getByRole('button', { name: /Add/ }).last().click()
    await expect(move).toBeHidden()
    await expect(main.getByText(/1 \/ 2 insights done|2 \/ 2 insights done/)).toBeVisible()
  })
})
