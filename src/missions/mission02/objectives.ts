import { MissionObjectivesData } from "../types";

export const OBJECTIVES_DATA: MissionObjectivesData = {
  "objectives": [
    {
      "id": "m2_sec1",
      "type": "disable",
      "label": "Disable Security Console A",
      "detail": "Shut down the east logistics yard security relay.",
      "pos": [
        24,
        0,
        4
      ],
      "radius": 3.4,
      "requiredBeforeExtract": true
    },
    {
      "id": "m2_sec2",
      "type": "disable",
      "label": "Disable Security Console B",
      "detail": "Shut down the west warehouse yard security relay.",
      "pos": [
        -24,
        0,
        -10
      ],
      "radius": 3.4,
      "requiredBeforeExtract": true
    },
    {
      "id": "m2_docs",
      "type": "intel",
      "label": "Secure Classified Documents",
      "detail": "Retrieve the locked manifest case from the north freight yard.",
      "pos": [
        0,
        0,
        -28
      ],
      "radius": 3.4,
      "requiredBeforeExtract": true
    },
    {
      "id": "m2_extract",
      "type": "extract",
      "label": "Reach Extraction Helipad",
      "detail": "Move to the open-air extraction pad on the south-west apron.",
      "pos": [
        -30,
        0,
        30
      ],
      "radius": 5.5
    }
  ]
};
