import { err, fold, ok, type Result } from '@goodresearch/shared'

/**
 * Person properties (spec 042): free names that classify the people of a study ("Department",
 * "Job"), shared by the whole workspace so a name is reused rather than written again, and each
 * study's values for its people (reserved to the study's team).
 */

/** At most this many properties in a study (spec 042 edge cases). */
export const PROPERTIES_PER_STUDY = 20
/** At most this many properties in the app. */
export const PROPERTIES_IN_APP = 500

/** Case, accents, spaces and punctuation ignored: two names with one key are one property (R2). */
export const propertyKey = (name: string): string =>
  fold(name)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** The same fold for values: "sales " is "Sales" (R3). */
export const valueKey = (value: string): string => propertyKey(value)

/** A property's name: trimmed, single spaces, 1 to 60 characters, a letter or a digit in it. */
export const propertyName = (name: string): Result<string, 'VALIDATION'> => {
  const clean = name.replace(/\s+/g, ' ').trim()
  return clean.length >= 1 && clean.length <= 60 && propertyKey(clean) !== ''
    ? ok(clean)
    : err('VALIDATION')
}

export type PersonProperty = {
  readonly id: string
  readonly name: string
  readonly nameKey: string
  readonly createdBy: string | null
  readonly createdAt: Date
  readonly version: number
}

const edits = (a: string, b: string): number => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        (row[j] ?? 0) + 1,
        (next[j - 1] ?? 0) + 1,
        (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    row = next
  }
  return row[b.length] ?? 0
}

/** "dept" in "department": same first letter, then the other letters in order. */
const abbreviates = (short: string, long: string): boolean => {
  if (short.length < 3 || short[0] !== long[0]) return false
  let at = 0
  for (const c of long) if (c === short[at]) at++
  return at === short.length
}

/** How close a key is to what is typed: 0 same, 1 prefix, 2 abbreviation, 3 one or two letters. */
const closeness = (query: string, key: string): number | null => {
  if (query === '') return null
  if (key === query) return 0
  if (key.startsWith(query) || query.startsWith(key)) return 1
  const [short, long] = query.length <= key.length ? [query, key] : [key, query]
  if (abbreviates(short.replaceAll(' ', ''), long.replaceAll(' ', ''))) return 2
  if (Math.min(query.length, key.length) >= 4 && edits(query, key) <= 2) return 3
  return null
}

/**
 * What "Already exists" lists first while a name is typed (FR-003): the close names by closeness,
 * then the others; alphabetical inside each group.
 */
export const closeNames = <T extends { readonly name: string }>(
  query: string,
  items: readonly T[],
): { item: T; close: boolean }[] => {
  const q = propertyKey(query)
  return items
    .map((item) => ({ item, rank: closeness(q, propertyKey(item.name)) }))
    .sort(
      (a, b) =>
        (a.rank ?? 9) - (b.rank ?? 9) ||
        a.item.name.localeCompare(b.item.name, undefined, { sensitivity: 'base' }),
    )
    .map(({ item, rank }) => ({ item, close: rank !== null }))
}

export type PropertyValue = { readonly value: string; readonly by: string; readonly at: Date }

/**
 * The properties a study uses, in order, and its people's values. A person is an interviewee of the
 * study by the key of their name (`nameKey`, the key of pseudonyms, R1).
 */
export type StudyClassification = {
  readonly studyId: string
  readonly properties: readonly string[]
  readonly values: Readonly<Record<string, Readonly<Record<string, PropertyValue>>>>
  readonly updatedBy: string | null
  readonly updatedAt: Date | null
  /** Null until it is first saved. */
  readonly version: number | null
}

export type ClassificationError = 'VALIDATION' | 'TOO_MANY_PROPERTIES' | 'PROPERTY_NOT_IN_STUDY'

export const emptyClassification = (studyId: string): StudyClassification => ({
  studyId,
  properties: [],
  values: {},
  updatedBy: null,
  updatedAt: null,
  version: null,
})

const withValues = (
  c: StudyClassification,
  values: Record<string, Record<string, PropertyValue>>,
): StudyClassification => ({
  ...c,
  values: Object.fromEntries(Object.entries(values).filter(([, v]) => Object.keys(v).length > 0)),
})

/** Adds, removes and orders the study's properties; a removed property takes its values. */
export const setProperties = (
  c: StudyClassification,
  ids: readonly string[],
  by: string,
  at: Date,
): Result<StudyClassification, ClassificationError> => {
  if (new Set(ids).size !== ids.length || ids.some((id) => id === '')) return err('VALIDATION')
  if (ids.length > PROPERTIES_PER_STUDY) return err('TOO_MANY_PROPERTIES')
  const kept = new Set(ids)
  const values = Object.fromEntries(
    Object.entries(c.values).map(([person, v]) => [
      person,
      Object.fromEntries(Object.entries(v).filter(([p]) => kept.has(p))),
    ]),
  )
  return ok(withValues({ ...c, properties: [...ids], updatedBy: by, updatedAt: at }, values))
}

/**
 * One person's value for one property. `spelling` is how the team already writes the same value
 * (R3): kept when it is the same value once folded.
 */
export const setValue = (
  c: StudyClassification,
  person: string,
  propertyId: string,
  value: string,
  spelling: string | null,
  by: string,
  at: Date,
): Result<StudyClassification, ClassificationError> => {
  if (!c.properties.includes(propertyId)) return err('PROPERTY_NOT_IN_STUDY')
  const clean = value.replace(/\s+/g, ' ').trim()
  // A letter or a digit: "-" stands for "No value" in the Insights filter.
  if (person === '' || clean.length < 1 || clean.length > 120 || valueKey(clean) === '')
    return err('VALIDATION')
  const written = spelling !== null && valueKey(spelling) === valueKey(clean) ? spelling : clean
  return ok({
    ...c,
    values: {
      ...c.values,
      [person]: { ...c.values[person], [propertyId]: { value: written, by, at } },
    },
  })
}

export const clearValue = (
  c: StudyClassification,
  person: string,
  propertyId: string,
): StudyClassification => {
  const current = c.values[person]
  if (!current?.[propertyId]) return c
  const { [propertyId]: _, ...rest } = current
  return withValues(c, { ...c.values, [person]: rest })
}

/**
 * A person to interview renamed in the schedule: their values follow (R4). The old name keeps
 * them too: a session's interviewee may still bear it, and the facts analysed under it find the
 * person's values by that name (review of PR #62).
 */
export const renamePerson = (
  c: StudyClassification,
  from: string,
  to: string,
): StudyClassification => {
  const moving = c.values[from]
  if (from === to || !moving) return c
  return withValues(c, { ...c.values, [to]: { ...moving, ...c.values[to] } })
}

/** A person no longer of the study: their values leave with them (spec 042 edge cases). */
export const forgetPerson = (c: StudyClassification, person: string): StudyClassification => {
  if (!c.values[person]) return c
  const { [person]: _, ...others } = c.values
  return withValues(c, others)
}
