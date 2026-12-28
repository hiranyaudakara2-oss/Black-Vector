import { MissionMapData } from "../types";

export const MAP_DATA: MissionMapData = {
  "id": 8,
  "code": "OP-08",
  "operation": "OPERATION: DEEP STRIKE",
  "title": "Deep Strike",
  "location": "Meridian Bay · Naval Pier 3",
  "timeOfDay": "06:05 Local · Foggy Dawn",
  "biome": "port",
  "weather": "mist",
  "difficulty": "ELITE",
  "briefing": "Infiltrate a heavily defended coastal military harbor at dawn. Disable the anti-ship missile locks, recover the cargo manifest from the central shipping lane, defend the open north pier apron while extraction arrives, and escape.",
  "intelNote": "Container stacks and dockside warehouses create multi-lane firefights. Keep moving so heavies cannot pin you down.",
  "parTime": 215,
  "rewardXP": 1250,
  "bounds": 70,
  "hasWater": true,
  "fogColor": "#6d7e8c",
  "skyTop": "#2e4157",
  "skyBottom": "#a6b6c2",
  "sunColor": "#ffdfc0",
  "sunIntensity": 2.1,
  "sunPos": [
    55,
    28,
    -22
  ],
  "hemiSky": "#90abc2",
  "hemiGround": "#323c42",
  "hemiIntensity": 1,
  "playerSpawn": [
    -22,
    0,
    46
  ],
  "playerYaw": -0.2,
  "cameraPath": [
    [
      -46,
      20,
      32
    ],
    [
      4,
      15,
      -2
    ],
    [
      42,
      18,
      -28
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
      "variant": "command",
      "pos": [
        32,
        0,
        12
      ],
      "size": [
        10,
        4.8,
        8
      ],
      "color": "#58626b"
    },
    {
      "type": "building",
      "variant": "warehouse",
      "pos": [
        -34,
        0,
        12
      ],
      "size": [
        11,
        5.2,
        9
      ],
      "color": "#4f5a64"
    },
    {
      "type": "building",
      "variant": "warehouse",
      "pos": [
        36,
        0,
        -22
      ],
      "size": [
        10,
        5,
        9
      ],
      "color": "#4c5761"
    },
    {
      "type": "building",
      "variant": "barracks",
      "pos": [
        -36,
        0,
        -18
      ],
      "size": [
        9,
        4.2,
        7.5
      ],
      "color": "#55616b"
    },
    {
      "type": "building",
      "variant": "checkpoint",
      "pos": [
        -8,
        0,
        32
      ],
      "size": [
        6.5,
        3.6,
        5.5
      ],
      "color": "#515a62"
    },
    {
      "type": "tower",
      "pos": [
        -36,
        0,
        32
      ],
      "size": [
        3.4,
        8.2,
        3.4
      ]
    },
    {
      "type": "tower",
      "pos": [
        36,
        0,
        32
      ],
      "size": [
        3.4,
        8.2,
        3.4
      ]
    },
    {
      "type": "helipad",
      "pos": [
        0,
        0,
        -26
      ],
      "size": [
        11,
        0.2,
        11
      ]
    },
    {
      "type": "container",
      "pos": [
        -8,
        0,
        6
      ],
      "rotY": 0,
      "color": "#8f3f30"
    },
    {
      "type": "container",
      "pos": [
        8,
        0,
        4
      ],
      "rotY": 0,
      "color": "#2b546b"
    },
    {
      "type": "container",
      "pos": [
        -4,
        0,
        -12
      ],
      "rotY": 1.5707963267948966,
      "color": "#3b593c"
    },
    {
      "type": "container",
      "pos": [
        14,
        0,
        -12
      ],
      "rotY": 0,
      "color": "#8c6b2d"
    },
    {
      "type": "container",
      "pos": [
        -24,
        0,
        -4
      ],
      "rotY": 0,
      "color": "#374857"
    },
    {
      "type": "crane",
      "pos": [
        -24,
        0,
        -20
      ],
      "size": [
        6,
        15,
        6
      ]
    },
    {
      "type": "crane",
      "pos": [
        28,
        0,
        -6
      ],
      "size": [
        6,
        15,
        6
      ]
    },
    {
      "type": "barrier",
      "pos": [
        18,
        0,
        -22
      ],
      "size": [
        6,
        1.3,
        1
      ]
    },
    {
      "type": "barrel",
      "pos": [
        2,
        0,
        10
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        18,
        0,
        8
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        -14,
        0,
        -14
      ],
      "dynamic": true
    },
    {
      "type": "crate",
      "pos": [
        -12,
        0,
        22
      ],
      "dynamic": true
    },
    {
      "type": "crate",
      "pos": [
        12,
        0,
        -22
      ],
      "dynamic": true,
      "breakable": true,
      "hp": 35
    }
  ],
  "pickups": [
    {
      "type": "ammo",
      "pos": [
        -10,
        0,
        24
      ]
    },
    {
      "type": "armor",
      "pos": [
        22,
        0,
        16
      ]
    },
    {
      "type": "health",
      "pos": [
        -18,
        0,
        -10
      ]
    },
    {
      "type": "grenade",
      "pos": [
        6,
        0,
        -4
      ]
    }
  ],
  "coverPoints": [
    [
      -6,
      0,
      12
    ],
    [
      10,
      0,
      10
    ],
    [
      -14,
      0,
      -6
    ],
    [
      12,
      0,
      -16
    ],
    [
      18,
      0,
      -26
    ]
  ],
  "wildlife": [
    {
      "id": "m8_gulls",
      "species": "seagull",
      "count": 6,
      "center": [
        0,
        0,
        -12
      ],
      "radius": 38,
      "minAlt": 10,
      "maxAlt": 22
    },
    {
      "id": "m8_pigeons",
      "species": "pigeon",
      "count": 4,
      "center": [
        -20,
        0,
        12
      ],
      "radius": 24,
      "minAlt": 8,
      "maxAlt": 16
    },
    {
      "id": "m8_dogs",
      "species": "dog",
      "count": 2,
      "center": [
        44,
        0,
        36
      ],
      "radius": 10
    }
  ],
  "enterableBuildings": [],
  "roads": [
    {
      "pos": [
        0,
        0,
        22
      ],
      "length": 112,
      "width": 6.5,
      "rotY": 1.57,
      "kind": "dock"
    },
    {
      "pos": [
        18,
        0,
        -10
      ],
      "length": 54,
      "width": 5.5,
      "rotY": 0,
      "kind": "bridge"
    }
  ],
  "spawnEntries": [
    {
      "id": "m8_sp_conv",
      "kind": "vehicle",
      "pos": [
        48,
        0,
        28
      ],
      "vehicleApproachFrom": [
        60,
        0,
        36
      ],
      "archetypes": [
        "heavy",
        "rifleman"
      ]
    },
    {
      "id": "m8_sp_w",
      "kind": "road",
      "pos": [
        -48,
        0,
        -12
      ],
      "archetypes": [
        "scout",
        "rifleman"
      ]
    },
    {
      "id": "m8_sp_n",
      "kind": "building",
      "pos": [
        22,
        0,
        -50
      ],
      "archetypes": [
        "rifleman",
        "heavy"
      ]
    }
  ],
  "restrictedZones": [
    {
      "id": "m8_missile",
      "center": [
        22,
        0,
        12
      ],
      "radius": 11,
      "label": "MISSILE CONTROL"
    }
  ]
};
