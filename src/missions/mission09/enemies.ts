import { MissionEnemiesData } from "../types";

export const ENEMIES_DATA: MissionEnemiesData = {
  enemyHpScale: 1.38,
  enemyDamageScale: 1.16,
  aiTacticsProfile: "Coordinated multi-stage HQ security teams and layered checkpoint defense.",
  enemies: [
    {
      archetype: "rifleman",
      pos: [-14, 0, 22],
      patrol: [[-18, 0, 22], [-4, 0, 18]],
    },
    {
      archetype: "rifleman",
      pos: [14, 0, 22],
      patrol: [[18, 0, 22], [4, 0, 18]],
    },
    {
      archetype: "sniper",
      pos: [-22, 0, -6],
    },
    {
      archetype: "sniper",
      pos: [22, 0, -6],
    },
    {
      archetype: "heavy",
      pos: [-8, 0, -10],
    },
    {
      archetype: "heavy",
      pos: [8, 0, -10],
    },
    {
      archetype: "scout",
      pos: [-18, 0, -24],
    },
    {
      archetype: "rifleman",
      pos: [16, 0, -24],
    },
    {
      archetype: "heavy",
      pos: [0, 0, 24],
      wave: 1,
    },
    {
      archetype: "scout",
      pos: [-22, 0, 8],
      wave: 1,
    },
    {
      archetype: "scout",
      pos: [22, 0, 8],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [-12, 0, -34],
      wave: 1,
    },
    {
      archetype: "rifleman",
      pos: [16, 0, -34],
      wave: 1,
    },
  ],
};
