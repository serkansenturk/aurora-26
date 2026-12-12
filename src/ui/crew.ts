// Display names for the crew, shared with the dialogue cast in story/dialogueScript.ts.
// The data set (public/space_station.json) is never changed (rule 3); its names, roles and
// family messages are not shown. Crew order in the data set maps to ASTRO_LABELS order.
import type { StationData } from '../engine/types';
import { ASTRO_LABELS } from './story/dialogueScript';

export const crewNo = (data: StationData, crewId: string): number => data.crew.findIndex((c) => c.id === crewId) + 1;
export const crewName = (data: StationData, crewId: string): string =>
  ASTRO_LABELS[(crewNo(data, crewId) - 1) % ASTRO_LABELS.length] ?? `Astronot ${crewNo(data, crewId)}`;
