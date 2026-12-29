import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 0.9,
  enemyDamageScale: 0.85,
  aiTacticsProfile: "Light jungle patrols, watchtower lookouts, and outer compound perimeter sweeps.",
  enemies: [
    {
      archetype: "scout",
      pos: [-10, 0, 22],
      patrol: [[-14, 0, 24], [-4, 0, 14]],
    },
    {
      archetype: "rifleman",
      pos: [12, 0, 16],
      patrol: [[8, 0, 14], [18, 0, 22]],
    },
    {
      archetype: "rifleman",
      pos: [-12, 0, -4],
      patrol: [[-14, 0, -8], [-8, 0, 2]],
    },
    {
      archetype: "scout",
      pos: [8, 0, 2],
      patrol: [[4, 0, 2], [10, 0, 10]],
    },
    {
      archetype: "sniper",
      pos: [-16, 0, -24],
    },
    {
      archetype: "rifleman",
      pos: [18, 0, -14],
      patrol: [[14, 0, -18], [22, 0, -6]],
    },
    {
      archetype: "heavy",
      pos: [2, 0, -28],
    },
  ],
};
