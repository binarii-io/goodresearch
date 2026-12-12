import { newId } from '@goodresearch/shared'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  emptyClassification,
  setProperties,
  setValue,
} from '../src/modules/research/domain/person-properties.ts'
import { drizzlePersonPropertyStore } from '../src/modules/research/infrastructure/person-properties.drizzle-store.ts'
import { researchStudies } from '../src/modules/research/infrastructure/schema.ts'
import { createTestDatabase } from './support/database.ts'
import { insertTeams } from './support/fixtures.ts'

/** Spec 042: the shared list of properties and a study's values, on PostgreSQL. */
describe('person properties store, on PostgreSQL', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let teamId: string
  const now = new Date('2026-12-12T10:00:00Z')

  const study = async () => {
    const id = newId()
    await database.db
      .insert(researchStudies)
      .values({ id, teamId, name: 'S', type: 'interviews', createdAt: now, updatedAt: now })
    return id
  }
  const property = (name: string, key: string) => ({
    id: newId(),
    name,
    nameKey: key,
    createdBy: null,
    createdAt: now,
    version: 0,
  })

  beforeAll(async () => {
    database = await createTestDatabase()
    const [id] = await insertTeams(database.db, ['Team'])
    teamId = id ?? ''
  })

  afterAll(async () => {
    await database?.close()
  })

  it('keeps one property per folded name, and gives the existing one on a second insert', async () => {
    const store = drizzlePersonPropertyStore(database.db)
    const first = await store.insert(property('Department', 'department'))
    const second = await store.insert(property('DEPARTMENT', 'department'))
    expect(first.created).toBe(true)
    expect(second).toEqual({ property: first.property, created: false })
    const site = await store.insert(property('Site', 'site'))
    expect(await store.rename({ ...site.property, name: 'Dept', nameKey: 'department' })).toBe(
      false,
    )
  })

  it('saves a classification with its values, counts and suggests them, cascades with the study', async () => {
    const store = drizzlePersonPropertyStore(database.db)
    const { property: job } = await store.insert(property('Job', 'job'))
    const studyId = await study()
    const listed = setProperties(emptyClassification(studyId), [job.id], 'x', now)
    if (!listed.ok) throw new Error(listed.error)
    expect(await store.saveClassification({ ...listed.value, updatedBy: null }, 0, 'all')).toBe(1)
    await expect(
      store.saveClassification({ ...listed.value, updatedBy: null }, 0, 'all'),
    ).rejects.toThrow()
    const withValue = setValue(listed.value, 'sam', job.id, 'Designer', null, '', now)
    if (!withValue.ok) throw new Error(withValue.error)
    expect(
      await store.saveClassification({ ...withValue.value, updatedBy: null }, 1, [
        { person: 'sam', propertyId: job.id },
      ]),
      // A value is a cell: the list keeps its version.
    ).toBe(1)
    const read = await store.classification(studyId)
    expect(read.properties).toEqual([job.id])
    expect(read.values.sam?.[job.id]?.value).toBe('Designer')
    expect(read.version).toBe(1)
    expect(await store.usedBy(job.id)).toBe(1)
    expect(await store.valuesUsed(teamId, job.id)).toEqual([
      { valueKey: 'designer', value: 'Designer', people: 1 },
    ])
    expect(await store.valuesByKey([studyId], job.id)).toEqual([
      { studyId, key: 'sam', value: 'Designer' },
    ])
    expect(await store.propertiesOf([studyId])).toEqual([{ id: job.id, name: 'Job' }])
    expect((await store.list()).find((p) => p.id === job.id)?.studies).toBe(1)
    await database.db.delete(researchStudies)
    expect(await store.valuesUsed(teamId, job.id)).toEqual([])
    expect(await store.usedBy(job.id)).toBe(0)
  })
})
