import { MissionMapData } from "../types";

export const MAP_DATA: MissionMapData = {
  "id": 3,
  "code": "OP-03",
  "operation": "OPERATION: BROKEN SIGNAL",
  "title": "Broken Signal",
  "location": "Kharak Ridge · Relay Station 4",
  "timeOfDay": "17:50 Local · Alpine Dusk",
  "biome": "mountain",
  "weather": "mist",
  "difficulty": "STANDARD",
  "briefing": "Long-range satellite relays have gone dark across the northern alpine ridge. Push up the valley road, restore the signal uplink outside the command station, defend the array against strike squads, and extract via the east ridge helipad.",
  "intelNote": "Elevated watchtowers give clear sightlines. Flank around the alpine cottage and mountain boulders to counter sniper optics.",
  "parTime": 195,
  "rewardXP": 780,
  "bounds": 70,
  "fogColor": "#7a7582",
  "skyTop": "#2a3350",
  "skyBottom": "#c98d6f",
  "sunColor": "#ffb57a",
  "sunIntensity": 2.2,
  "sunPos": [
    -52,
    26,
    -32
  ],
  "hemiSky": "#8c94b8",
  "hemiGround": "#4a433d",
  "hemiIntensity": 0.95,
  "playerSpawn": [
    0,
    0,
    50
  ],
  "playerYaw": 0,
  "cameraPath": [
    [
      -42,
      24,
      36
    ],
    [
      -6,
      17,
      -4
    ],
    [
      38,
      20,
      -30
    ]
  ],
  "cameraTarget": [
    0,
    4,
    -8
  ],
  "props": [
    {
      "type": "radar",
      "pos": [
        0,
        0,
        -16
      ],
      "size": [
        5.5,
        9,
        5.5
      ]
    },
    {
      "type": "building",
      "variant": "command",
      "pos": [
        -14,
        0,
        -8
      ],
      "size": [
        9,
        4.4,
        7.5
      ],
      "color": "#5c6064"
    },
    {
      "type": "building",
      "variant": "barracks",
      "pos": [
        30,
        0,
        4
      ],
      "size": [
        11,
        4.2,
        7.5
      ],
      "color": "#555b61"
    },
    {
      "type": "building",
      "variant": "house",
      "pos": [
        -32,
        0,
        18
      ],
      "size": [
        8.5,
        3.8,
        7.5
      ],
      "color": "#69625c"
    },
    {
      "type": "building",
      "variant": "checkpoint",
      "pos": [
        -14,
        0,
        36
      ],
      "size": [
        6,
        3.6,
        5
      ],
      "color": "#4d5258"
    },
    {
      "type": "tower",
      "pos": [
        -26,
        0,
        -24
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
        24,
        0,
        -22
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
        38,
        0,
        26
      ],
      "size": [
        12,
        0.2,
        12
      ]
    },
    {
      "type": "vehicle",
      "pos": [
        22,
        0,
        26
      ],
      "rotY": -0.6
    },
    {
      "type": "vehicle",
      "pos": [
        26,
        0,
        -8
      ],
      "rotY": 0.4
    },
    {
      "type": "sandbag",
      "pos": [
        -6,
        0,
        6
      ],
      "size": [
        5,
        1.1,
        1.2
      ],
      "rotY": 0.2
    },
    {
      "type": "sandbag",
      "pos": [
        8,
        0,
        4
      ],
      "size": [
        5,
        1.1,
        1.2
      ],
      "rotY": -0.25
    },
    {
      "type": "sandbag",
      "pos": [
        0,
        0,
        20
      ],
      "size": [
        6,
        1.1,
        1.2
      ]
    },
    {
      "type": "barrier",
      "pos": [
        14,
        0,
        -6
      ],
      "size": [
        5,
        1.3,
        1
      ],
      "rotY": 0.5
    },
    {
      "type": "crate",
      "pos": [
        4,
        0,
        2
      ],
      "dynamic": true
    },
    {
      "type": "crate",
      "pos": [
        -4,
        0,
        -18
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        12,
        0,
        6
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        -14,
        0,
        0
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        6,
        0,
        -22
      ],
      "dynamic": true
    }
  ],
  "pickups": [
    {
      "type": "ammo",
      "pos": [
        3,
        0,
        12
      ]
    },
    {
      "type": "health",
      "pos": [
        -8,
        0,
        -2
      ]
    },
    {
      "type": "armor",
      "pos": [
        11,
        0,
        -10
      ]
    },
    {
      "type": "grenade",
      "pos": [
        2,
        0,
        24
      ]
    }
  ],
  "coverPoints": [
    [
      -6,
      0,
      4
    ],
    [
      8,
      0,
      2
    ],
    [
      -10,
      0,
      -14
    ],
    [
      12,
      0,
      -14
    ],
    [
      2,
      0,
      18
    ]
  ],
  "wildlife": [
    {
      "id": "m3_deer",
      "species": "deer",
      "count": 2,
      "center": [
        -44,
        0,
        0
      ],
      "radius": 13
    },
    {
      "id": "m3_wolf",
      "species": "wolf",
      "count": 2,
      "center": [
        44,
        0,
        -26
      ],
      "radius": 14
    },
    {
      "id": "m3_eagles",
      "species": "eagle",
      "count": 3,
      "center": [
        0,
        0,
        -10
      ],
      "radius": 36,
      "minAlt": 16,
      "maxAlt": 28
    }
  ],
  "enterableBuildings": [],
  "roads": [
    {
      "pos": [
        16,
        0,
        24
      ],
      "length": 44,
      "width": 5.5,
      "rotY": 1.15,
      "kind": "asphalt"
    },
    {
      "pos": [
        0,
        0,
        34
      ],
      "length": 30,
      "width": 5.2,
      "rotY": 1.57,
      "kind": "bridge"
    }
  ],
  "spawnEntries": [
    {
      "id": "m3_sp_conv",
      "kind": "vehicle",
      "pos": [
        48,
        0,
        8
      ],
      "vehicleApproachFrom": [
        62,
        0,
        22
      ],
      "archetypes": [
        "rifleman",
        "scout"
      ]
    },
    {
      "id": "m3_sp_n",
      "kind": "camp",
      "pos": [
        -16,
        0,
        -50
      ],
      "archetypes": [
        "heavy",
        "rifleman"
      ]
    },
    {
      "id": "m3_sp_e",
      "kind": "watchtower",
      "pos": [
        44,
        0,
        -40
      ],
      "archetypes": [
        "scout",
        "sniper"
      ]
    }
  ],
  "restrictedZones": [
    {
      "id": "m3_dish",
      "center": [
        0,
        0,
        -10
      ],
      "radius": 14,
      "label": "RELAY PERIMETER"
    }
  ]
};
