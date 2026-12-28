import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m4_dep1",
      "type": "destroy",
      "label": "Destroy West Fuel Cache",
      "detail": "Use gunfire or grenades to destroy the fuel stockpile.",
      "pos": [
        -22,
        0,
        -4
      ],
      "radius": 4,
      "hp": 160,
      "requiredBeforeExtract": true
    },
    {
      "id": "m4_dep2",
      "type": "destroy",
      "label": "Destroy Central Munitions Dump",
      "detail": "Eliminate the primary ammunition depot.",
      "pos": [
        0,
        0,
        -18
      ],
      "radius": 4,
      "hp": 180,
      "requiredBeforeExtract": true
    },
    {
      "id": "m4_dep3",
      "type": "destroy",
      "label": "Destroy East Vehicle Depot",
      "detail": "Demolish the eastern supply cache.",
      "pos": [
        24,
        0,
        -6
      ],
      "radius": 4,
      "hp": 160,
      "requiredBeforeExtract": true
    },
    {
      "id": "m4_extract",
      "type": "extract",
      "label": "Reach Safe Zone",
      "detail": "Proceed north past the perimeter walls to the extraction helipad.",
      "pos": [
        0,
        0,
        -48
      ],
      "radius": 5.8
    }
  ]
};
