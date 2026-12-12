import { err, ok, type Result } from '@goodresearch/shared'
import { closeNames, valueKey } from '../../domain/person-properties.ts'
import type { PersonPropertyDeps } from '../commands/person-property-commands.ts'

type Denied = 'STUDY_NOT_FOUND' | 'FOLDER_ACCESS_REQUIRED'

/** Spec 042 reads: names for every member, values for the study's team (reserved, FR-012). */
export const makePersonPropertyQueries = (deps: PersonPropertyDeps) => {
  /** The study's team (or an admin), after the folder; `canChange` once the folder lets them act. */
  const teamRead = async (
    accountId: string,
    studyId: string,
  ): Promise<Result<{ teamId: string; canChange: boolean }, Denied>> => {
    const study = await deps.studies.findById(studyId)
    const access = await deps.teams.getAccessContext(accountId)
    if (!study || !access || (access.role !== 'admin' && !access.teamIds.includes(study.teamId)))
      return err('STUDY_NOT_FOUND')
    if (!(await deps.gate.canRead(accountId, studyId))) return err('FOLDER_ACCESS_REQUIRED')
    return ok({ teamId: study.teamId, canChange: await deps.gate.canAct(accountId, studyId) })
  }

  return {
    /** FR-003: every property of the app, close names to `q` first. */
    listProperties: async (actor: { role: 'admin' | 'member' }, q: string) => ({
      properties: closeNames(q, await deps.properties.list()).map(({ item, close }) => ({
        id: item.id,
        name: item.name,
        studies: item.studies,
        version: item.version,
        close,
      })),
      canManage: actor.role === 'admin',
    }),

    /** The study's properties in order and its people's values, by person key. */
    classification: async (
      accountId: string,
      studyId: string,
    ): Promise<
      Result<
        {
          version: number
          properties: { id: string; name: string }[]
          people: Record<string, Record<string, string>>
          canChange: boolean
        },
        Denied
      >
    > => {
      const access = await teamRead(accountId, studyId)
      if (!access.ok) return access
      const c = await deps.properties.classification(studyId)
      const names = new Map((await deps.properties.byIds(c.properties)).map((p) => [p.id, p.name]))
      return ok({
        version: c.version ?? 0,
        properties: c.properties.flatMap((id) => {
          const name = names.get(id)
          return name ? [{ id, name }] : []
        }),
        people: Object.fromEntries(
          Object.entries(c.values).map(([person, v]) => [
            person,
            Object.fromEntries(Object.entries(v).map(([p, cell]) => [p, cell.value])),
          ]),
        ),
        canChange: access.value.canChange,
      })
    },

    /** FR-005: the values of the team's studies for a property, most people first (R3). */
    suggestions: async (
      accountId: string,
      studyId: string,
      propertyId: string,
      q: string,
    ): Promise<Result<{ values: { value: string; people: number }[] }, Denied>> => {
      const access = await teamRead(accountId, studyId)
      if (!access.ok) return access
      const key = valueKey(q)
      const used = await deps.properties.valuesUsed(access.value.teamId, propertyId)
      return ok({
        values: used
          .filter((v) => key === '' || v.valueKey.includes(key))
          .sort(
            (a, b) =>
              Number(b.valueKey.startsWith(key)) - Number(a.valueKey.startsWith(key)) ||
              b.people - a.people ||
              a.value.localeCompare(b.value),
          )
          .slice(0, 20)
          .map(({ value, people }) => ({ value, people })),
      })
    },
  }
}

export type PersonPropertyQueries = ReturnType<typeof makePersonPropertyQueries>
