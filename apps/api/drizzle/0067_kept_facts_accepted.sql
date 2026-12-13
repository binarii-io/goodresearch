-- Spec 047 FR-007: a fact kept in an insight is correct, so a fact still to decide that a link
-- holds kept (counted) is accepted, decided by the earliest keeper who may decide in its study
-- (a member of the study's team, or an admin), at the time of that keep, as Evidence's decision
-- path does: an observation's fact with its observation, a task fact with its "figures changed"
-- cleared, an interview fact only with a verbatim in use and its people known. Folder access is
-- not checked here (it needs the source): a person could keep a fact only from a card whose study
-- they could open. Accepted, edited and rejected facts are left as they are; a second run finds
-- nothing to do.
WITH keep AS (
  SELECT DISTINCT ON (l.fact_id) l.fact_id,
    COALESCE(l.reviewed_by, l."by") AS decided_by,
    COALESCE(l.reviewed_at, l."at") AS decided_at
  FROM "synthesis_insight_facts" l
  JOIN "evidence_facts" f ON f.id = l.fact_id
  JOIN "research_studies" st ON st.id = f.study_id
  WHERE l.review = 'kept' AND l.state = 'counted' AND f.status = 'proposed'
    AND (
      EXISTS (
        SELECT 1 FROM "workspace_team_memberships" m
        WHERE m.team_id = st.team_id AND m.account_id = COALESCE(l.reviewed_by, l."by")
      )
      OR EXISTS (
        SELECT 1 FROM "auth_users" u
        WHERE u.id = COALESCE(l.reviewed_by, l."by") AND u.role = 'admin'
      )
    )
    -- An interview fact is accepted only as its decision path allows: one verbatim still in use,
    -- and every such verbatim's participant known (research R8).
    AND (f.source <> 'interview' OR (
      EXISTS (
        SELECT 1 FROM "evidence_fact_verbatims" fv
        JOIN "evidence_verbatims" v ON v.id = fv.verbatim_id
        WHERE fv.fact_id = f.id AND NOT v.set_aside
      )
      AND NOT EXISTS (
        SELECT 1 FROM "evidence_fact_verbatims" fv
        JOIN "evidence_verbatims" v ON v.id = fv.verbatim_id
        WHERE fv.fact_id = f.id AND NOT v.set_aside AND v.participant IS NULL
      )
    ))
  ORDER BY l.fact_id, COALESCE(l.reviewed_at, l."at")
)
UPDATE "usability_observations" o
SET status = 'accepted', decided_by = k.decided_by, decided_at = k.decided_at, version = o.version + 1
FROM keep k
JOIN "evidence_usability_supports" s ON s.fact_id = k.fact_id
WHERE o.id = s.observation_id AND o.status = 'proposed';
--> statement-breakpoint
WITH keep AS (
  SELECT DISTINCT ON (l.fact_id) l.fact_id
  FROM "synthesis_insight_facts" l
  JOIN "evidence_facts" f ON f.id = l.fact_id
  JOIN "research_studies" st ON st.id = f.study_id
  WHERE l.review = 'kept' AND l.state = 'counted' AND f.status = 'proposed' AND f.source = 'usability'
    AND (
      EXISTS (
        SELECT 1 FROM "workspace_team_memberships" m
        WHERE m.team_id = st.team_id AND m.account_id = COALESCE(l.reviewed_by, l."by")
      )
      OR EXISTS (
        SELECT 1 FROM "auth_users" u
        WHERE u.id = COALESCE(l.reviewed_by, l."by") AND u.role = 'admin'
      )
    )
)
UPDATE "evidence_usability_supports" s
SET figures_changed = false
FROM keep k
WHERE s.fact_id = k.fact_id AND s.task_id IS NOT NULL AND s.figures_changed;
--> statement-breakpoint
WITH keep AS (
  SELECT DISTINCT ON (l.fact_id) l.fact_id,
    COALESCE(l.reviewed_by, l."by") AS decided_by,
    COALESCE(l.reviewed_at, l."at") AS decided_at
  FROM "synthesis_insight_facts" l
  JOIN "evidence_facts" f ON f.id = l.fact_id
  JOIN "research_studies" st ON st.id = f.study_id
  WHERE l.review = 'kept' AND l.state = 'counted' AND f.status = 'proposed'
    AND (
      EXISTS (
        SELECT 1 FROM "workspace_team_memberships" m
        WHERE m.team_id = st.team_id AND m.account_id = COALESCE(l.reviewed_by, l."by")
      )
      OR EXISTS (
        SELECT 1 FROM "auth_users" u
        WHERE u.id = COALESCE(l.reviewed_by, l."by") AND u.role = 'admin'
      )
    )
    AND (f.source <> 'interview' OR (
      EXISTS (
        SELECT 1 FROM "evidence_fact_verbatims" fv
        JOIN "evidence_verbatims" v ON v.id = fv.verbatim_id
        WHERE fv.fact_id = f.id AND NOT v.set_aside
      )
      AND NOT EXISTS (
        SELECT 1 FROM "evidence_fact_verbatims" fv
        JOIN "evidence_verbatims" v ON v.id = fv.verbatim_id
        WHERE fv.fact_id = f.id AND NOT v.set_aside AND v.participant IS NULL
      )
    ))
  ORDER BY l.fact_id, COALESCE(l.reviewed_at, l."at")
)
UPDATE "evidence_facts" f
SET status = 'accepted', decided_by = k.decided_by, decided_at = k.decided_at, version = f.version + 1
FROM keep k
WHERE f.id = k.fact_id;
