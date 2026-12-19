import type { GraphDataset } from '../types/domain';
import {
  SEED_ALUMNI,
  SEED_ENTITIES,
  SEED_FACTS,
  SEED_SAFETY_CONTACTS,
  SEED_SOURCES,
} from './seedCore';
import {
  SEED_ARRIVAL_TASKS,
  SEED_COST_ITEMS,
  SEED_GLOSSARY,
  SEED_SCAM_RED_FLAGS,
  SEED_THREADS,
} from './seedGuides';

export const SEED_DATASET: GraphDataset = {
  sources: SEED_SOURCES,
  entities: SEED_ENTITIES,
  facts: SEED_FACTS,
  alumniJourneys: SEED_ALUMNI,
  arrivalTasks: SEED_ARRIVAL_TASKS,
  glossaryTerms: SEED_GLOSSARY,
  costItems: SEED_COST_ITEMS,
  scamRedFlags: SEED_SCAM_RED_FLAGS,
  safetyContacts: SEED_SAFETY_CONTACTS,
};

export { SEED_THREADS };
export { CITY_IMAGES, HERO_IMAGE } from './seedCore';
