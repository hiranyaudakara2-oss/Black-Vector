import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 1.18,
  enemyDamageScale: 1.02,
  aiTacticsProfile: "Fortified bunker-gate heavies, turbine courtyard patrols, and flanking reaction teams.",
  enemies: [
    {
      archetype: "scout",
      pos: [8, 0, 24],
      patrol: [[4, 0, 24], [16, 0, 16]],
    },
    {
      archetype: "rifleman",
      pos: [-10, 0, 12],
      patrol: [[-14, 0, 14], [-6, 0, 4]],
    },
    {
      archetype: "rifleman",
      pos: [12, 0, 6],
      patrol: [[8, 0, 10], [16, 0, 0]],
    },
    {
      archetype: "heavy",
      pos: [0, 0, -12],
    },
    {
      archetype: "sniper",
      pos: [-20, 0, -24],
    },
    {
      archetype: "sniper",
      pos: [20, 0, -26],
    },
    {
      archetype: "heavy",
      pos: [-16, 0, 0],
    },
    {
      archetype: "scout",
      pos: [-42, 0, 10],
      wave: 1,
    },
    {
      archetype: "heavy",
      pos: [42, 0, 6],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [0, 0, -36],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [14, 0, -34],
      wave: 1,
    },
  ],
};
