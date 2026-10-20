import type { FearType, GoalType, MotiveReason } from '../types/enums';
import { contentFile } from './store';

/** Shape of content/society/motives.json. */
export interface MotivesContent {
  /** Reasons that fit each fear; anything else falls back to a general pool. */
  fear_reasons: Partial<Record<FearType, Partial<Record<MotiveReason, number>>>>;
  /** Reasons that fit each goal; anything else falls back to a general pool. */
  goal_reasons: Partial<Record<GoalType, Partial<Record<MotiveReason, number>>>>;
}

const data = contentFile<MotivesContent>('society/motives');

export const FEAR_REASONS = data.fear_reasons;
export const GOAL_REASONS = data.goal_reasons;

