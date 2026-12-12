import { countedFacts } from './confidence.ts'
import type { FactNow, Link } from './insights.ts'

/** Spec 042 US4: an insight's counted participants with one value of a property, for and against. */
export type Group = {
  readonly value: string | null
  readonly support: number
  readonly counter: number
}

/**
 * The counted participants of an insight per value of a property (FR-009, FR-011): a participant
 * is one person of one study, as the insight counts them; survey facts have none. `null` is
 * "No value", listed last; the others by participants, then by value.
 */
export const groupsOf = (
  links: readonly Link[],
  facts: ReadonlyMap<string, FactNow>,
  projectStudyIds: ReadonlySet<string>,
  valueFor: (studyId: string, code: string) => string | null,
): Group[] => {
  const people = (role: Link['role']) => {
    const seen = new Map<string, string | null>()
    for (const f of countedFacts(links, facts, projectStudyIds, role))
      for (const p of f.participants) seen.set(`${f.studyId}|${p}`, valueFor(f.studyId, p))
    return [...seen.values()]
  }
  const groups = new Map<string | null, { support: number; counter: number }>()
  const add = (value: string | null, side: 'support' | 'counter') => {
    const g = groups.get(value) ?? { support: 0, counter: 0 }
    groups.set(value, { ...g, [side]: g[side] + 1 })
  }
  for (const v of people('support')) add(v, 'support')
  for (const v of people('counter')) add(v, 'counter')
  return [...groups.entries()]
    .map(([value, g]) => ({ value, ...g }))
    .sort(
      (a, b) =>
        Number(a.value === null) - Number(b.value === null) ||
        b.support + b.counter - (a.support + a.counter) ||
        (a.value ?? '').localeCompare(b.value ?? ''),
    )
}

/** FR-010: an insight stays when one of its supporting participants has the value. */
export const inGroup = (groups: readonly Group[], value: string | null): boolean =>
  groups.some((g) => g.value === value && g.support > 0)
