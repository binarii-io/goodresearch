import { readFile } from 'node:fs/promises'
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

test.describe('spec 040 — Debrief data export', () => {
  test('exports the debrief data from the project header, validated only by default', async ({
    browser,
  }) => {
    const page = await signedInPage(browser, ADMIN)
    await ensureHome(page)
    const projectName = `Export ${runId}`
    await createProject(page, projectName)

    await page.getByRole('button', { name: 'Export (JSON)' }).click()
    const dialog = page.getByRole('dialog', { name: 'Export the debrief data' })
    await expect(
      dialog.getByRole('checkbox', { name: 'Include what is still to decide' }),
    ).not.toBeChecked()
    await expect(
      dialog.getByRole('checkbox', { name: 'Include the facts of the insights' }),
    ).toBeChecked()
    await expectAccessible(page)
    await dialog.getByRole('radio', { name: 'French' }).click()
    const saved = page.waitForEvent('download')
    await dialog.getByRole('button', { name: 'Export (JSON)' }).click()
    const file = await saved
    expect(file.suggestedFilename()).toMatch(/^export-.+-debrief-\d{4}-\d{2}-\d{2}\.json$/)
    const data = JSON.parse(await readFile(await file.path(), 'utf8')) as Record<string, unknown>
    expect(data).toMatchObject({
      format: 'goodresearch.debrief-export',
      version: 1,
      language: 'fr',
      withProposed: false,
      withFacts: true,
      project: { name: projectName },
      insights: [],
      recommendations: [],
    })
    await expect(dialog).toBeHidden()
  })
})
