import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m9_cmd",
      "type": "activate",
      "label": "Breach Command Room",
      "detail": "Override the central headquarters security terminal.",
      "pos": [
        0,
        0,
        -16
      ],
      "radius": 3.8,
      "requiredBeforeExtract": true
    },
    {
      "id": "m9_intel",
      "type": "intel",
      "label": "Collect Fortress Coordinates",
      "detail": "Download final fortress schematics from the north command deck.",
      "pos": [
        -18,
        0,
        -28
      ],
      "radius": 3.8,
      "requiredBeforeExtract": true
    },
    {
      "id": "m9_defend",
      "type": "defend",
      "label": "Survive Final Defense",
      "detail": "Hold the HQ courtyard for 30 seconds during data exfiltration.",
      "pos": [
        0,
        0,
        -10
      ],
      "radius": 18,
      "duration": 30,
      "requiredBeforeExtract": true
    },
    {
      "id": "m9_extract",
      "type": "extract",
      "label": "Extract from HQ",
      "detail": "Reach the extraction helipad on the open east wing apron.",
      "pos": [
        32,
        0,
        -30
      ],
      "radius": 5.5
    }
  ]
};
