import { MissionAssetManifest } from "../types";

export const ASSET_MANIFEST: MissionAssetManifest = {
  id: 1,
  biome: "jungle",
  artworkPath: "/src/assets/images/mission_01_jungle_1798457540851.jpg",
  requiresWater: true,
  requiresSnow: false,
  requiresIndoorLighting: false,
  textureKeys: ["jungleGround", "foliage", "bark", "concrete", "woodCrate"],
  recommendedDrawDistance: 150,
  ambientProfile: "jungle",
};
