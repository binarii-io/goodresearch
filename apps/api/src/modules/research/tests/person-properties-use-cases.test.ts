import { fixedClock } from '@goodresearch/shared'
import { beforeEach, describe, expect, it } from 'vitest'
import { makePersonPropertyCommands } from '../application/commands/person-property-commands.ts'
import { makeStudyCommands } from '../application/commands/study-commands.ts'
import { makePersonPropertyQueries } from '../application/queries/person-property-queries.ts'
import { PROPERTIES_IN_APP } from '../domain/person-properties.ts'
import { InMemoryPersonProperties } from './fakes/in-memory-person-properties.ts'
import { InMemoryResearch } from './fakes/in-memory-research.ts'

const alice = { id: 'alice', role: 'member' as const }
const bob = { id: 'bob', role: 'member' as const }
const root = { id: 'root', role: 'admin' as const }

describe('person properties (spec 042)', () => {
  let research: InMemoryResearch
  let store: InMemoryPersonProperties
  let people: Map<string, string[]>
  let commands: ReturnType<typeof makePersonPropertyCommands>
  let queries: ReturnType<typeof makePersonPropertyQueries>
  let studyA: string
  let studyA2: string
  let studyB: string

  beforeEach(async () => {
    research = new InMemoryResearch({
      teams: ['team-a', 'team-b'],
      memberships: { alice: ['team-a'], bob: ['team-b'] },
      admins: ['root'],
    })
    store = new InMemoryPersonProperties()
    people = new Map()
    const deps = research.deps(fixedClock(new Date('2026-12-12T10:00:00Z')))
    const studies = makeStudyCommands({
      ...deps,
      studies: research.studyRepository,
      gate: research.gate,
      runs: research.runs,
      video: { readsVideo: async () => true },
    })
    const study = async (team: string, actor: typeof alice) => {
      const projectId = await research.addProject(team)
      const created = await studies.createStudy({
        actor,
        projectId,
        name: 'Interviews',
        type: 'interviews',
      })
      if (!created.ok) throw new Error('fixture')
      store.teams.set(created.value.id, team)
      return created.value.id
    }
    studyA = await study('team-a', alice)
    studyA2 = await study('team-a', alice)
    studyB = await study('team-b', bob)
    people.set(studyA, ['Sam Lee', 'Kim'])
    people.set(studyA2, ['Ada'])
    people.set(studyB, ['Lou'])
    const ppDeps = {
      ...deps,
      studies: research.studyRepository,
      properties: store,
      people: { names: async (id: string) => people.get(id) ?? [] },
      gate: research.gate,
    }
    commands = makePersonPropertyCommands(ppDeps)
    queries = makePersonPropertyQueries(ppDeps)
  })

  const create = async (name: string, actor = alice) => {
    const r = await commands.createProperty({ actor, name })
    if (!r.ok) throw new Error(r.error)
    return r.value
  }
  const addTo = async (studyId: string, ids: string[], actor = alice) => {
    const c = await queries.classification(actor.id, studyId)
    if (!c.ok) throw new Error(c.error)
    return commands.setStudyProperties({
      actor,
      studyId,
      version: c.value.version,
      propertyIds: ids,
    })
  }

  describe('US1: the shared list', () => {
    it('creates a property, and gives the existing one for the same folded name', async () => {
      const dept = await create('Department')
      expect(dept.created).toBe(true)
      expect(await commands.createProperty({ actor: bob, name: ' DEPARTMENT. ' })).toEqual({
        ok: true,
        value: { id: dept.id, name: 'Department', created: false },
      })
      expect(store.properties.size).toBe(1)
      expect(await commands.createProperty({ actor: bob, name: '  ' })).toEqual({
        ok: false,
        error: 'VALIDATION',
      })
    })

    it('refuses a property past the limit of the app', async () => {
      for (let i = 0; i < PROPERTIES_IN_APP; i++)
        store.properties.set(`p${i}`, {
          id: `p${i}`,
          name: `P${i}`,
          nameKey: `p${i}`,
          createdBy: null,
          createdAt: new Date(),
          version: 0,
        })
      expect(await commands.createProperty({ actor: alice, name: 'Site' })).toEqual({
        ok: false,
        error: 'TOO_MANY_PROPERTIES',
      })
      // The existing one is still given.
      expect((await commands.createProperty({ actor: alice, name: 'p1' })).ok).toBe(true)
    })

    it('lists close names first with the number of studies, to every member', async () => {
      const dept = await create('Department')
      await create('Site')
      await addTo(studyA, [dept.id])
      const listed = await queries.listProperties(bob, 'dept')
      expect(listed.canManage).toBe(false)
      expect(listed.properties.map((p) => [p.name, p.close, p.studies])).toEqual([
        ['Department', true, 1],
        ['Site', false, 0],
      ])
      expect((await queries.listProperties(root, '')).canManage).toBe(true)
    })

    it('sets, orders and removes the study properties against the list seen', async () => {
      const dept = await create('Department')
      const site = await create('Site')
      expect(await addTo(studyA, [dept.id, site.id])).toEqual({ ok: true, value: { version: 1 } })
      expect(
        await commands.setStudyProperties({
          actor: alice,
          studyId: studyA,
          version: 0,
          propertyIds: [site.id],
        }),
      ).toEqual({ ok: false, error: 'VERSION_CONFLICT' })
      expect(await addTo(studyA, [site.id, dept.id])).toEqual({ ok: true, value: { version: 2 } })
      const read = await queries.classification(alice.id, studyA)
      expect(read.ok && read.value.properties.map((p) => p.name)).toEqual(['Site', 'Department'])
      expect(await addTo(studyA, ['missing'])).toEqual({ ok: false, error: 'PROPERTY_NOT_FOUND' })
    })

    it('keeps another team and a folder without access out', async () => {
      const dept = await create('Department')
      expect(await addTo(studyB, [dept.id], bob)).toMatchObject({ ok: true })
      expect(
        await commands.setStudyProperties({
          actor: alice,
          studyId: studyB,
          version: 1,
          propertyIds: [],
        }),
      ).toEqual({ ok: false, error: 'STUDY_NOT_FOUND' })
      expect(await queries.classification(alice.id, studyB)).toEqual({
        ok: false,
        error: 'STUDY_NOT_FOUND',
      })
      research.folderAccessDenied.add(`alice:${studyA}`)
      expect(await addTo(studyA, [dept.id]).catch(() => 'denied')).toBe('denied')
      expect(await queries.classification(alice.id, studyA)).toEqual({
        ok: false,
        error: 'FOLDER_ACCESS_REQUIRED',
      })
    })

    it('lets admins rename (never onto another name) and delete an unused property', async () => {
      const dept = await create('Department')
      const site = await create('Site')
      expect(
        await commands.renameProperty({
          actor: alice,
          propertyId: dept.id,
          name: 'Dept',
          version: 0,
        }),
      ).toEqual({ ok: false, error: 'FORBIDDEN' })
      expect(
        await commands.renameProperty({
          actor: root,
          propertyId: dept.id,
          name: 'site',
          version: 0,
        }),
      ).toEqual({ ok: false, error: 'PROPERTY_EXISTS', detail: { name: 'Site' } })
      expect(
        await commands.renameProperty({
          actor: root,
          propertyId: dept.id,
          name: 'Department of work',
          version: 0,
        }),
      ).toEqual({ ok: true, value: { version: 1 } })
      expect(
        await commands.renameProperty({ actor: root, propertyId: dept.id, name: 'X', version: 0 }),
      ).toEqual({ ok: false, error: 'VERSION_CONFLICT' })
      await addTo(studyA, [site.id])
      expect(await commands.deleteProperty({ actor: root, propertyId: site.id })).toEqual({
        ok: false,
        error: 'PROPERTY_IN_USE',
      })
      expect(await commands.deleteProperty({ actor: alice, propertyId: dept.id })).toEqual({
        ok: false,
        error: 'FORBIDDEN',
      })
      expect(await commands.deleteProperty({ actor: root, propertyId: dept.id })).toEqual({
        ok: true,
        value: undefined,
      })
    })
  })

  describe('US2: values', () => {
    let dept: string

    beforeEach(async () => {
      dept = (await create('Department')).id
      await addTo(studyA, [dept])
      await addTo(studyA2, [dept])
    })

    const set = (person: string, value: string | null, studyId = studyA) =>
      commands.setValue({ actor: alice, studyId, person, propertyId: dept, value })

    it('sets a value for a person of the study, by their folded name', async () => {
      expect(await set(' sam  LEE ', 'Sales')).toEqual({
        ok: true,
        // A value is a cell: the list's version stays (FR-015).
        value: { version: 1, value: 'Sales' },
      })
      const read = await queries.classification(alice.id, studyA)
      expect(read.ok && read.value.people).toEqual({ 'sam lee': { [dept]: 'Sales' } })
      expect(await set('Nobody', 'Sales')).toEqual({ ok: false, error: 'PERSON_NOT_IN_STUDY' })
    })

    it("writes a value as the team's studies already write it", async () => {
      await set('Sam Lee', 'Sales')
      expect(await set('Ada', ' sales ', studyA2)).toMatchObject({
        ok: true,
        value: { value: 'Sales' },
      })
      expect(await set('Kim', 'Sale')).toMatchObject({ ok: true, value: { value: 'Sale' } })
    })

    it('lets a person correct the spelling of a value only they hold', async () => {
      await set('Kim', 'sales')
      expect(await set('Kim', 'Sales')).toMatchObject({ ok: true, value: { value: 'Sales' } })
      await set('Sam Lee', 'SALES')
      expect(await set('Kim', 'SaLes')).toMatchObject({ ok: true, value: { value: 'Sales' } })
    })

    it('never stales the list a person holds when a value is saved (FR-015)', async () => {
      const before = await queries.classification(alice.id, studyA)
      if (!before.ok) throw new Error(before.error)
      await set('Kim', 'Sales')
      const site = await create('Site')
      expect(
        await commands.setStudyProperties({
          actor: alice,
          studyId: studyA,
          version: before.value.version,
          propertyIds: [dept, site.id],
        }),
      ).toMatchObject({ ok: true })
    })

    it('clears a value with null or an empty text', async () => {
      await set('Kim', 'Sales')
      expect(await set('Kim', null)).toMatchObject({ ok: true, value: { value: null } })
      await set('Kim', 'Sales')
      expect(await set('Kim', '  ')).toMatchObject({ ok: true, value: { value: null } })
      const read = await queries.classification(alice.id, studyA)
      expect(read.ok && read.value.people).toEqual({})
    })

    it('refuses a property the study does not use', async () => {
      const site = await create('Site')
      expect(
        await commands.setValue({
          actor: alice,
          studyId: studyA,
          person: 'Kim',
          propertyId: site.id,
          value: 'Lyon',
        }),
      ).toEqual({ ok: false, error: 'PROPERTY_NOT_IN_STUDY' })
    })

    it("suggests the team's values, most people first, never another team's", async () => {
      await set('Sam Lee', 'Sales')
      await set('Kim', 'Support')
      await set('Ada', 'Sales', studyA2)
      await addTo(studyB, [dept], bob)
      await commands.setValue({
        actor: bob,
        studyId: studyB,
        person: 'Lou',
        propertyId: dept,
        value: 'Secret',
      })
      expect(await queries.suggestions(alice.id, studyA, dept, '')).toEqual({
        ok: true,
        value: {
          values: [
            { value: 'Sales', people: 2 },
            { value: 'Support', people: 1 },
          ],
        },
      })
      expect(await queries.suggestions(alice.id, studyA, dept, 'SUP')).toEqual({
        ok: true,
        value: { values: [{ value: 'Support', people: 1 }] },
      })
      expect(await queries.suggestions(alice.id, studyB, dept, '')).toEqual({
        ok: false,
        error: 'STUDY_NOT_FOUND',
      })
    })

    it('gives the values of a renamed person to interview to the new name, the old keeps them (R4)', async () => {
      await set('Kim', 'Sales')
      people.set(studyA, ['Sam Lee', 'Kim Park'])
      await commands.renamePerson(studyA, 'Kim', 'Kim Park')
      const read = await queries.classification(alice.id, studyA)
      expect(read.ok && read.value.people).toEqual({
        'kim park': { [dept]: 'Sales' },
        kim: { [dept]: 'Sales' },
      })
    })

    it('lets the values of a person go once nobody of the study bears the name', async () => {
      await set('Kim', 'Sales')
      await commands.forgetPerson(studyA, 'Kim')
      let read = await queries.classification(alice.id, studyA)
      expect(read.ok && read.value.people).toEqual({ kim: { [dept]: 'Sales' } })
      people.set(studyA, ['Sam Lee'])
      await commands.forgetPerson(studyA, 'Kim')
      read = await queries.classification(alice.id, studyA)
      expect(read.ok && read.value.people).toEqual({})
    })

    it('refuses a value without a letter or a digit ("-" means no value)', async () => {
      expect(await set('Kim', ' - ')).toEqual({ ok: false, error: 'VALIDATION' })
    })

    it('lets an admin read and change values of any team', async () => {
      expect(
        await commands.setValue({
          actor: root,
          studyId: studyA,
          person: 'Kim',
          propertyId: dept,
          value: 'Ops',
        }),
      ).toMatchObject({ ok: true })
      expect((await queries.classification(root.id, studyA)).ok).toBe(true)
    })
  })
})
