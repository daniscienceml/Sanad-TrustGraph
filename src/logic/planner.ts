import { addDays, differenceInCalendarDays, format, parseISO, isValid } from 'date-fns';
import type { ArrivalTask, Language, PlanSettings } from '../types/domain';

export interface ScheduledTask {
  task: ArrivalTask;
  dueDate: Date;
  dueDateIso: string;
  dueDateLabel: string;
  daysFromToday: number;
  isCompleted: boolean;
  isOverdue: boolean;
  isUpcoming: boolean;
}

export function buildArrivalSchedule(
  tasks: ArrivalTask[],
  settings: PlanSettings,
  today: Date = new Date(),
): ScheduledTask[] {
  const parsed = parseISO(settings.arrivalDate);
  const arrival = isValid(parsed) ? parsed : addDays(today, 30);
  const needsSet = new Set(settings.needs);
  const completedSet = new Set(settings.completedTaskIds);

  return tasks
    .filter((task) =>
      task.appliesTo.includes('all') || task.appliesTo.some((n) => n !== 'all' && needsSet.has(n)),
    )
    .map((task) => {
      const dueDate = addDays(arrival, task.daysFromArrival);
      const daysFromToday = differenceInCalendarDays(dueDate, today);
      const isCompleted = completedSet.has(task.id);
      return {
        task,
        dueDate,
        dueDateIso: format(dueDate, 'yyyy-MM-dd'),
        dueDateLabel: format(dueDate, 'MMM d, yyyy'),
        daysFromToday,
        isCompleted,
        isOverdue: !isCompleted && daysFromToday < 0,
        isUpcoming: !isCompleted && daysFromToday >= 0 && daysFromToday <= 14,
      };
    })
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
}

export interface DocumentChecklistItem {
  key: string;
  label: string;
  taskIds: string[];
  phases: string[];
}

export function buildDocumentsChecklist(
  scheduled: ScheduledTask[],
  language: Language,
): DocumentChecklistItem[] {
  const map = new Map<string, DocumentChecklistItem>();
  for (const item of scheduled) {
    for (const doc of item.task.requiredDocuments) {
      const label = doc[language] || doc.en;
      const key = doc.en.toLowerCase().trim();
      const existing = map.get(key);
      if (existing) {
        if (!existing.taskIds.includes(item.task.id)) existing.taskIds.push(item.task.id);
        if (!existing.phases.includes(item.task.phase)) existing.phases.push(item.task.phase);
      } else {
        map.set(key, {
          key,
          label,
          taskIds: [item.task.id],
          phases: [item.task.phase],
        });
      }
    }
  }
  return Array.from(map.values());
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function generateIcsCalendar(
  scheduled: ScheduledTask[],
  language: Language,
  calendarTitle = 'Sanad First 90 Days Plan',
): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sanad TrustGraph//Arrival Planner//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcsText(calendarTitle)}`,
  ];

  const stamp = format(new Date(), "yyyyMMdd'T'HHmmss'Z'");
  for (const item of scheduled) {
    const dtStart = format(item.dueDate, 'yyyyMMdd');
    const dtEnd = format(addDays(item.dueDate, 1), 'yyyyMMdd');
    const summary = escapeIcsText(item.task.title[language] || item.task.title.en);
    const description = escapeIcsText(
      `${item.task.description[language] || item.task.description.en} (Confirm with official source before acting.)`,
    );
    lines.push(
      'BEGIN:VEVENT',
      `UID:${item.task.id}@sanad-trustgraph.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
