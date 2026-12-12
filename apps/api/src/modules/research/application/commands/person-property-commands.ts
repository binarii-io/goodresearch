import { ConcurrencyError, err, nameKey, newId, ok, type Result } from '@goodresearch/shared'
import {
  type ClassificationError,
  clearValue,
  forgetPerson,
  PROPERTIES_IN_APP,
  propertyKey,
  propertyName,
  renamePerson,
  type StudyClassification,
  setProperties,
  setValue,
  valueKey,
} from '../../domain/person-properties.ts'
import type { StudyRepository } from '../../domain/study.repository.ts'
import type { PersonPropertyStore, StudyPeople, Touched } from '../person-property-ports.ts'
import type { ResearchCommandDeps, StudyActionGate } from '../ports.ts'

type Actor = { readonly id: string; readonly role: 'admin' | 'member' }

export type PersonPropertyDeps = Pick<ResearchCommandDeps, 'clock' | 'teams'> & {
  readonly studies: StudyRepository
  readonly properties: PersonPropertyStore
  readonly people: StudyPeople
  readonly gate: StudyActionGate
}

type StudyDenied = 'STUDY_NOT_FOUND' | 'FOLDER_ACCESS_REQUIRED'

/**
 * Who may change a study's properties and values: its team (or an admin), then its folder, as
 * every study action (spec 042 FR-012). Outside the team the study is not revealed.
 */
export const studyChangeAccess = async (
  deps: PersonPropertyDeps,
  accountId: string,
  studyId: string,
): Promise<Result<{ teamId: string }, StudyDenied>> => {
  const study = await deps.studies.findById(studyId)
  const access = await deps.teams.getAccessContext(accountId)
  if (!study || !access || (access.role !== 'admin' && !access.teamIds.includes(study.teamId)))
    return err('STUDY_NOT_FOUND')
  return (await deps.gate.canAct(accountId, studyId))
    ? ok({ teamId: study.teamId })
    : err('FOLDER_ACCESS_REQUIRED')
}

