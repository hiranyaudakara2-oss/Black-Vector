import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m5_gen1",
      "type": "activate",
      "label": "Restore Generator A",
      "detail": "Engage backup turbine power at the west substation.",
      "pos": [
        -22,
        0,
        4
      ],
      "radius": 3.6,
      "requiredBeforeExtract": true
    },
    {
      "id": "m5_gen2",
      "type": "activate",
      "label": "Restore Generator B",
      "detail": "Engage backup turbine power at the east substation.",
      "pos": [
        22,
        0,
        4
      ],
      "radius": 3.6,
      "requiredBeforeExtract": true
    },
    {
      "id": "m5_files",
      "type": "intel",
      "label": "Recover Research Files",
      "detail": "Extract the encrypted core drive at the north bunker gate.",
      "pos": [
        0,
        0,
        -26
      ],
      "radius": 3.6,
      "requiredBeforeExtract": true
    },
    {
      "id": "m5_extract",
      "type": "extract",
      "label": "Reach Surface Extraction Pad",
      "detail": "Move to the marked outdoor helipad on the south-east apron.",
      "pos": [
        24,
        0,
        38
      ],
      "radius": 5.5
    }
  ]
};
