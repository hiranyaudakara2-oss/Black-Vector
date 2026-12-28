import { MissionMapData } from "../types";

export const MAP_DATA: MissionMapData = {
  "id": 9,
  "code": "OP-09",
  "operation": "OPERATION: LAST STAND",
  "title": "Last Stand",
  "location": "Valengrad Citadel · Central HQ",
  "timeOfDay": "16:10 Local · Storm Overcast",
  "biome": "hq",
  "weather": "rain",
  "difficulty": "ELITE",
  "briefing": "Break directly into the fortified regional command headquarters compound. Clear the armored courtyard, seize supreme command schematics outside the central hall, survive the elite counter-defense, and extract from the east wing pad.",
  "intelNote": "Heavy guards anchor the command hall approaches. Use precision headshots and exterior courtyard barricades to break their line.",
  "parTime": 225,
  "rewardXP": 1400,
  "bounds": 72,
  "fogColor": "#4a5259",
  "skyTop": "#1f262e",
  "skyBottom": "#65707a",
  "sunColor": "#d9e0e6",
  "sunIntensity": 1.75,
  "sunPos": [
    -32,
    46,
    26
  ],
  "hemiSky": "#7d8a96",
  "hemiGround": "#2f3236",
  "hemiIntensity": 1,
  "playerSpawn": [
    0,
    0,
    52
  ],
  "playerYaw": 0,
  "cameraPath": [
    [
      -42,
      20,
      38
    ],
    [
      0,
      16,
      4
    ],
    [
      40,
      19,
      -30
    ]
  ],
  "cameraTarget": [
    0,
    4,
    -12
  ],
  "props": [
    {
      "type": "building",
      "variant": "command",
      "pos": [
        0,
        0,
        -30
      ],
      "size": [
        18,
        8.5,
        9
      ],
      "color": "#474c52"
    },
    {
      "type": "building",
      "variant": "barracks",
      "pos": [
        -32,
        0,
        -26
      ],
      "size": [
        11,
        6.2,
        9
      ],
      "color": "#3f444a"
    },
    {
      "type": "building",
      "variant": "barracks",
      "pos": [
        -34,
        0,
        22
      ],
      "size": [
        9,
        4.4,
        7
      ],
      "color": "#454a50"
    },
    {
      "type": "building",
      "variant": "garage",
      "pos": [
        34,
        0,
        18
      ],
      "size": [
        10,
        4.5,
        8
      ],
      "color": "#3f444a"
    },
    {
      "type": "building",
      "variant": "house",
      "pos": [
        36,
        0,
        0
      ],
      "size": [
        9,
        4.6,
        8
      ],
      "color": "#484d53"
    },
    {
      "type": "building",
      "variant": "checkpoint",
      "pos": [
        -14,
        0,
        34
      ],
      "size": [
        7,
        3.6,
        5.5
      ],
      "color": "#454a50"
    },
    {
      "type": "tower",
      "pos": [
        -26,
        0,
        -6
      ],
      "size": [
        3.6,
        8.2,
        3.6
      ]
    },
    {
      "type": "tower",
      "pos": [
        26,
        0,
        -6
      ],
      "size": [
        3.6,
        8.2,
        3.6
      ]
    },
    {
      "type": "helipad",
      "pos": [
        32,
        0,
        -30
      ],
      "size": [
        11,
        0.2,
        11
      ]
    },
    {
      "type": "vehicle",
      "pos": [
        -16,
        0,
        10
      ],
      "rotY": 0.4
    },
    {
      "type": "vehicle",
      "pos": [
        16,
        0,
        10
      ],
      "rotY": -0.4
    },
    {
      "type": "sandbag",
      "pos": [
        0,
        0,
        26
      ],
      "size": [
        7,
        1.2,
        1.3
      ]
    },
    {
      "type": "barrier",
      "pos": [
        -10,
        0,
        -4
      ],
      "size": [
        6,
        1.4,
        1.1
      ]
    },
    {
      "type": "barrier",
      "pos": [
        10,
        0,
        -4
      ],
      "size": [
        6,
        1.4,
        1.1
      ]
    },
    {
      "type": "barrier",
      "pos": [
        0,
        0,
        8
      ],
      "size": [
        5.5,
        1.4,
        1.1
      ]
    },
    {
      "type": "barrel",
      "pos": [
        -12,
        0,
        14
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        12,
        0,
        14
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        0,
        0,
        -6
      ],
      "dynamic": true
    },
    {
      "type": "crate",
      "pos": [
        8,
        0,
        22
      ],
      "dynamic": true
    },
    {
      "type": "crate",
      "pos": [
        -8,
        0,
        -18
      ],
      "dynamic": true
    }
  ],
  "pickups": [
    {
      "type": "ammo",
      "pos": [
        0,
        0,
        28
      ]
    },
    {
      "type": "armor",
      "pos": [
        -16,
        0,
        -4
      ]
    },
    {
      "type": "health",
      "pos": [
        16,
        0,
        -4
      ]
    },
    {
      "type": "grenade",
      "pos": [
        0,
        0,
        4
      ]
    }
  ],
  "coverPoints": [
    [
      -10,
      0,
      12
    ],
    [
      10,
      0,
      12
    ],
    [
      -12,
      0,
      -8
    ],
    [
      12,
      0,
      -8
    ],
    [
      0,
      0,
      -16
    ]
  ],
  "wildlife": [
    {
      "id": "m9_eagles",
      "species": "eagle",
      "count": 3,
      "center": [
        0,
        0,
        -10
      ],
      "radius": 40,
      "minAlt": 18,
      "maxAlt": 30
    },
    {
      "id": "m9_pigeons",
      "species": "pigeon",
      "count": 5,
      "center": [
        0,
        0,
        18
      ],
      "radius": 28,
      "minAlt": 9,
      "maxAlt": 18
    },
    {
      "id": "m9_dogs",
      "species": "dog",
      "count": 2,
      "center": [
        -52,
        0,
        0
      ],
      "radius": 11
    }
  ],
  "enterableBuildings": [],
  "roads": [
    {
      "pos": [
        0,
        0,
        14
      ],
      "length": 94,
      "width": 8,
      "rotY": 0,
      "kind": "asphalt"
    },
    {
      "pos": [
        0,
        0,
        24
      ],
      "length": 116,
      "width": 6,
      "rotY": 1.57,
      "kind": "asphalt"
    }
  ],
  "spawnEntries": [
    {
      "id": "m9_sp_conv",
      "kind": "vehicle",
      "pos": [
        52,
        0,
        28
      ],
      "vehicleApproachFrom": [
        64,
        0,
        28
      ],
      "archetypes": [
        "heavy",
        "rifleman"
      ]
    },
    {
      "id": "m9_sp_w",
      "kind": "road",
      "pos": [
        -54,
        0,
        28
      ],
      "archetypes": [
        "scout",
        "rifleman"
      ]
    },
    {
      "id": "m9_sp_n",
      "kind": "building",
      "pos": [
        18,
        0,
        -54
      ],
      "archetypes": [
        "heavy",
        "scout"
      ]
    }
  ],
  "restrictedZones": [
    {
      "id": "m9_courtyard",
      "center": [
        0,
        0,
        -12
      ],
      "radius": 15,
      "label": "HQ COURTYARD"
    }
  ]
};
