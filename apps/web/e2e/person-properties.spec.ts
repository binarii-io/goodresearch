import {
  ADMIN,
  createProject,
  ensureHome,
  expect,
  expectAccessible,
  runId,
  signedInPage,
  test,
} from './fixtures.ts'

test.describe('spec 042 — person properties', () => {
  test('adds a property from the shared list, gives values with suggestions, reuses it elsewhere', async ({
    browser,
  }) => {
    // Two studies with their schedules: longer than the default.
    test.setTimeout(120_000)
    const page = await signedInPage(browser, ADMIN)
    await ensureHome(page)
    await createProject(page, `Properties ${runId}`)
    const projectUrl = page.url()
    const main = page.getByRole('main')
    const property = `Department ${runId}`

    const study = async (name: string) => {
      await page.getByRole('button', { name: 'New study' }).click()
      await page.getByRole('dialog').getByLabel('Name').fill(name)
      await page.getByRole('dialog').getByRole('button', { name: 'Create study' }).click()
      await page.getByRole('tab', { name: '1 · Preparation' }).click()
      for (const person of ['Sam Example', 'Lee Example']) {
        await main.getByRole('button', { name: 'Plan an interview' }).click()
        const dialog = page.getByRole('dialog', { name: 'Plan an interview' })
        await dialog.getByLabel('Person to interview').fill(person)
        await dialog.getByRole('button', { name: 'Add to the schedule' }).click()
        await expect(dialog).toBeHidden()
      }
    }

    // US1: a new property becomes a column of the schedule.
    await study(`Properties study ${runId}`)
    await main.getByRole('button', { name: 'Add a property' }).click()
    const add = page.getByRole('dialog', { name: 'Add a property' })
    await add.getByLabel('Property name').fill(property)
    await expectAccessible(page)
    await add.getByRole('button', { name: `Create “${property}”` }).click()
    await expect(add).toBeHidden()
    await expect(main.getByRole('columnheader', { name: new RegExp(property) })).toBeVisible()

    // US2: values (a field with suggestions is a combobox); the second is written as the first.
    const sam = main.getByRole('combobox', { name: `${property} of Sam Example` })
    await sam.fill('Sales')
    await sam.press('Enter')
    const lee = main.getByRole('combobox', { name: `${property} of Lee Example` })
    await lee.fill('sales ')
    await lee.press('Enter')
    await expect(lee).toHaveValue('Sales')
    await expectAccessible(page)
    const download = page.waitForEvent('download')
    await main.getByRole('button', { name: 'Download (CSV)' }).click()
    const csv = await (await download).createReadStream()
    let text = ''
    for await (const chunk of csv) text += chunk
    expect(text).toContain(property)
    expect(text).toContain('Sales')

    // US1: in another study, typing the same name gives the existing property.
    await page.goto(projectUrl)
    await study(`Properties study 2 ${runId}`)
    await main.getByRole('button', { name: 'Add a property' }).click()
    const again = page.getByRole('dialog', { name: 'Add a property' })
    await again.getByLabel('Property name').fill(property.toUpperCase())
    await expect(again.getByText('Already exists', { exact: true })).toBeVisible()
    await expect(again.getByRole('button', { name: /^Create/ })).toBeHidden()
    await again.getByRole('button', { name: new RegExp(property) }).click()
    await expect(main.getByRole('columnheader', { name: new RegExp(property) })).toBeVisible()
  })
})
