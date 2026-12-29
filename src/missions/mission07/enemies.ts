import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 1.28,
  enemyDamageScale: 1.1,
  aiTacticsProfile: "Multi-storey urban defenders, rooftop overwatch, and alley search teams.",
  enemies: [
    {
      archetype: "scout",
      pos: [-8, 0, 20],
      patrol: [[-12, 0, 20], [8, 0, 18]],
    },
    {
      archetype: "rifleman",
      pos: [-22, 0, 12],
    },
    {
      archetype: "rifleman",
      pos: [14, 0, 8],
      patrol: [[10, 0, 12], [20, 0, -2]],
    },
    {
      archetype: "sniper",
      pos: [10, 0, -26],
    },
    {
      archetype: "heavy",
      pos: [20, 0, -12],
    },
    {
      archetype: "rifleman",
      pos: [-12, 0, -18],
    },
    {
      archetype: "scout",
      pos: [0, 0, -28],
    },
    {
      archetype: "heavy",
      pos: [-8, 0, -32],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [12, 0, -30],
      wave: 1,
    },
    {
      archetype: "scout",
      pos: [0, 0, -18],
      wave: 1,
    },
  ],
};
