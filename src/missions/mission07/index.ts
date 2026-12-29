import { MissionMapModule, composeMissionDef } from "../types";
import { ASSET_MANIFEST } from "./assets";
import { ENEMIES_DATA } from "./enemies";
import { ENVIRONMENT_SPEC } from "./environment";
import { MAP_DATA } from "./map";
import { OBJECTIVES_DATA } from "./objectives";

export const MISSION_07_MODULE: MissionMapModule = {
  id: 7,
  code: "OP-07",
  map: MAP_DATA,
  objectives: OBJECTIVES_DATA,
  enemies: ENEMIES_DATA,
  environment: ENVIRONMENT_SPEC,
  assets: ASSET_MANIFEST,
  toMissionDef: () => composeMissionDef(MAP_DATA, OBJECTIVES_DATA, ENEMIES_DATA),
};
