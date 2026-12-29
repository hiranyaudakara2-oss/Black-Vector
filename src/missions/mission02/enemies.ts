import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 1.0,
  enemyDamageScale: 0.9,
  aiTacticsProfile: "Night dockyard patrols, shipping-lane ambushes, and exterior freight apron defense.",
  enemies: [
    {
      archetype: "scout",
      pos: [-8, 0, 22],
      patrol: [[-14, 0, 24], [-4, 0, 14]],
    },
    {
      archetype: "rifleman",
      pos: [10, 0, 24],
      patrol: [[6, 0, 24], [18, 0, 26]],
    },
    {
      archetype: "rifleman",
      pos: [22, 0, 6],
      patrol: [[18, 0, 10], [26, 0, -2]],
    },
    {
      archetype: "scout",
      pos: [-20, 0, -8],
      patrol: [[-18, 0, -14], [-22, 0, -2]],
    },
    {
      archetype: "sniper",
      pos: [18, 0, -28],
    },
    {
      archetype: "heavy",
      pos: [0, 0, -24],
    },
    {
      archetype: "scout",
      pos: [28, 0, -40],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [-28, 0, -32],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [12, 0, 12],
      wave: 1,
    },
  ],
};
