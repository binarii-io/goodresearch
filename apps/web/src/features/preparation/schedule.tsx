import {
  getListPlannedInterviewsQueryKey,
  type PlannedInterview,
  useAddPlannedInterview,
  useDeletePlannedInterview,
  useGetFieldwork,
  useListPlannedInterviews,
  useUpdatePlannedInterview,
} from '@goodresearch/api-client'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@goodresearch/ui/components/alert-dialog'
import { Badge } from '@goodresearch/ui/components/badge'
import { Button } from '@goodresearch/ui/components/button'
import { SectionTitle } from '@goodresearch/ui/components/count'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@goodresearch/ui/components/dialog'
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  DownloadIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from '@goodresearch/ui/components/icons'
import { Input } from '@goodresearch/ui/components/input'
import { Label } from '@goodresearch/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@goodresearch/ui/components/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@goodresearch/ui/components/table'
import { Textarea } from '@goodresearch/ui/components/textarea'
import { useLingui } from '@lingui/react/macro'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { type FormEvent, useId, useState } from 'react'
import { toast } from 'sonner'
import { AddPropertyButton, PersonValues } from '../people/person-values.tsx'
import { PropertyHeader } from '../people/property-header.tsx'
import { useClassification, valuesOf } from '../people/use-classification.ts'
import { ValueField } from '../people/value-field.tsx'
import { errorMessage } from '../workspace/errors.ts'
import { downloadText, slug } from './download.ts'
import { DriveButton, DriveStatus } from './drive-publishing.tsx'
import { PLANNED_STATUSES, type PlannedStatus } from './labels.ts'
import { nextOrder, type ScheduleOrder, sortedSchedule } from './schedule-order.ts'