/** Spec 042: the shared list of person properties and each study's classification. */
export const makePersonPropertyCommands = (deps: PersonPropertyDeps) => {
  /** Saves a change of the classification read now, again on a stale save (R6). */
  const change = async <E>(
    studyId: string,
    apply: (c: StudyClassification) => Result<StudyClassification, E>,
    touched: Touched,
  ): Promise<Result<{ version: number; value: StudyClassification }, E | 'VERSION_CONFLICT'>> => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await deps.properties.classification(studyId)
      const next = apply(current)
      if (!next.ok) return next
      try {
        const version = await deps.properties.saveClassification(
          next.value,
          current.version ?? 0,
          touched,
        )
        return ok({ version, value: next.value })
      } catch (error) {
        if (!(error instanceof ConcurrencyError)) throw error
      }
    }
    return err('VERSION_CONFLICT')
  }

  return {
    /** FR-001, FR-003: the existing property when the folded name exists, else a new one. */
    createProperty: async (c: {
      actor: Actor
      name: string
    }): Promise<
      Result<{ id: string; name: string; created: boolean }, 'VALIDATION' | 'TOO_MANY_PROPERTIES'>
    > => {
      const name = propertyName(c.name)
      if (!name.ok) return name
      const key = propertyKey(name.value)
      const existing = (await deps.properties.list()).find((p) => p.nameKey === key)
      if (existing) return ok({ id: existing.id, name: existing.name, created: false })
      if ((await deps.properties.count()) >= PROPERTIES_IN_APP) return err('TOO_MANY_PROPERTIES')
      const stored = await deps.properties.insert({
        id: newId(),
        name: name.value,
        nameKey: key,
        createdBy: c.actor.id,
        createdAt: deps.clock.now(),
        version: 0,
      })
      return ok({ id: stored.property.id, name: stored.property.name, created: stored.created })
    },

    /** FR-013: admins only; refused when another property has the folded name. */
    renameProperty: async (c: {
      actor: Actor
      propertyId: string
      name: string
      version: number
    }): Promise<
      Result<
        { version: number },
        'FORBIDDEN' | 'VALIDATION' | 'PROPERTY_NOT_FOUND' | 'VERSION_CONFLICT' | 'PROPERTY_EXISTS'
      >
    > => {
      if (c.actor.role !== 'admin') return err('FORBIDDEN')
      const name = propertyName(c.name)
      if (!name.ok) return name
      const current = await deps.properties.byId(c.propertyId)
      if (!current) return err('PROPERTY_NOT_FOUND')
      if (current.version !== c.version) return err('VERSION_CONFLICT')
      const key = propertyKey(name.value)
      const other = (await deps.properties.list()).find(
        (p) => p.nameKey === key && p.id !== current.id,
      )
      if (other) return err('PROPERTY_EXISTS', { name: other.name })
      const renamed = { ...current, name: name.value, nameKey: key }
      try {
        if (!(await deps.properties.rename(renamed))) return err('PROPERTY_EXISTS')
      } catch (error) {
        if (error instanceof ConcurrencyError) return err('VERSION_CONFLICT')
        throw error
      }
      return ok({ version: current.version + 1 })
    },

    /** FR-013: admins only, and only a property no study uses. */
    deleteProperty: async (c: {
      actor: Actor
      propertyId: string
    }): Promise<Result<void, 'FORBIDDEN' | 'PROPERTY_NOT_FOUND' | 'PROPERTY_IN_USE'>> => {
      if (c.actor.role !== 'admin') return err('FORBIDDEN')
      if (!(await deps.properties.byId(c.propertyId))) return err('PROPERTY_NOT_FOUND')
      if ((await deps.properties.usedBy(c.propertyId)) > 0) return err('PROPERTY_IN_USE')
      await deps.properties.delete(c.propertyId)
      return ok(undefined)
    },

    /** FR-002: adds, removes and orders the study's properties, against the list seen. */
    setStudyProperties: async (c: {
      actor: Actor
      studyId: string
      version: number
      propertyIds: readonly string[]
    }): Promise<
      Result<
        { version: number },
        StudyDenied | ClassificationError | 'PROPERTY_NOT_FOUND' | 'VERSION_CONFLICT'
      >
    > => {
      const allowed = await studyChangeAccess(deps, c.actor.id, c.studyId)
      if (!allowed.ok) return allowed
      const known = await deps.properties.byIds(c.propertyIds)
      if (known.length !== new Set(c.propertyIds).size) return err('PROPERTY_NOT_FOUND')
      const current = await deps.properties.classification(c.studyId)
      if ((current.version ?? 0) !== c.version) return err('VERSION_CONFLICT')
      const next = setProperties(current, c.propertyIds, c.actor.id, deps.clock.now())
      if (!next.ok) return next
      try {
        return ok({
          version: await deps.properties.saveClassification(next.value, c.version, 'all'),
        })
      } catch (error) {
        if (error instanceof ConcurrencyError) return err('VERSION_CONFLICT')
        throw error
      }
    },

    /**
     * FR-004, FR-005: one person's value, written as the team already writes it; `null` clears.
     * One cell: the last save stands (FR-015).
     */
    setValue: async (c: {
      actor: Actor
      studyId: string
      person: string
      propertyId: string
      value: string | null
    }): Promise<
      Result<
        { version: number; value: string | null },
        StudyDenied | ClassificationError | 'PERSON_NOT_IN_STUDY' | 'VERSION_CONFLICT'
      >
    > => {
      const allowed = await studyChangeAccess(deps, c.actor.id, c.studyId)
      if (!allowed.ok) return allowed
      const person = nameKey(c.person)
      const names = await deps.people.names(c.studyId)
      if (!names.some((n) => nameKey(n) === person)) return err('PERSON_NOT_IN_STUDY')
      const touched = [{ person, propertyId: c.propertyId }]
      const value = c.value?.trim() ? c.value : null
      if (value === null) {
        const saved = await change(
          c.studyId,
          (current) =>
            current.properties.includes(c.propertyId)
              ? ok(clearValue(current, person, c.propertyId))
              : err('PROPERTY_NOT_IN_STUDY' as const),
          touched,
        )
        return saved.ok ? ok({ version: saved.value.version, value: null }) : saved
      }
      const key = valueKey(value)
      const used = (await deps.properties.valuesUsed(allowed.value.teamId, c.propertyId)).find(
        (v) => v.valueKey === key,
      )
      const at = deps.clock.now()
      const saved = await change(
        c.studyId,
        (current) => {
          // The person's own cell alone holding the value: their new spelling corrects it.
          const own = current.values[person]?.[c.propertyId]
          const alone = used?.people === 1 && own !== undefined && valueKey(own.value) === key
          const spelling = used && !alone ? used.value : null
          return setValue(current, person, c.propertyId, value, spelling, c.actor.id, at)
        },
        touched,
      )
      return saved.ok
        ? ok({
            version: saved.value.version,
            value: saved.value.value.values[person]?.[c.propertyId]?.value ?? null,
          })
        : saved
    },

    /** R4: a person to interview renamed in the schedule; their values follow. */
    renamePerson: async (studyId: string, from: string, to: string): Promise<void> => {
      const [a, b] = [nameKey(from), nameKey(to)]
      if (a === b) return
      await change(studyId, (current) => ok(renamePerson(current, a, b)), 'all')
    },

    /** A planned interview deleted: its person's values go, unless a session still names them. */
    forgetPerson: async (studyId: string, name: string): Promise<void> => {
      const person = nameKey(name)
      const names = await deps.people.names(studyId)
      if (names.some((n) => nameKey(n) === person)) return
      const current = await deps.properties.classification(studyId)
      const cells = Object.keys(current.values[person] ?? {}).map((propertyId) => ({
        person,
        propertyId,
      }))
      if (cells.length > 0) await change(studyId, (c) => ok(forgetPerson(c, person)), cells)
    },
  }
}

export type PersonPropertyCommands = ReturnType<typeof makePersonPropertyCommands>
