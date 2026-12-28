import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m6_squad",
      "type": "rescue",
      "label": "Locate Missing Squad Beacon",
      "detail": "Reach the downed scout team shelter on the west slope.",
      "pos": [
        -22,
        0,
        -4
      ],
      "radius": 4,
      "requiredBeforeExtract": true
    },
    {
      "id": "m6_station",
      "type": "activate",
      "label": "Secure Observation Station",
      "detail": "Lock down the main telemetry hub on the north plateau.",
      "pos": [
        6,
        0,
        -18
      ],
      "radius": 3.8,
      "requiredBeforeExtract": true
    },
    {
      "id": "m6_defend",
      "type": "defend",
      "label": "Repel Enemy Counterattack",
      "detail": "Hold the observation perimeter for 26 seconds.",
      "pos": [
        6,
        0,
        -18
      ],
      "radius": 17,
      "duration": 26,
      "requiredBeforeExtract": true
    },
    {
      "id": "m6_extract",
      "type": "extract",
      "label": "Complete Arctic Extraction",
      "detail": "Board the rescue chopper on the eastern snowfield.",
      "pos": [
        36,
        0,
        30
      ],
      "radius": 5.5
    }
  ]
};
