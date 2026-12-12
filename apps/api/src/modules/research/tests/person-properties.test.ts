import { describe, expect, it } from 'vitest'
import {
  clearValue,
  closeNames,
  emptyClassification,
  PROPERTIES_PER_STUDY,
  propertyKey,
  propertyName,
  renamePerson,
  type StudyClassification,
  setProperties,
  setValue,
  valueKey,
} from '../domain/person-properties.ts'

const t0 = new Date('2026-12-12T10:00:00Z')
const t1 = new Date('2026-12-12T11:00:00Z')
const by = 'a1'

const withProps = (ids: string[]): StudyClassification => {
  const r = setProperties(emptyClassification('s1'), ids, by, t0)
  if (!r.ok) throw new Error(r.error)
  return r.value
}
const value = (c: StudyClassification, person: string, property: string) =>
  c.values[person]?.[property]?.value

describe('Person property names (spec 042 FR-001, R2)', () => {
  it('folds case, accents, spaces and punctuation into one key', () => {
    expect(propertyKey('Département')).toBe('departement')
    expect(propertyKey('  DEPARTEMENT. ')).toBe('departement')
    expect(propertyKey('Job  title')).toBe(propertyKey('job-title'))
    expect(valueKey(' Sales ')).toBe(valueKey('sales'))
  })

  it('takes a name of 1 to 60 characters with at least a letter or digit', () => {
    expect(propertyName('  Job   title ')).toEqual({ ok: true, value: 'Job title' })
    expect(propertyName(' ').ok).toBe(false)
    expect(propertyName('...').ok).toBe(false)
    expect(propertyName('a'.repeat(61)).ok).toBe(false)
    expect(propertyName('a'.repeat(60)).ok).toBe(true)
  })

  it('lists the same name first, then prefixes either way, then close spellings, then the rest', () => {
    const names = ['Site', 'Seniority', 'Department', 'Dept', 'Departmnet', 'Job']
    const listed = closeNames(
      'dept',
      names.map((name) => ({ name })),
    )
    expect(listed.map((l) => l.item.name)).toEqual([
      'Dept',
      'Department',
      'Departmnet',
      'Job',
      'Seniority',
      'Site',
    ])
    expect(listed.filter((l) => l.close).map((l) => l.item.name)).toEqual([
      'Dept',
      'Department',
      'Departmnet',
    ])
    expect(closeNames('departement', [{ name: 'Department' }])[0]?.close).toBe(true)
    // Short keys are close only when equal or a prefix.
    expect(closeNames('job', [{ name: 'Jab' }])[0]?.close).toBe(false)
    expect(closeNames('', [{ name: 'B' }, { name: 'a' }]).map((l) => l.item.name)).toEqual([
      'a',
      'B',
    ])
  })
})

describe('StudyClassification (spec 042 data model)', () => {
  it('orders the properties of a study, at most 20, without duplicates', () => {
    const c = withProps(['p1', 'p2'])
    expect(c.properties).toEqual(['p1', 'p2'])
    expect(c.updatedBy).toBe(by)
    expect(setProperties(c, ['p2', 'p1'], by, t1)).toMatchObject({
      ok: true,
      value: { properties: ['p2', 'p1'], updatedAt: t1 },
    })
    expect(setProperties(c, ['p1', 'p1'], by, t1)).toEqual({ ok: false, error: 'VALIDATION' })
    const many = Array.from({ length: PROPERTIES_PER_STUDY + 1 }, (_, i) => `p${i}`)
    expect(setProperties(c, many, by, t1)).toEqual({ ok: false, error: 'TOO_MANY_PROPERTIES' })
  })

  it('drops the values of a property removed from the study', () => {
    const c = withProps(['p1', 'p2'])
    const set = setValue(c, 'sam', 'p1', 'Sales', null, by, t0)
    const set2 = set.ok ? setValue(set.value, 'sam', 'p2', 'Lyon', null, by, t0) : set
    if (!set2.ok) throw new Error(set2.error)
    const removed = setProperties(set2.value, ['p2'], by, t1)
    if (!removed.ok) throw new Error(removed.error)
    expect(removed.value.values).toEqual({ sam: { p2: { value: 'Lyon', by, at: t0 } } })
  })

  it('sets a trimmed value of 1 to 120 characters on a property of the study', () => {
    const c = withProps(['p1'])
    const set = setValue(c, 'sam', 'p1', '  Sales  ', null, by, t1)
    expect(set.ok && value(set.value, 'sam', 'p1')).toBe('Sales')
    expect(set.ok && set.value.values.sam?.p1).toEqual({ value: 'Sales', by, at: t1 })
    expect(setValue(c, 'sam', 'p9', 'x', null, by, t1)).toEqual({
      ok: false,
      error: 'PROPERTY_NOT_IN_STUDY',
    })
    expect(setValue(c, 'sam', 'p1', ' ', null, by, t1)).toEqual({ ok: false, error: 'VALIDATION' })
    expect(setValue(c, 'sam', 'p1', 'a'.repeat(121), null, by, t1).ok).toBe(false)
    expect(setValue(c, '', 'p1', 'x', null, by, t1)).toEqual({ ok: false, error: 'VALIDATION' })
  })

  it('writes a value as it already exists when the same once folded (R3)', () => {
    const c = withProps(['p1'])
    const set = setValue(c, 'sam', 'p1', 'sales ', 'Sales', by, t1)
    expect(set.ok && value(set.value, 'sam', 'p1')).toBe('Sales')
    // A spelling that is not the same value is ignored.
    const other = setValue(c, 'sam', 'p1', 'Sale', 'Sales', by, t1)
    expect(other.ok && value(other.value, 'sam', 'p1')).toBe('Sale')
  })

  it('clears a value; the person goes when they have none left', () => {
    const c = withProps(['p1'])
    const set = setValue(c, 'sam', 'p1', 'Sales', null, by, t0)
    if (!set.ok) throw new Error(set.error)
    expect(clearValue(set.value, 'sam', 'p1').values).toEqual({})
    expect(clearValue(c, 'nobody', 'p1')).toBe(c)
  })

  it('gives a renamed person their values, kept under the old name too; values the new name holds stay (R4)', () => {
    let c = withProps(['p1', 'p2'])
    for (const [person, property, v] of [
      ['sam', 'p1', 'Sales'],
      ['sam', 'p2', 'Lyon'],
      ['sam lee', 'p1', 'Support'],
    ] as const) {
      const r = setValue(c, person, property, v, null, by, t0)
      if (!r.ok) throw new Error(r.error)
      c = r.value
    }
    const moved = renamePerson(c, 'sam', 'sam lee')
    expect(value(moved, 'sam lee', 'p1')).toBe('Support')
    expect(value(moved, 'sam lee', 'p2')).toBe('Lyon')
    expect(value(moved, 'sam', 'p1')).toBe('Sales')
    expect(renamePerson(c, 'sam', 'sam')).toBe(c)
    expect(renamePerson(c, 'nobody', 'x')).toBe(c)
  })
})