type Form = {
  interviewee: string
  role: string
  interviewers: string
  /** `datetime-local` value, in the browser's time zone. */
  when: string
  status: PlannedStatus
  notes: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const toLocalInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const EMPTY: Form = {
  interviewee: '',
  role: '',
  interviewers: '',
  when: '',
  status: 'to-contact',
  notes: '',
}

/**
 * One CSV cell. A text starting like a formula (=, +, -, @, tab, return) is prefixed with an
 * apostrophe, so a spreadsheet shows it instead of running it (PR #6 review).
 */
const csvCell = (raw: string) => {
  const value = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return /[",\n\r;]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function PlannedInterviewDialog({
  studyId,
  row,
  open,
  onOpenChange,
}: {
  studyId: string
  row: PlannedInterview | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t, i18n } = useLingui()
  const queryClient = useQueryClient()
  const add = useAddPlannedInterview()
  const update = useUpdatePlannedInterview()
  const [form, setForm] = useState<Form>(() =>
    row
      ? {
          interviewee: row.interviewee,
          role: row.role,
          interviewers: row.interviewers,
          when: toLocalInput(row.scheduledAt),
          status: row.status,
          notes: row.notes,
        }
      : EMPTY,
  )
  const [touched, setTouched] = useState(false)
  // Spec 042: the person's property values, saved one by one (once the person is in the schedule).
  const classification = useClassification(studyId, row !== null).data
  const ids = {
    interviewee: useId(),
    role: useId(),
    interviewers: useId(),
    when: useId(),
    status: useId(),
    notes: useId(),
    missing: useId(),
  }
  const missing = touched && !form.interviewee.trim()
  const failure = add.error ?? update.error

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setTouched(true)
    if (!form.interviewee.trim()) return
    const data = {
      interviewee: form.interviewee,
      role: form.role,
      interviewers: form.interviewers,
      scheduledAt: form.when ? new Date(form.when).toISOString() : null,
      status: form.status,
      notes: form.notes,
    }
    if (row)
      await update.mutateAsync({
        plannedInterviewId: row.id,
        data: { ...data, version: row.version },
      })
    else await add.mutateAsync({ studyId, data })
    await queryClient.invalidateQueries({ queryKey: getListPlannedInterviewsQueryKey(studyId) })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t`Close`}>
        <form
          className="grid gap-4"
          noValidate
          onSubmit={(e) => void submit(e).catch(() => undefined)}
        >
          <DialogHeader>
            <DialogTitle>{row ? t`Edit the interview` : t`Plan an interview`}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor={ids.interviewee}>{t`Person to interview`}</Label>
            <Input
              id={ids.interviewee}
              value={form.interviewee}
              maxLength={120}
              onChange={(e) => setForm({ ...form, interviewee: e.target.value })}
              aria-invalid={missing || undefined}
              aria-describedby={missing ? ids.missing : undefined}
            />
            {missing ? (
              <p id={ids.missing} className="text-destructive text-sm">
                {t`Enter who you will interview.`}
              </p>
            ) : null}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor={ids.role}>{t`Role`}</Label>
              <Input
                id={ids.role}
                value={form.role}
                maxLength={120}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={ids.interviewers}>{t`Interviewer(s)`}</Label>
              <Input
                id={ids.interviewers}
                value={form.interviewers}
                maxLength={200}
                onChange={(e) => setForm({ ...form, interviewers: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={ids.when}>{t`Date and time`}</Label>
              <Input
                id={ids.when}
                type="datetime-local"
                value={form.when}
                onChange={(e) => setForm({ ...form, when: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label id={ids.status}>{t`Status`}</Label>
              <Select
                value={form.status}
                onValueChange={(value) =>
                  value && setForm({ ...form, status: value as PlannedStatus })
                }
              >
                <SelectTrigger aria-labelledby={ids.status}>
                  <SelectValue>
                    {(value: PlannedStatus) => i18n._(PLANNED_STATUSES[value])}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PLANNED_STATUSES) as PlannedStatus[]).map((status) => (
                    <SelectItem key={status} value={status}>
                      {i18n._(PLANNED_STATUSES[status])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={ids.notes}>{t`Notes`}</Label>
            <Textarea
              id={ids.notes}
              value={form.notes}
              maxLength={2000}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          {row && classification && classification.properties.length > 0 ? (
            <fieldset className="grid gap-2">
              <legend className="mb-1 font-medium text-sm">{t`Properties`}</legend>
              <p className="text-muted-foreground text-xs">{t`Each value is saved as soon as you leave its field.`}</p>
              <PersonValues
                studyId={studyId}
                classification={classification}
                person={row.interviewee}
              />
            </fieldset>
          ) : null}
          {failure ? (
            <p role="alert" className="text-destructive text-sm">
              {errorMessage(i18n, failure)}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={add.isPending || update.isPending}>
              {row ? t`Save` : t`Add to the schedule`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/**
 * The interview schedule of the study (US5): who to interview, when, by whom, and where it
 * stands. Shared with whoever can act on the study; never sent to the assistant.
 */
export function InterviewSchedule({ studyId, studyName }: { studyId: string; studyName: string }) {
  const { t, i18n } = useLingui()
  const queryClient = useQueryClient()
  const list = useListPlannedInterviews(studyId)
  // Spec 008: which planned interviews have their transcript in the folder.
  const fieldwork = useGetFieldwork(studyId)
  const found = new Set(
    (fieldwork.data?.sessions ?? []).flatMap((s) => (s.link ? [s.link.plannedInterviewId] : [])),
  )
  const remove = useDeletePlannedInterview()
  // Spec 042: the study's person properties, a column each.
  const classification = useClassification(studyId).data
  const properties = classification?.properties ?? []
  const [editing, setEditing] = useState<{ row: PlannedInterview | null; n: number } | null>(null)
  const rows = list.data ?? []
  // Spec 045: date order as read, or by person to interview; for the visit only.
  const [order, setOrder] = useState<ScheduleOrder>('date')
  // The order applied is announced once the person changes it, outside the header's name.
  const [sorted, setSorted] = useState(false)
  const shown = sortedSchedule(rows, order, i18n.locale)
  const orderName = {
    date: t`by date`,
    'name-asc': t`A to Z`,
    'name-desc': t`Z to A`,
  }[order]
  const date = new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium', timeStyle: 'short' })
  const counts = (Object.keys(PLANNED_STATUSES) as PlannedStatus[])
    .map((status) => [status, rows.filter((r) => r.status === status).length] as const)
    .filter(([, n]) => n > 0)

  const exportCsv = () => {
    const header = [
      t`Person to interview`,
      t`Role`,
      t`Interviewer(s)`,
      t`Date and time`,
      t`Status`,
      t`Notes`,
      ...properties.map((p) => p.name),
    ]
    const lines = shown.map((r) => [
      r.interviewee,
      r.role,
      r.interviewers,
      r.scheduledAt ? date.format(new Date(r.scheduledAt)) : '',
      i18n._(PLANNED_STATUSES[r.status]),
      r.notes,
      ...properties.map((p) => valuesOf(classification, r.interviewee)[p.id] ?? ''),
    ])
    downloadText(
      `${slug(studyName)}-${t`schedule`}.csv`,
      `﻿${[header, ...lines].map((l) => l.map(csvCell).join(',')).join('\n')}\n`,
      'text/csv',
    )
  }

  return (
    <section aria-labelledby="schedule-heading" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle id="schedule-heading" count={rows.length}>
          {t`Interview schedule`}
        </SectionTitle>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={rows.length === 0} onClick={exportCsv}>
            <DownloadIcon aria-hidden />
            {t`Download (CSV)`}
          </Button>
          {classification ? (
            <AddPropertyButton studyId={studyId} classification={classification} />
          ) : null}
          <Button size="sm" onClick={() => setEditing({ row: null, n: Date.now() })}>
            <PlusIcon aria-hidden />
            {t`Plan an interview`}
          </Button>
          <DriveButton studyId={studyId} kind="schedule" />
        </div>
      </div>
      <p className="text-muted-foreground text-sm">{t`Who to interview, when and by whom. Shared with the people who can open this study; never sent to the assistant.`}</p>
      <DriveStatus studyId={studyId} kind="schedule" />
      {counts.length ? (
        <ul aria-label={t`Interviews per status`} className="flex flex-wrap gap-2">
          {counts.map(([status, n]) => (
            <li key={status}>
              <Badge variant="ghost">
                {i18n._(PLANNED_STATUSES[status])} · {n}
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {sorted ? t`Sorted ${orderName}` : ''}
      </span>
      {rows.length ? (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead
                  aria-sort={
                    order === 'name-asc'
                      ? 'ascending'
                      : order === 'name-desc'
                        ? 'descending'
                        : 'none'
                  }
                >
                  <Button
                    variant="ghost"
                    size="xs"
                    className="-ml-2 font-medium"
                    aria-label={t`Person to interview, sort: ${orderName}`}
                    onClick={() => {
                      setOrder(nextOrder(order))
                      setSorted(true)
                    }}
                  >
                    {t`Person to interview`}
                    {order === 'name-asc' ? (
                      <ArrowUpIcon aria-hidden />
                    ) : order === 'name-desc' ? (
                      <ArrowDownIcon aria-hidden />
                    ) : (
                      <ArrowUpDownIcon aria-hidden className="text-muted-foreground" />
                    )}
                  </Button>
                </TableHead>
                <TableHead>{t`Role`}</TableHead>
                <TableHead>{t`Interviewer(s)`}</TableHead>
                <TableHead>{t`Date and time`}</TableHead>
                <TableHead>{t`Status`}</TableHead>
                <TableHead>{t`Transcript`}</TableHead>
                <TableHead>{t`Notes`}</TableHead>
                {classification
                  ? properties.map((p) => (
                      <TableHead key={p.id} className="whitespace-nowrap">
                        <PropertyHeader
                          studyId={studyId}
                          classification={classification}
                          property={p}
                        />
                      </TableHead>
                    ))
                  : null}
                <TableHead>
                  <span className="sr-only">{t`Actions`}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.interviewee}</TableCell>
                  <TableCell>{r.role}</TableCell>
                  <TableCell>{r.interviewers}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {r.scheduledAt ? date.format(new Date(r.scheduledAt)) : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant="ghost">{i18n._(PLANNED_STATUSES[r.status])}</Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {found.has(r.id) ? (
                      <Link
                        to="."
                        search={(previous) => ({ ...previous, phase: 'fieldwork' })}
                        className="underline"
                      >
                        {t`Transcript found`}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell className="max-w-56 truncate" title={r.notes}>
                    {r.notes}
                  </TableCell>
                  {properties.map((p) => {
                    const value = valuesOf(classification, r.interviewee)[p.id] ?? ''
                    return (
                      <TableCell key={p.id}>
                        {classification?.canChange ? (
                          <ValueField
                            studyId={studyId}
                            propertyId={p.id}
                            person={r.interviewee}
                            value={value}
                            label={t`${p.name} of ${r.interviewee}`}
                            className="h-8 min-w-32"
                          />
                        ) : (
                          value || '—'
                        )}
                      </TableCell>
                    )
                  })}
                  <TableCell className="whitespace-nowrap text-right">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t`Edit ${r.interviewee}`}
                      onClick={() => setEditing({ row: r, n: Date.now() })}
                    >
                      <PencilIcon aria-hidden />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t`Delete ${r.interviewee}`}
                          />
                        }
                      >
                        <Trash2Icon aria-hidden />
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t`Remove this interview from the schedule?`}</AlertDialogTitle>
                          <AlertDialogDescription>{r.interviewee}</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t`Cancel`}</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() =>
                              void remove
                                .mutateAsync({ plannedInterviewId: r.id })
                                .catch((failure: unknown) =>
                                  toast.error(errorMessage(i18n, failure)),
                                )
                                .then(() =>
                                  queryClient.invalidateQueries({
                                    queryKey: getListPlannedInterviewsQueryKey(studyId),
                                  }),
                                )
                            }
                          >
                            {t`Remove`}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : list.isSuccess ? (
        <p className="rounded-md border border-dashed p-4 text-muted-foreground text-sm">{t`No interview planned yet.`}</p>
      ) : null}
      {editing ? (
        <PlannedInterviewDialog
          key={editing.n}
          studyId={studyId}
          row={editing.row}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null)
          }}
        />
      ) : null}
    </section>
  )
}
