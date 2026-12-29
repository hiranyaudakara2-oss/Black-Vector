import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 1.22,
  enemyDamageScale: 1.05,
  aiTacticsProfile: "Visibility-scaled blizzard patrols, frozen lake perimeter sweeps, and barracks defense.",
  enemies: [
    {
      archetype: "rifleman",
      pos: [-14, 0, 16],
      patrol: [[-18, 0, 14], [-8, 0, 10]],
    },
    {
      archetype: "scout",
      pos: [14, 0, 12],
      patrol: [[10, 0, 14], [18, 0, -2]],
    },
    {
      archetype: "sniper",
      pos: [-14, 0, -26],
    },
    {
      archetype: "rifleman",
      pos: [6, 0, -13],
    },
    {
      archetype: "heavy",
      pos: [14, 0, -22],
    },
    {
      archetype: "scout",
      pos: [-20, 0, -18],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [26, 0, -14],
      wave: 1,
    },
    {
      archetype: "heavy",
      pos: [-4, 0, -34],
      wave: 1,
    },
    {
      archetype: "scout",
      pos: [18, 0, 4],
      wave: 1,
    },
  ],
};
