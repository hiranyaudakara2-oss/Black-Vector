import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 1.14,
  enemyDamageScale: 1.0,
  aiTacticsProfile: "Depot garrison fireteams, flanking dune scouts, and armored convoy reinforcements.",
  enemies: [
    {
      archetype: "scout",
      pos: [-8, 0, 24],
      patrol: [[-12, 0, 22], [-4, 0, 14]],
    },
    {
      archetype: "rifleman",
      pos: [10, 0, 22],
      patrol: [[6, 0, 20], [18, 0, 18]],
    },
    {
      archetype: "rifleman",
      pos: [-18, 0, 2],
      patrol: [[-18, 0, 6], [-16, 0, -8]],
    },
    {
      archetype: "heavy",
      pos: [0, 0, -12],
    },
    {
      archetype: "rifleman",
      pos: [20, 0, 2],
      patrol: [[18, 0, 6], [22, 0, -10]],
    },
    {
      archetype: "sniper",
      pos: [16, 0, -32],
    },
    {
      archetype: "sniper",
      pos: [-18, 0, -32],
    },
    {
      archetype: "heavy",
      pos: [42, 0, 4],
      wave: 1,
    },
    {
      archetype: "scout",
      pos: [-46, 0, -14],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [22, 0, -44],
      wave: 1,
    },
  ],
};
