import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m8_sec1",
      "type": "disable",
      "label": "Disable Harbor Missile Lock",
      "detail": "Cut power to the coastal defense control console.",
      "pos": [
        22,
        0,
        12
      ],
      "radius": 3.6,
      "requiredBeforeExtract": true
    },
    {
      "id": "m8_cargo",
      "type": "intel",
      "label": "Search Cargo Manifest",
      "detail": "Retrieve encrypted shipping telemetry from the crane yard.",
      "pos": [
        -16,
        0,
        -16
      ],
      "radius": 3.6,
      "requiredBeforeExtract": true
    },
    {
      "id": "m8_defend",
      "type": "defend",
      "label": "Hold Dock Extraction Point",
      "detail": "Defend the central north pier helipad for 25 seconds until exfil arrives.",
      "pos": [
        0,
        0,
        -26
      ],
      "radius": 16,
      "duration": 25,
      "requiredBeforeExtract": true
    },
    {
      "id": "m8_extract",
      "type": "extract",
      "label": "Escape the Port",
      "detail": "Board the extraction helicopter on the north pier apron.",
      "pos": [
        0,
        0,
        -26
      ],
      "radius": 5.5
    }
  ]
};
