import { ConcurrencyError } from '@goodresearch/shared'
import { and, count, eq, inArray, sql } from 'drizzle-orm'
import type { Db } from '#platform/db.ts'
import type { PersonPropertyStore } from '../application/person-property-ports.ts'
import {
  emptyClassification,
  type PersonProperty,
  type PropertyValue,
  valueKey,
} from '../domain/person-properties.ts'
import {
  researchPersonProperties,
  researchPersonValues,
  researchStudies,
  researchStudyClassifications,
} from './schema.ts'

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  ((error as { code?: string }).code === '23505' ||
    (error as { cause?: { code?: string } }).cause?.code === '23505')

/** Spec 042: the shared list of person properties and the studies' classifications. */
export const drizzlePersonPropertyStore = (db: Db): PersonPropertyStore => {
  const usedIn = sql<number>`(select count(*)::int from ${researchStudyClassifications} c where c.property_ids ? ${researchPersonProperties.id})`

  const property = (row: typeof researchPersonProperties.$inferSelect): PersonProperty => ({
    id: row.id,
    name: row.name,
    nameKey: row.nameKey,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    version: row.version,
  })

  return {
    list: async () =>
      (
        await db
          .select({ row: researchPersonProperties, studies: usedIn })
          .from(researchPersonProperties)
      ).map(({ row, studies }) => ({ ...property(row), studies })),

    count: async () => {
      const [row] = await db.select({ n: count() }).from(researchPersonProperties)
      return row?.n ?? 0
    },

    byId: async (id) => {
      const [row] = await db
        .select()
        .from(researchPersonProperties)
        .where(eq(researchPersonProperties.id, id))
      return row ? property(row) : null
    },

    byIds: async (ids) =>
      ids.length === 0
        ? []
        : (
            await db
              .select()
              .from(researchPersonProperties)
              .where(inArray(researchPersonProperties.id, [...ids]))
          ).map(property),

    insert: async (p) => {
      const inserted = await db
        .insert(researchPersonProperties)
        .values(p)
        .onConflictDoNothing({ target: researchPersonProperties.nameKey })
        .returning()
      if (inserted[0]) return { property: property(inserted[0]), created: true }
      const [existing] = await db
        .select()
        .from(researchPersonProperties)
        .where(eq(researchPersonProperties.nameKey, p.nameKey))
      if (!existing) throw new ConcurrencyError()
      return { property: property(existing), created: false }
    },

    rename: async (p) => {
      try {
        const updated = await db
          .update(researchPersonProperties)
          .set({
            name: p.name,
            nameKey: p.nameKey,
            version: sql`${researchPersonProperties.version} + 1`,
          })
          .where(
            and(
              eq(researchPersonProperties.id, p.id),
              eq(researchPersonProperties.version, p.version),
            ),
          )
          .returning({ id: researchPersonProperties.id })
        if (updated.length === 0) throw new ConcurrencyError()
        return true
      } catch (error) {
        if (isUniqueViolation(error)) return false
        throw error
      }
    },

    delete: async (id) => {
      await db.delete(researchPersonProperties).where(eq(researchPersonProperties.id, id))
    },

    usedBy: async (id) => {
      const [row] = await db
        .select({ n: count() })
        .from(researchStudyClassifications)
        .where(sql`${researchStudyClassifications.propertyIds} ? ${id}`)
      return row?.n ?? 0
    },

    classification: async (studyId) => {
      const [head] = await db
        .select()
        .from(researchStudyClassifications)
        .where(eq(researchStudyClassifications.studyId, studyId))
      if (!head) return emptyClassification(studyId)
      const rows = await db
        .select()
        .from(researchPersonValues)
        .where(eq(researchPersonValues.studyId, studyId))
      const values: Record<string, Record<string, PropertyValue>> = {}
      for (const r of rows)
        values[r.personKey] = {
          ...values[r.personKey],
          [r.propertyId]: { value: r.value, by: r.setBy ?? '', at: r.setAt },
        }
      return {
        studyId,
        properties: head.propertyIds,
        values,
        updatedBy: head.updatedBy,
        updatedAt: head.updatedAt,
        version: head.version,
      }
    },

    saveClassification: async (c, version, touched) =>
      db.transaction(async (tx) => {
        const at = c.updatedAt ?? new Date()
        if (version === 0) {
          const inserted = await tx
            .insert(researchStudyClassifications)
            .values({
              studyId: c.studyId,
              propertyIds: [...c.properties],
              updatedBy: c.updatedBy,
              updatedAt: at,
              version: 1,
            })
            .onConflictDoNothing({ target: researchStudyClassifications.studyId })
            .returning({ id: researchStudyClassifications.studyId })
          if (inserted.length === 0) throw new ConcurrencyError()
        } else {
          const updated = await tx
            .update(researchStudyClassifications)
            .set({
              propertyIds: [...c.properties],
              updatedBy: c.updatedBy,
              updatedAt: at,
              // A cell is not the list: saving a value never stales the list a person holds
              // (FR-015, review of PR #62); the check above still orders it after a list change.
              version: touched === 'all' ? version + 1 : version,
            })
            .where(
              and(
                eq(researchStudyClassifications.studyId, c.studyId),
                eq(researchStudyClassifications.version, version),
              ),
            )
            .returning({ id: researchStudyClassifications.studyId })
          if (updated.length === 0) throw new ConcurrencyError()
        }
        const cells =
          touched === 'all'
            ? null
            : touched.map((t) => ({ ...t, cell: c.values[t.person]?.[t.propertyId] ?? null }))
        if (cells === null) {
          await tx.delete(researchPersonValues).where(eq(researchPersonValues.studyId, c.studyId))
          const rows = Object.entries(c.values).flatMap(([personKey, v]) =>
            Object.entries(v).map(([propertyId, cell]) => ({
              studyId: c.studyId,
              personKey,
              propertyId,
              value: cell.value,
              valueKey: valueKey(cell.value),
              setBy: cell.by || null,
              setAt: cell.at,
            })),
          )
          if (rows.length > 0) await tx.insert(researchPersonValues).values(rows)
        } else
          for (const { person, propertyId, cell } of cells) {
            await tx
              .delete(researchPersonValues)
              .where(
                and(
                  eq(researchPersonValues.studyId, c.studyId),
                  eq(researchPersonValues.personKey, person),
                  eq(researchPersonValues.propertyId, propertyId),
                ),
              )
            if (cell)
              await tx.insert(researchPersonValues).values({
                studyId: c.studyId,
                personKey: person,
                propertyId,
                value: cell.value,
                valueKey: valueKey(cell.value),
                setBy: cell.by || null,
                setAt: cell.at,
              })
          }
        return version === 0 || touched === 'all' ? version + 1 : version
      }),

    valuesUsed: async (teamId, propertyId) => {
      const rows = await db
        .select({
          valueKey: researchPersonValues.valueKey,
          // The spelling written first (spec 042 FR-006).
          value: sql<string>`(array_agg(${researchPersonValues.value} order by ${researchPersonValues.setAt}, ${researchPersonValues.value}))[1]`,
          people: sql<number>`count(*)::int`,
        })
        .from(researchPersonValues)
        .innerJoin(researchStudies, eq(researchStudies.id, researchPersonValues.studyId))
        .where(
          and(eq(researchStudies.teamId, teamId), eq(researchPersonValues.propertyId, propertyId)),
        )
        .groupBy(researchPersonValues.valueKey)
      return rows
    },

    valuesByKey: async (studyIds, propertyId) =>
      studyIds.length === 0
        ? []
        : db
            .select({
              studyId: researchPersonValues.studyId,
              key: researchPersonValues.personKey,
              value: researchPersonValues.value,
            })
            .from(researchPersonValues)
            .where(
              and(
                inArray(researchPersonValues.studyId, [...studyIds]),
                eq(researchPersonValues.propertyId, propertyId),
              ),
            ),

    propertiesOf: async (studyIds) =>
      studyIds.length === 0
        ? []
        : db
            .selectDistinct({
              id: researchPersonProperties.id,
              name: researchPersonProperties.name,
            })
            .from(researchPersonProperties)
            .innerJoin(
              researchStudyClassifications,
              sql`${researchStudyClassifications.propertyIds} ? ${researchPersonProperties.id}`,
            )
            .where(inArray(researchStudyClassifications.studyId, [...studyIds])),
  }
}
