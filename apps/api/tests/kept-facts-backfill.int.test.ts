import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { newId } from '@goodresearch/shared'
import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ingestionSessions } from '../src/modules/ingestion/infrastructure/schema.ts'
import { researchProjects, researchStudies } from '../src/modules/research/infrastructure/schema.ts'
import type { Insight, Link } from '../src/modules/synthesis/domain/insights.ts'
import { createSynthesisStore } from '../src/modules/synthesis/infrastructure/synthesis.drizzle-store.ts'
import { createTestDatabase } from './support/database.ts'
import { insertTeams } from './support/fixtures.ts'

const migration = readFileSync(
  fileURLToPath(new URL('../drizzle/0067_kept_facts_accepted.sql', import.meta.url)),
  'utf8',
)

/** Spec 047 FR-007: facts kept in an insight and still to decide are accepted, once. */
describe('migration 0067: kept facts accepted, on PostgreSQL', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let projectId: string
  const studyId = newId()
  const created = new Date('2026-11-01T10:00:00Z')
  const early = new Date('2026-12-01T10:00:00Z')
  const late = new Date('2026-12-05T10:00:00Z')

  // Survey and usability facts need no session; an interview fact is on the study's session.
  const fact = async (status: string, over: { source?: string; sessionId?: string } = {}) => {
    const id = newId()
    await database.db.execute(sql`
      INSERT INTO evidence_facts (id, source, session_id, study_id, statement_en, statement_fr, polarity, origin, status, version, created_at)
      VALUES (${id}, ${over.source ?? 'survey'}, ${over.sessionId ?? null}, ${studyId}, 'A fact', 'Un fait', 'negative', 'ai', ${status}, 2, ${created})`)
    return id
  }
  /** An interview fact citing verbatims: each with its participant (null: unknown) and set aside or not. */
  const interviewFact = async (
    sessionId: string,
    verbatims: { participant: string | null; setAside?: boolean }[],
  ) => {
    const id = await fact('proposed', { source: 'interview', sessionId })
    for (const v of verbatims) {
      const verbatimId = newId()
      await database.db.execute(sql`
        INSERT INTO evidence_verbatims (id, session_id, study_id, segment_id, "offset", length, text, participant, origin, set_aside, created_by, created_at)
        VALUES (${verbatimId}, ${sessionId}, ${studyId}, 'sg', 0, 4, 'Said', ${v.participant}, 'ai', ${v.setAside ?? false}, 'ai', ${created})`)
      await database.db.execute(sql`
        INSERT INTO evidence_fact_verbatims (fact_id, verbatim_id) VALUES (${id}, ${verbatimId})`)
    }
    return id
  }
  const link = (factId: string, over: Partial<Link> = {}): Link => ({
    factId,
    role: 'support',
    state: 'counted',
    origin: 'ai',
    snapshot: { version: 2, polarity: 'negative', themeId: null, statementEn: 'A fact' },
    by: 'ai',
    at: created,
    review: 'to-review',
    reviewedBy: null,
    reviewedAt: null,
    ...over,
  })
  const insight = (links: Link[]): Insight => ({
    id: newId(),
    projectId,
    theme: { key: 'other', title: 'Other' },
    statement: { en: 'S', fr: 'S' },
    description: { en: '', fr: '' },
    counterEvidence: { en: '', fr: '' },
    minorityView: { en: '', fr: '' },
    translation: 'done',
    origin: 'ai',
    status: 'proposed',
    runId: null,
    decidedBy: null,
    decidedAt: null,
    version: 1,
    links,
  })
  const kept = (by: string, at: Date) => ({
    review: 'kept' as const,
    reviewedBy: by,
    reviewedAt: at,
  })
  const factRow = async (id: string) =>
    (
      await database.db.execute(
        sql`SELECT status, decided_by, decided_at, version FROM evidence_facts WHERE id = ${id}`,
      )
    ).rows[0]
  const apply = async () => {
    for (const statement of migration.split('--> statement-breakpoint'))
      await database.db.execute(sql.raw(statement))
  }

  beforeAll(async () => {
    database = await createTestDatabase()
    const [teamId] = await insertTeams(database.db, ['Team'])
    // p1, p2: members of the study's team; admin: a workspace admin; reader: outside the team.
    for (const [id, role] of [
      ['p1', 'member'],
      ['p2', 'member'],
      ['admin', 'admin'],
      ['reader', 'member'],
    ] as const)
      await database.db.execute(sql`
        INSERT INTO auth_users (id, name, email, role) VALUES (${id}, ${id}, ${`${id}@example.org`}, ${role})`)
    for (const id of ['p1', 'p2'])
      await database.db.execute(sql`
        INSERT INTO workspace_team_memberships (team_id, account_id, granted_at)
        VALUES (${teamId ?? ''}, ${id}, ${created})`)
    projectId = newId()
    await database.db.insert(researchProjects).values({
      id: projectId,
      teamId: teamId ?? '',
      name: 'P',
      goal: '',
      createdAt: created,
      updatedAt: created,
    })
    await database.db.insert(researchStudies).values({
      id: studyId,
      teamId: teamId ?? '',
      name: 'S',
      type: 'survey',
      createdAt: created,
      updatedAt: created,
    })
  })

  afterAll(async () => {
    await database?.close()
  })

  it('accepts only proposed facts kept, as their earliest keeper, and is idempotent', async () => {
    const store = createSynthesisStore(database.db)
    const keptTwice = await fact('proposed')
    const toReview = await fact('proposed')
    const dismissed = await fact('proposed')
    const rejected = await fact('rejected')
    const edited = await fact('edited')
    const observation = await fact('proposed', { source: 'usability' })
    const task = await fact('proposed', { source: 'usability' })
    const observationId = newId()
    const sessionId = newId()
    const analysisId = newId()
    await database.db.insert(ingestionSessions).values({
      id: sessionId,
      studyId,
      transcriptFileId: null,
      videoFileId: 'v1',
      media: [],
      state: 'validated',
      roster: [],
      createdAt: created,
      updatedAt: created,
    })
    // Interview facts follow their decision path: a verbatim in use, its people known (R8).
    const said = await interviewFact(sessionId, [
      { participant: 'P01' },
      { participant: null, setAside: true },
    ])
    const unknownSpeaker = await interviewFact(sessionId, [
      { participant: 'P01' },
      { participant: null },
    ])
    const allSetAside = await interviewFact(sessionId, [{ participant: 'P01', setAside: true }])
    // Kept by a reader first, then by a team member: the member decides. Kept only by a reader: left.
    const readerThenMember = await fact('proposed')
    const readerOnly = await fact('proposed')
    const byAdmin = await fact('proposed')
    await database.db.execute(sql`
      INSERT INTO usability_analyses (id, study_id, session_id, protocol_version, video_file_id, state, started_by, started_at)
      VALUES (${analysisId}, ${studyId}, ${sessionId}, 1, 'v1', 'done', 'p1', ${created})`)
    await database.db.execute(sql`
      INSERT INTO usability_observations (id, analysis_id, task_id, kind, moment_ms, text, origin, status, version)
      VALUES (${observationId}, ${analysisId}, 'tk', 'difficulty', 0, 'Hesitates', 'ai', 'proposed', 1)`)
    await database.db.execute(sql`
      INSERT INTO evidence_usability_supports (fact_id, observation_id, moment_ms) VALUES (${observation}, ${observationId}, 0)`)
    await database.db.execute(sql`
      INSERT INTO evidence_usability_supports (fact_id, study_id, task_id, outcomes, sessions, figures_changed)
      VALUES (${task}, ${studyId}, 'tk', '{}'::jsonb, 1, true)`)

    await store.saveInsight(
      insight([
        link(keptTwice, kept('p2', late)),
        link(toReview),
        link(dismissed, { state: 'unlinked', ...kept('p1', early) }),
        link(rejected, kept('p1', early)),
        link(edited, kept('p1', early)),
        link(observation, kept('p1', early)),
        link(task, kept('p1', early)),
        link(said, kept('p1', early)),
        link(unknownSpeaker, kept('p1', early)),
        link(allSetAside, kept('p1', early)),
        link(readerThenMember, kept('reader', early)),
        link(readerOnly, kept('reader', early)),
        link(byAdmin, kept('admin', early)),
      ]),
      null,
    )
    await store.saveInsight(
      insight([link(keptTwice, kept('p1', early)), link(readerThenMember, kept('p2', late))]),
      null,
    )

    await apply()

    expect(await factRow(keptTwice)).toMatchObject({
      status: 'accepted',
      decided_by: 'p1',
      version: 3,
    })
    expect(new Date((await factRow(keptTwice))?.decided_at as string)).toEqual(early)
    for (const id of [toReview, dismissed])
      expect(await factRow(id)).toMatchObject({ status: 'proposed', decided_by: null, version: 2 })
    expect(await factRow(rejected)).toMatchObject({ status: 'rejected', version: 2 })
    expect(await factRow(edited)).toMatchObject({ status: 'edited', version: 2 })
    expect(await factRow(observation)).toMatchObject({ status: 'accepted', decided_by: 'p1' })
    expect(
      (
        await database.db.execute(
          sql`SELECT status, decided_by, version FROM usability_observations WHERE id = ${observationId}`,
        )
      ).rows[0],
    ).toEqual({ status: 'accepted', decided_by: 'p1', version: 2 })
    expect(await factRow(task)).toMatchObject({ status: 'accepted' })
    expect(
      (
        await database.db.execute(
          sql`SELECT figures_changed FROM evidence_usability_supports WHERE fact_id = ${task}`,
        )
      ).rows[0],
    ).toEqual({ figures_changed: false })

    expect(await factRow(said)).toMatchObject({ status: 'accepted', decided_by: 'p1' })
    expect(await factRow(readerThenMember)).toMatchObject({ status: 'accepted', decided_by: 'p2' })
    expect(await factRow(byAdmin)).toMatchObject({ status: 'accepted', decided_by: 'admin' })
    for (const id of [unknownSpeaker, allSetAside, readerOnly])
      expect(await factRow(id)).toMatchObject({ status: 'proposed', version: 2 })

    await apply()
    expect(await factRow(keptTwice)).toMatchObject({ status: 'accepted', version: 3 })
  })
})
