import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m10_pylon1",
      "type": "destroy",
      "label": "Destroy West Shield Pylon",
      "detail": "Demolish the fortress power relay on the west bastion.",
      "pos": [
        -24,
        0,
        -4
      ],
      "radius": 4,
      "hp": 200,
      "requiredBeforeExtract": true
    },
    {
      "id": "m10_pylon2",
      "type": "destroy",
      "label": "Destroy East Shield Pylon",
      "detail": "Demolish the fortress power relay on the east bastion.",
      "pos": [
        24,
        0,
        -4
      ],
      "radius": 4,
      "hp": 200,
      "requiredBeforeExtract": true
    },
    {
      "id": "m10_boss",
      "type": "boss",
      "label": "Defeat Commander Vex",
      "detail": "Eliminate the armored fortress commander guarding the citadel core.",
      "pos": [
        0,
        0,
        -24
      ],
      "radius": 4,
      "requiredBeforeExtract": true
    },
    {
      "id": "m10_core",
      "type": "intel",
      "label": "Secure Final Directive Core",
      "detail": "Shut down and extract the fortress master key.",
      "pos": [
        0,
        0,
        -34
      ],
      "radius": 4,
      "requiredBeforeExtract": true
    },
    {
      "id": "m10_extract",
      "type": "extract",
      "label": "Reach Final Extraction",
      "detail": "Board the exfil helipad beneath the breached Citadel Spire.",
      "pos": [
        0,
        0,
        -42
      ],
      "radius": 6
    }
  ]
};
