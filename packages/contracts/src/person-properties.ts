import { z } from 'zod'
import { Id, Version } from './common.ts'

/** Spec 042: a property of the app's shared list, with the number of studies using it. */
export const PersonProperty = z
  .object({
    id: Id,
    name: z.string(),
    studies: z.number().int().nonnegative(),
    version: Version,
  })
  .meta({ id: 'PersonProperty' })
export type PersonProperty = z.infer<typeof PersonProperty>

export const PersonPropertiesQuery = z.object({ q: z.string().max(60).optional() })

/** Close names first (research R2); `close` marks them ("Already exists"). */
export const PersonProperties = z
  .object({
    properties: z.array(PersonProperty.extend({ close: z.boolean() })),
    /** Spec 042 FR-013: the person may rename and delete properties. */
    canManage: z.boolean(),
  })
  .meta({ id: 'PersonProperties' })

export const NewPersonProperty = z
  .object({ name: z.string().min(1).max(60) })
  .meta({ id: 'NewPersonProperty' })

export const PersonPropertyAck = z
  .object({ id: Id, name: z.string(), created: z.boolean() })
  .meta({ id: 'PersonPropertyAck' })

export const RenamePersonProperty = z
  .object({ name: z.string().min(1).max(60), version: Version })
  .meta({ id: 'RenamePersonProperty' })

export const PersonPropertyParams = z.object({ propertyId: Id })

/** A study's properties in order and its people's values (reserved to the study's team). */
export const StudyClassification = z
  .object({
    version: Version,
    properties: z.array(z.object({ id: Id, name: z.string() })),
    /** By person key (the folded name, research R1): property id → value. */
    people: z.record(z.string(), z.record(z.string(), z.string())),
    canChange: z.boolean(),
  })
  .meta({ id: 'StudyClassification' })
export type StudyClassification = z.infer<typeof StudyClassification>

export const SetStudyProperties = z
  .object({ version: Version, propertyIds: z.array(Id).max(20) })
  .meta({ id: 'SetStudyProperties' })

export const SetPersonValue = z
  .object({
    /** The person's name as shown (person to interview, or session interviewee). */
    person: z.string().min(1).max(120),
    propertyId: Id,
    /** Null clears the value. */
    value: z.string().max(120).nullable(),
  })
  .meta({ id: 'SetPersonValue' })

export const PersonValueAck = z
  .object({ version: Version, value: z.string().nullable() })
  .meta({ id: 'PersonValueAck' })

export const ValueSuggestionsQuery = z.object({
  propertyId: Id,
  q: z.string().max(120).optional(),
})

export const ValueSuggestions = z
  .object({
    values: z.array(z.object({ value: z.string(), people: z.number().int().nonnegative() })),
  })
  .meta({ id: 'ValueSuggestions' })
