import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 1.32,
  enemyDamageScale: 1.12,
  aiTacticsProfile: "Pier security patrols, container-yard flanks, and cargo deck defense.",
  enemies: [
    {
      archetype: "rifleman",
      pos: [-6, 0, 18],
      patrol: [[-10, 0, 16], [6, 0, 16]],
    },
    {
      archetype: "scout",
      pos: [18, 0, 20],
    },
    {
      archetype: "heavy",
      pos: [20, 0, 4],
    },
    {
      archetype: "sniper",
      pos: [4, 0, -24],
    },
    {
      archetype: "rifleman",
      pos: [-16, 0, -8],
    },
    {
      archetype: "scout",
      pos: [-18, 0, -25],
    },
    {
      archetype: "heavy",
      pos: [16, 0, -24],
    },
    {
      archetype: "rifleman",
      pos: [-8, 0, -32],
      wave: 1,
    },
    {
      archetype: "scout",
      pos: [2, 0, -16],
      wave: 1,
    },
    {
      archetype: "heavy",
      pos: [26, 0, -14],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [12, 0, -10],
      wave: 1,
    },
  ],
};
