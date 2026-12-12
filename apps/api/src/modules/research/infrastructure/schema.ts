import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { auth_users } from '#platform/auth/auth-schema.ts'

export const researchProjects = pgTable(
  'research_projects',
  {
    id: text('id').primaryKey(),
    // Team of the workspace module, referenced by id only. The foreign key (ON DELETE RESTRICT) lives in
    // migration 0001 so that this module never imports another module's tables (docs/standards.md §6).
    teamId: text('team_id').notNull(),
    name: text('name').notNull(),
    goal: text('goal').notNull().default(''),
    createdBy: text('created_by').references(() => auth_users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    version: integer('version').notNull().default(0),
  },
  (t) => [index('research_projects_team_updated_idx').on(t.teamId, t.updatedAt)],
)

export const researchStudies = pgTable(
  'research_studies',
  {
    id: text('id').primaryKey(),
    /** Spec 019: the owner; the key to the workspace's teams is added in SQL, as for projects. */
    teamId: text('team_id').notNull(),
    /** Spec 019: read by the AI steps inside the study. */
    goal: text('goal').notNull().default(''),
    name: text('name').notNull(),
    type: text('type').notNull(),
    /** Spec 009: names and titles use pseudonyms. */
    anonymised: boolean('anonymised').notNull().default(false),
    /** Spec 012: the text Analysis reads, `with-corrections` or `clean-only`. */
    textAnalysed: text('text_analysed').notNull().default('with-corrections'),
    createdBy: text('created_by').references(() => auth_users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    version: integer('version').notNull().default(0),
  },
  (t) => [index('research_studies_team_updated_idx').on(t.teamId, t.updatedAt)],
)

/** Spec 019: the projects a study feeds. Deleting a project takes its links, not its studies. */
export const researchStudyProjects = pgTable(
  'research_study_projects',
  {
    studyId: text('study_id')
      .notNull()
      .references(() => researchStudies.id, { onDelete: 'cascade' }),
    projectId: text('project_id')
      .notNull()
      .references(() => researchProjects.id, { onDelete: 'cascade' }),
    linkedAt: timestamp('linked_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.studyId, t.projectId] }),
    index('research_study_projects_project_idx').on(t.projectId),
  ],
)

/** One interview guide per study (spec 006); the content is checked by the domain. */
export const researchInterviewGuides = pgTable('research_interview_guides', {
  studyId: text('study_id')
    .primaryKey()
    .references(() => researchStudies.id, { onDelete: 'cascade' }),
  content: jsonb('content').notNull(),
  origin: text('origin').notNull(),
  updatedBy: text('updated_by').references(() => auth_users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  version: integer('version').notNull().default(0),
})

/** The questionnaire of a survey study (spec 027). */
export const researchQuestionnaires = pgTable('research_questionnaires', {
  studyId: text('study_id')
    .primaryKey()
    .references(() => researchStudies.id, { onDelete: 'cascade' }),
  content: jsonb('content').notNull(),
  origin: text('origin').notNull(),
  updatedBy: text('updated_by').references(() => auth_users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  version: integer('version').notNull().default(0),
})

/** The test protocol of a usability test study (spec 036). */
export const researchTestProtocols = pgTable('research_test_protocols', {
  studyId: text('study_id')
    .primaryKey()
    .references(() => researchStudies.id, { onDelete: 'cascade' }),
  content: jsonb('content').notNull(),
  origin: text('origin').notNull(),
  updatedBy: text('updated_by').references(() => auth_users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  version: integer('version').notNull().default(0),
})

/**
 * Every saved version of a test protocol (spec 037 FR-010): written with each save, never changed,
 * so a test session keeps the tasks it was run against.
 */
export const researchTestProtocolVersions = pgTable(
  'research_test_protocol_versions',
  {
    studyId: text('study_id')
      .notNull()
      .references(() => researchStudies.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    content: jsonb('content').notNull(),
    savedAt: timestamp('saved_at', { withTimezone: true }).notNull(),
    savedBy: text('saved_by').references(() => auth_users.id, { onDelete: 'set null' }),
  },
  (t) => [primaryKey({ columns: [t.studyId, t.version] })],
)

/** What a person checked before the first session of a usability test (spec 036 US6). */
export const researchProtocolChecks = pgTable(
  'research_protocol_checks',
  {
    studyId: text('study_id')
      .notNull()
      .references(() => researchStudies.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    protocolVersion: integer('protocol_version').notNull(),
    markedBy: text('marked_by').references(() => auth_users.id, { onDelete: 'set null' }),
    markedAt: timestamp('marked_at', { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.studyId, t.kind] })],
)

/** What a person checked before sending a questionnaire (spec 027 US6). */
export const researchQuestionnaireChecks = pgTable(
  'research_questionnaire_checks',
  {
    studyId: text('study_id')
      .notNull()
      .references(() => researchStudies.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    people: integer('people'),
    questionnaireVersion: integer('questionnaire_version').notNull(),
    markedBy: text('marked_by').references(() => auth_users.id, { onDelete: 'set null' }),
    markedAt: timestamp('marked_at', { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.studyId, t.kind] })],
)

/** The interview schedule of a study (spec 006 US5). */
export const researchPlannedInterviews = pgTable(
  'research_planned_interviews',
  {
    id: text('id').primaryKey(),
    studyId: text('study_id')
      .notNull()
      .references(() => researchStudies.id, { onDelete: 'cascade' }),
    interviewee: text('interviewee').notNull(),
    role: text('role').notNull().default(''),
    interviewers: text('interviewers').notNull().default(''),
    scheduledAt: timestamp('scheduled_at', { withTimezone: true }),
    status: text('status').notNull(),
    notes: text('notes').notNull().default(''),
    createdBy: text('created_by').references(() => auth_users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    version: integer('version').notNull().default(0),
  },
  (t) => [index('research_planned_interviews_study_idx').on(t.studyId, t.scheduledAt)],
)

/** Spec 042: the workspace's shared list of person properties; one per folded name (R2). */
export const researchPersonProperties = pgTable(
  'research_person_properties',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    nameKey: text('name_key').notNull(),
    createdBy: text('created_by').references(() => auth_users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    version: integer('version').notNull().default(0),
  },
  (t) => [uniqueIndex('research_person_properties_key_idx').on(t.nameKey)],
)

/** Spec 042: the properties a study uses, in order (its classification). */
export const researchStudyClassifications = pgTable('research_study_classifications', {
  studyId: text('study_id')
    .primaryKey()
    .references(() => researchStudies.id, { onDelete: 'cascade' }),
  propertyIds: jsonb('property_ids').$type<string[]>().notNull(),
  updatedBy: text('updated_by').references(() => auth_users.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  version: integer('version').notNull().default(1),
})

/** Spec 042: one person's value for one property in a study; reserved to the study's team. */
export const researchPersonValues = pgTable(
  'research_person_values',
  {
    studyId: text('study_id')
      .notNull()
      .references(() => researchStudies.id, { onDelete: 'cascade' }),
    /** The person's folded name (`nameKey`, the key of pseudonyms, research R1). */
    personKey: text('person_key').notNull(),
    propertyId: text('property_id')
      .notNull()
      .references(() => researchPersonProperties.id, { onDelete: 'cascade' }),
    value: text('value').notNull(),
    valueKey: text('value_key').notNull(),
    setBy: text('set_by').references(() => auth_users.id, { onDelete: 'set null' }),
    setAt: timestamp('set_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.studyId, t.personKey, t.propertyId] }),
    index('research_person_values_property_idx').on(t.propertyId, t.valueKey),
  ],
)
