import type { PersonProperty, StudyClassification } from '../domain/person-properties.ts'

/** A changed cell of a classification, or `all` when the list of properties or a name moved. */
export type Touched = 'all' | readonly { person: string; propertyId: string }[]

/** Spec 042: the shared list of properties and the studies' classifications. */
export type PersonPropertyStore = {
  /** Every property of the app with the number of studies using it. */
  list(): Promise<(PersonProperty & { studies: number })[]>
  count(): Promise<number>
  byId(id: string): Promise<PersonProperty | null>
  byIds(ids: readonly string[]): Promise<PersonProperty[]>
  /** Inserts unless a property has the same key; returns the one stored (the existing on a race). */
  insert(p: PersonProperty): Promise<{ property: PersonProperty; created: boolean }>
  /** False when another property has the key now (a rename racing a create). */
  rename(p: PersonProperty): Promise<boolean>
  delete(id: string): Promise<void>
  /** How many studies use the property. */
  usedBy(id: string): Promise<number>
  classification(studyId: string): Promise<StudyClassification>
  /**
   * Saves against `version` (0: none yet) and returns the new version; writes only the cells
   * touched. Throws `ConcurrencyError` on a stale version.
   */
  saveClassification(c: StudyClassification, version: number, touched: Touched): Promise<number>
  /** The values of a property in a team's studies, with how many people have each. */
  valuesUsed(
    teamId: string,
    propertyId: string,
  ): Promise<{ value: string; valueKey: string; people: number }[]>
  /** Spec 042 US4: a property's values in studies, by person key. */
  valuesByKey(
    studyIds: readonly string[],
    propertyId: string,
  ): Promise<{ studyId: string; key: string; value: string }[]>
  /** The properties the studies use, by name. */
  propertiesOf(studyIds: readonly string[]): Promise<{ id: string; name: string }[]>
}

/** The people of a study (research R1): names of its planned interviews and session interviewees. */
export type StudyPeople = {
  names(studyId: string): Promise<readonly string[]>
}
