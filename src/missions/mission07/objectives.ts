import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m7_pow1",
      "type": "rescue",
      "label": "Rescue Operative One",
      "detail": "Clear the west alley barricade and extract the trapped scout.",
      "pos": [
        -20,
        0,
        4
      ],
      "radius": 3.8,
      "requiredBeforeExtract": true
    },
    {
      "id": "m7_pow2",
      "type": "rescue",
      "label": "Rescue Operative Two",
      "detail": "Reach the north-east courtyard holding the medic.",
      "pos": [
        22,
        0,
        -18
      ],
      "radius": 3.8,
      "requiredBeforeExtract": true
    },
    {
      "id": "m7_extract",
      "type": "extract",
      "label": "Survive & Reach Evacuation",
      "detail": "Push through the final assault to the northern plaza beacon.",
      "pos": [
        0,
        0,
        -40
      ],
      "radius": 5.5
    }
  ]
};
