import assert from 'node:assert/strict';
import { SEED_DATASET } from '../../data/seedData';
import { rankAlumniMatches } from '../alumniMatch';
import { checkClaimLocally } from '../claimChecker';
import {
  buildArrivalSchedule,
  buildDocumentsChecklist,
  generateIcsCalendar,
} from '../planner';
import { getCoverageStats, retrieveRelevantFacts } from '../retrieval';

// 1. Retrieval scoring tests
{
  const hitsEn = retrieveRelevantFacts(
    'Where is HUST located?',
    SEED_DATASET.facts,
    SEED_DATASET.entities,
    'en',
  );
  assert.ok(hitsEn.length > 0, 'English query should retrieve HUST facts');
  assert.equal(hitsEn[0].fact.subjectId, 'uni_hust', 'Top hit should reference HUST');

  const hitsUr = retrieveRelevantFacts(
    'ووہان میں HUST ویزا',
    SEED_DATASET.facts,
    SEED_DATASET.entities,
    'ur',
  );
  assert.ok(hitsUr.length > 0, 'Urdu query with synonyms should retrieve relevant facts');

  const hitsZh = retrieveRelevantFacts(
    '居留许可 华中科技大学',
    SEED_DATASET.facts,
    SEED_DATASET.entities,
    'zh',
  );
  assert.ok(hitsZh.length > 0, 'Chinese query should retrieve relevant facts');

  const stats = getCoverageStats(SEED_DATASET.facts, SEED_DATASET.sources);
  assert.equal(stats.sampleCount, SEED_DATASET.facts.length, 'All seeded facts must be marked as sample');
  assert.equal(stats.verifiedCount, 0, 'No seeded fact should claim verified status');
}

// 2. Claim checker red flag detection tests
{
  const scamResult = checkClaimLocally(
    'Guaranteed visa in 7 days, pay a processing fee now to a personal account!',
    SEED_DATASET.facts,
    SEED_DATASET.entities,
    SEED_DATASET.scamRedFlags,
    'en',
  );
  assert.equal(scamResult.verdict, 'contradicted', 'Obvious scam claim must be contradicted');
  assert.ok(scamResult.riskScore >= 60, 'Scam risk score should be high');
  assert.ok(scamResult.redFlagReasons.length >= 2, 'Multiple red flags should trigger');
}

// 3. Alumni matching rules tests
{
  const matches = rankAlumniMatches(
    {
      originCountry: 'Pakistan',
      targetCountry: 'China',
      level: 'masters',
      field: 'Computer Science',
      gpaBand: '3_5_to_3_7',
      budgetBand: 'scholarship_only',
      languageLevel: 'none',
      scholarshipNeed: true,
    },
    SEED_DATASET.alumniJourneys,
    'en',
  );
  assert.equal(matches[0].alumni.id, 'alm_1', 'Exact matching CS master’s alumnus should rank first');
  assert.equal(matches[0].matchPct, 100, 'Full overlap should score 100%');
  assert.ok(matches[0].sharedChips.length >= 4, 'Shared chips should explain why this matched');
}

// 4. Arrival planner date calculation & .ics export tests
{
  const arrivalDate = '2026-09-01';
  const today = new Date('2026-08-25T00:00:00Z');
  const schedule = buildArrivalSchedule(
    SEED_DATASET.arrivalTasks,
    {
      city: 'Wuhan',
      universityId: 'uni_hust',
      arrivalDate,
      needs: ['banking', 'health'],
      completedTaskIds: ['task_1'],
      checkedDocuments: [],
    },
    today,
  );
  assert.ok(schedule.length >= 25, 'Filtered schedule should include core and selected-need tasks');
  const task1 = schedule.find((s) => s.task.id === 'task_1');
  assert.equal(task1?.isCompleted, true, 'Completed task flag should propagate');

  const docs = buildDocumentsChecklist(schedule, 'en');
  assert.ok(docs.length >= 5, 'Documents checklist should aggregate deduplicated docs');

  const ics = generateIcsCalendar(schedule.slice(0, 3), 'en');
  assert.ok(ics.includes('BEGIN:VCALENDAR'), 'ICS output must start calendar block');
  assert.ok(ics.includes('BEGIN:VEVENT'), 'ICS output must include events');
  assert.ok(ics.includes('END:VCALENDAR'), 'ICS output must terminate calendar block');
}

console.log('All Sanad core logic tests passed.');
