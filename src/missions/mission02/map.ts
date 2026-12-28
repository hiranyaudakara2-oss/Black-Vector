import { MissionMapData } from "../types";

export const MAP_DATA: MissionMapData = {
  "id": 2,
  "code": "OP-02",
  "operation": "OPERATION: DARK SHADOW",
  "title": "Dark Shadow",
  "location": "Novgorod Docklands · Warehouse Yard 07",
  "timeOfDay": "02:15 Local · Night Operations",
  "biome": "warehouse",
  "weather": "none",
  "difficulty": "STANDARD",
  "briefing": "Under cover of darkness, infiltrate an open-air logistics warehouse compound holding classified arms manifests. Disable both exterior security terminals, recover the manifest case, and fight past reinforcements to the extraction helipad.",
  "intelNote": "Yard floodlights illuminate central container lanes. Flank around exterior warehouses and parked trucks for tactical cover.",
  "parTime": 175,
  "rewardXP": 680,
  "bounds": 64,
  "indoor": false,
  "fogColor": "#141d28",
  "skyTop": "#080c12",
  "skyBottom": "#1f2b3a",
  "sunColor": "#9ec2f0",
  "sunIntensity": 1.35,
  "sunPos": [
    26,
    46,
    22
  ],
  "hemiSky": "#5d779c",
  "hemiGround": "#1e2226",
  "hemiIntensity": 0.92,
  "playerSpawn": [
    0,
    0,
    48
  ],
  "playerYaw": 0,
  "cameraPath": [
    [
      -38,
      16,
      38
    ],
    [
      0,
      14,
      2
    ],
    [
      36,
      15,
      -32
    ]
  ],
  "cameraTarget": [
    0,
    3,
    -6
  ],
  "props": [
    {
      "type": "building",
      "variant": "warehouse",
      "pos": [
        -38,
        0,
        -12
      ],
      "size": [
        14,
        7.5,
        20
      ],
      "color": "#38424b"
    },
    {
      "type": "building",
      "variant": "warehouse",
      "pos": [
        38,
        0,
        -10
      ],
      "size": [
        14,
        7.5,
        18
      ],
      "color": "#363e47"
    },
    {
      "type": "building",
      "variant": "garage",
      "pos": [
        32,
        0,
        24
      ],
      "size": [
        12,
        4.6,
        9
      ],
      "color": "#3d444b"
    },
    {
      "type": "building",
      "variant": "checkpoint",
      "pos": [
        14,
        0,
        34
      ],
      "size": [
        6,
        3.6,
        5
      ],
      "color": "#43494f"
    },
    {
      "type": "tower",
      "pos": [
        -34,
        0,
        14
      ],
      "size": [
        3.4,
        7.5,
        3.4
      ]
    },
    {
      "type": "tower",
      "pos": [
        34,
        0,
        -34
      ],
      "size": [
        3.4,
        7.5,
        3.4
      ]
    },
    {
      "type": "helipad",
      "pos": [
        -30,
        0,
        30
      ],
      "size": [
        12,
        0.2,
        12
      ]
    },
    {
      "type": "container",
      "pos": [
        -10,
        0,
        4
      ],
      "rotY": 0,
      "color": "#2e4b5c"
    },
    {
      "type": "container",
      "pos": [
        12,
        0,
        -4
      ],
      "rotY": 0,
      "color": "#5c312e"
    },
    {
      "type": "container",
      "pos": [
        -8,
        0,
        -16
      ],
      "rotY": 1.5707963267948966,
      "color": "#394c38"
    },
    {
      "type": "container",
      "pos": [
        16,
        0,
        18
      ],
      "rotY": 1.5707963267948966,
      "color": "#4f4635"
    },
    {
      "type": "rack",
      "pos": [
        -24,
        0,
        4
      ],
      "size": [
        2.2,
        5.2,
        10
      ]
    },
    {
      "type": "rack",
      "pos": [
        24,
        0,
        -14
      ],
      "size": [
        2.2,
        5.2,
        10
      ]
    },
    {
      "type": "vehicle",
      "pos": [
        24,
        0,
        32
      ],
      "rotY": -0.45
    },
    {
      "type": "vehicle",
      "pos": [
        -18,
        0,
        -32
      ],
      "rotY": 1.1
    },
    {
      "type": "barrier",
      "pos": [
        0,
        0,
        20
      ],
      "size": [
        6,
        1.3,
        1
      ]
    },
    {
      "type": "barrier",
      "pos": [
        0,
        0,
        2
      ],
      "size": [
        5,
        1.3,
        1
      ],
      "rotY": 0.3
    },
    {
      "type": "crate",
      "pos": [
        6,
        0,
        10
      ],
      "dynamic": true
    },
    {
      "type": "crate",
      "pos": [
        7.2,
        0,
        10.4
      ],
      "dynamic": true,
      "breakable": true,
      "hp": 30
    },
    {
      "type": "crate",
      "pos": [
        -16,
        0,
        16
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        8,
        0,
        -12
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        -14,
        0,
        -10
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        -6,
        0,
        12
      ],
      "dynamic": true
    },
    {
      "type": "lamp",
      "pos": [
        -14,
        0,
        22
      ]
    },
    {
      "type": "lamp",
      "pos": [
        14,
        0,
        2
      ]
    },
    {
      "type": "lamp",
      "pos": [
        -10,
        0,
        -22
      ]
    },
    {
      "type": "lamp",
      "pos": [
        16,
        0,
        -18
      ]
    }
  ],
  "pickups": [
    {
      "type": "ammo",
      "pos": [
        0,
        0,
        22
      ]
    },
    {
      "type": "armor",
      "pos": [
        24,
        0,
        12
      ]
    },
    {
      "type": "health",
      "pos": [
        -24,
        0,
        -18
      ]
    },
    {
      "type": "grenade",
      "pos": [
        8,
        0,
        -2
      ]
    }
  ],
  "coverPoints": [
    [
      -6,
      0,
      16
    ],
    [
      10,
      0,
      8
    ],
    [
      -16,
      0,
      2
    ],
    [
      8,
      0,
      -14
    ],
    [
      -4,
      0,
      -20
    ]
  ],
  "wildlife": [
    {
      "id": "m2_dogs",
      "species": "dog",
      "count": 2,
      "center": [
        -42,
        0,
        18
      ],
      "radius": 9
    },
    {
      "id": "m2_cats",
      "species": "cat",
      "count": 2,
      "center": [
        42,
        0,
        -38
      ],
      "radius": 9
    },
    {
      "id": "m2_pigeons",
      "species": "pigeon",
      "count": 5,
      "center": [
        0,
        0,
        -4
      ],
      "radius": 28,
      "minAlt": 10,
      "maxAlt": 18
    }
  ],
  "enterableBuildings": [],
  "roads": [
    {
      "pos": [
        0,
        0,
        8
      ],
      "length": 96,
      "width": 7.0,
      "rotY": 0,
      "kind": "asphalt"
    },
    {
      "pos": [
        0,
        0,
        28
      ],
      "length": 82,
      "width": 6.0,
      "rotY": 1.57,
      "kind": "asphalt"
    }
  ],
  "spawnEntries": [
    {
      "id": "m2_sp_e",
      "kind": "building",
      "pos": [
        52,
        0,
        8
      ],
      "archetypes": [
        "scout",
        "rifleman"
      ]
    },
    {
      "id": "m2_sp_w",
      "kind": "building",
      "pos": [
        -52,
        0,
        -4
      ],
      "archetypes": [
        "rifleman",
        "heavy"
      ]
    },
    {
      "id": "m2_sp_n",
      "kind": "vehicle",
      "pos": [
        30,
        0,
        -48
      ],
      "vehicleApproachFrom": [
        48,
        0,
        -54
      ],
      "archetypes": [
        "scout",
        "rifleman"
      ]
    }
  ],
  "restrictedZones": [
    {
      "id": "m2_east",
      "center": [
        24,
        0,
        4
      ],
      "radius": 10,
      "label": "EAST LOGISTICS YARD"
    }
  ]
};
