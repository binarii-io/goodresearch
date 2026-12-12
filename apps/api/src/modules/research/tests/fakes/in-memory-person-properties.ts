import { ConcurrencyError } from '@goodresearch/shared'
import type { PersonPropertyStore, Touched } from '../../application/person-property-ports.ts'
import {
  emptyClassification,
  type PersonProperty,
  type StudyClassification,
  valueKey,
} from '../../domain/person-properties.ts'

/** In-memory person properties (spec 042), a fake of the store. */
export class InMemoryPersonProperties implements PersonPropertyStore {
  readonly properties = new Map<string, PersonProperty>()
  readonly classifications = new Map<string, StudyClassification>()
  /** studyId → teamId, for the team's values. */
  readonly teams = new Map<string, string>()

  list = async () =>
    [...this.properties.values()].map((p) => ({
      ...p,
      studies: [...this.classifications.values()].filter((c) => c.properties.includes(p.id)).length,
    }))
  count = async () => this.properties.size
  byId = async (id: string) => this.properties.get(id) ?? null
  byIds = async (ids: readonly string[]) =>
    ids.flatMap((id) => {
      const p = this.properties.get(id)
      return p ? [p] : []
    })
  insert = async (p: PersonProperty) => {
    const existing = [...this.properties.values()].find((x) => x.nameKey === p.nameKey)
    if (existing) return { property: existing, created: false }
    this.properties.set(p.id, p)
    return { property: p, created: true }
  }
  rename = async (p: PersonProperty) => {
    const stored = this.properties.get(p.id)
    if (!stored || stored.version !== p.version) throw new ConcurrencyError()
    if ([...this.properties.values()].some((x) => x.nameKey === p.nameKey && x.id !== p.id))
      return false
    this.properties.set(p.id, { ...p, version: p.version + 1 })
    return true
  }
  delete = async (id: string) => {
    this.properties.delete(id)
  }
  usedBy = async (id: string) =>
    [...this.classifications.values()].filter((c) => c.properties.includes(id)).length
  classification = async (studyId: string) =>
    this.classifications.get(studyId) ?? emptyClassification(studyId)
  saveClassification = async (c: StudyClassification, version: number, touched: Touched) => {
    const stored = this.classifications.get(c.studyId)
    if ((stored?.version ?? 0) !== version) throw new ConcurrencyError()
    // As the database: a value saves its own cells and leaves the list's version as it is.
    const next = version === 0 || touched === 'all' ? version + 1 : version
    if (touched === 'all' || !stored) {
      this.classifications.set(c.studyId, { ...c, version: next })
      return next
    }
    const values: Record<string, StudyClassification['values'][string]> = { ...stored.values }
    for (const { person, propertyId } of touched) {
      const cell = c.values[person]?.[propertyId]
      const { [propertyId]: _, ...others } = values[person] ?? {}
      if (cell) values[person] = { ...others, [propertyId]: cell }
      else if (Object.keys(others).length > 0) values[person] = others
      else delete values[person]
    }
    this.classifications.set(c.studyId, {
      ...stored,
      values,
      updatedBy: c.updatedBy,
      updatedAt: c.updatedAt,
      version: next,
    })
    return next
  }
  valuesUsed = async (teamId: string, propertyId: string) => {
    const counts = new Map<string, { value: string; valueKey: string; people: number }>()
    for (const c of this.classifications.values()) {
      if (this.teams.get(c.studyId) !== teamId) continue
      for (const cells of Object.values(c.values)) {
        const cell = cells[propertyId]
        if (!cell) continue
        const key = valueKey(cell.value)
        const seen = counts.get(key)
        counts.set(key, {
          value: seen?.value ?? cell.value,
          valueKey: key,
          people: (seen?.people ?? 0) + 1,
        })
      }
    }
    return [...counts.values()]
  }
  valuesByKey = async (studyIds: readonly string[], propertyId: string) =>
    studyIds.flatMap((studyId) =>
      Object.entries(this.classifications.get(studyId)?.values ?? {}).flatMap(([key, cells]) => {
        const cell = cells[propertyId]
        return cell ? [{ studyId, key, value: cell.value }] : []
      }),
    )
  propertiesOf = async (studyIds: readonly string[]) => {
    const ids = new Set(studyIds.flatMap((s) => this.classifications.get(s)?.properties ?? []))
    return [...ids].flatMap((id) => {
      const p = this.properties.get(id)
      return p ? [{ id: p.id, name: p.name }] : []
    })
  }
}
