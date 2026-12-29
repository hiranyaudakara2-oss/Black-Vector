import { MissionMapModule, composeMissionDef } from "../types";
import { ASSET_MANIFEST } from "./assets";
import { ENEMIES_DATA } from "./enemies";
import { ENVIRONMENT_SPEC } from "./environment";
import { MAP_DATA } from "./map";
import { OBJECTIVES_DATA } from "./objectives";

export const MISSION_10_MODULE: MissionMapModule = {
  id: 10,
  code: "OP-10",
  map: MAP_DATA,
  objectives: OBJECTIVES_DATA,
  enemies: ENEMIES_DATA,
  environment: ENVIRONMENT_SPEC,
  assets: ASSET_MANIFEST,
  toMissionDef: () => composeMissionDef(MAP_DATA, OBJECTIVES_DATA, ENEMIES_DATA),
};
