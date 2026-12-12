// The dataset bundled at build time. Read-only: the engine never mutates it.
import raw from '../../public/space_station.json';
import type { StationData } from './types';

export const STATION: StationData = raw as StationData;
