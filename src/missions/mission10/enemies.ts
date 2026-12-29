import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 1.45,
  enemyDamageScale: 1.2,
  aiTacticsProfile: "Elite fortress squad coordination, elevated bastion fire, and citadel boss defense.",
  enemies: [
    {
      archetype: "rifleman",
      pos: [-16, 0, 22],
      patrol: [[-20, 0, 20], [-8, 0, 14]],
    },
    {
      archetype: "rifleman",
      pos: [16, 0, 22],
      patrol: [[20, 0, 20], [8, 0, 14]],
    },
    {
      archetype: "sniper",
      pos: [-24, 0, -16],
    },
    {
      archetype: "sniper",
      pos: [24, 0, -16],
    },
    {
      archetype: "heavy",
      pos: [-18, 0, -2],
    },
    {
      archetype: "heavy",
      pos: [18, 0, -2],
    },
    {
      archetype: "scout",
      pos: [-10, 0, -16],
    },
    {
      archetype: "scout",
      pos: [10, 0, -16],
    },
    {
      archetype: "boss",
      pos: [0, 0, -26],
    },
  ],
};
