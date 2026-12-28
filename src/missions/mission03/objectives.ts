import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m3_activate",
      "type": "activate",
      "label": "Activate Signal Equipment",
      "detail": "Bring the ridge communications terminal back online.",
      "pos": [
        0,
        0,
        -6
      ],
      "radius": 3.8,
      "requiredBeforeExtract": true
    },
    {
      "id": "m3_defend",
      "type": "defend",
      "label": "Defend Signal Transmission",
      "detail": "Hold the relay courtyard for 28 seconds while data transmits.",
      "pos": [
        0,
        0,
        -6
      ],
      "radius": 15,
      "duration": 28,
      "requiredBeforeExtract": true
    },
    {
      "id": "m3_extract",
      "type": "extract",
      "label": "Reach Extraction Helipad",
      "detail": "Move down to the clear ridge extraction helipad on the east flank.",
      "pos": [
        38,
        0,
        26
      ],
      "radius": 5.5
    }
  ]
};
