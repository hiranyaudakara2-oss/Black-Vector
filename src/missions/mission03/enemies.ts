import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 1.08,
  enemyDamageScale: 0.95,
  aiTacticsProfile: "Ridge overwatch snipers, valley road patrols, and signal-uplink assault waves.",
  enemies: [
    {
      archetype: "scout",
      pos: [-8, 0, 22],
      patrol: [[-14, 0, 24], [-4, 0, 14]],
    },
    {
      archetype: "rifleman",
      pos: [10, 0, 16],
      patrol: [[6, 0, 14], [18, 0, 18]],
    },
    {
      archetype: "rifleman",
      pos: [-4, 0, 0],
      patrol: [[-8, 0, 2], [4, 0, -2]],
    },
    {
      archetype: "sniper",
      pos: [-20, 0, -28],
    },
    {
      archetype: "sniper",
      pos: [18, 0, -26],
    },
    {
      archetype: "heavy",
      pos: [12, 0, -14],
    },
    {
      archetype: "scout",
      pos: [42, 0, 6],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [-16, 0, -44],
      wave: 1,
    },
    {
      archetype: "heavy",
      pos: [0, 0, -38],
      wave: 1,
    },
    {
      archetype: "scout",
      pos: [36, 0, -34],
      wave: 1,
    },
  ],
};
