import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m1_intel",
      "type": "intel",
      "label": "Recover Intelligence Beacon",
      "detail": "Search the central outpost command building and press E to retrieve the device.",
      "pos": [
        0,
        0,
        -4
      ],
      "radius": 3.6,
      "requiredBeforeExtract": true
    },
    {
      "id": "m1_extract",
      "type": "extract",
      "label": "Reach Extraction Helipad",
      "detail": "Move to the marked extraction zone on the north ridge.",
      "pos": [
        18,
        0,
        -44
      ],
      "radius": 5.5
    }
  ]
};
