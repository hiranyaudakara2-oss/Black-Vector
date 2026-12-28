import { MissionMapData } from "../types";

export const MAP_DATA: MissionMapData = {
  "id": 6,
  "code": "OP-06",
  "operation": "OPERATION: FROZEN FRONT",
  "title": "Frozen Front",
  "location": "Svalbard Pass · Outpost Borealis",
  "timeOfDay": "11:30 Local · Whiteout Gale",
  "biome": "snow",
  "weather": "snow",
  "difficulty": "VETERAN",
  "briefing": "A joint observation squad vanished inside a blizzard-swept Arctic compound. Track their emergency beacon across the frozen valley, secure the exterior command relay, repel an armored counterattack, and extract from the eastern snowfield.",
  "intelNote": "Low visibility favors medium-range rifles. Use exterior arctic prefabs, fuel tanks, and ridges to break sniper sightlines.",
  "parTime": 205,
  "rewardXP": 1050,
  "bounds": 70,
  "fogColor": "#bcccd9",
  "skyTop": "#567391",
  "skyBottom": "#d7e3ed",
  "sunColor": "#e8f2ff",
  "sunIntensity": 2.35,
  "sunPos": [
    38,
    48,
    30
  ],
  "hemiSky": "#c7ddf0",
  "hemiGround": "#7a8a96",
  "hemiIntensity": 1.15,
  "playerSpawn": [
    0,
    0,
    50
  ],
  "playerYaw": 0,
  "cameraPath": [
    [
      -42,
      19,
      36
    ],
    [
      0,
      15,
      -4
    ],
    [
      38,
      17,
      -30
    ]
  ],
  "cameraTarget": [
    0,
    2,
    -8
  ],
  "props": [
    {
      "type": "building",
      "variant": "command",
      "pos": [
        6,
        0,
        -28
      ],
      "size": [
        12,
        4.8,
        8
      ],
      "color": "#b4c0ca"
    },
    {
      "type": "building",
      "variant": "barracks",
      "pos": [
        28,
        0,
        -8
      ],
      "size": [
        10,
        4.2,
        7.5
      ],
      "color": "#c4cdd4"
    },
    {
      "type": "building",
      "variant": "garage",
      "pos": [
        24,
        0,
        8
      ],
      "size": [
        9,
        4,
        7
      ],
      "color": "#aeb9c2"
    },
    {
      "type": "building",
      "variant": "house",
      "pos": [
        -40,
        0,
        14
      ],
      "size": [
        8,
        3.8,
        7
      ],
      "color": "#b8c3cc"
    },
    {
      "type": "building",
      "variant": "checkpoint",
      "pos": [
        -7,
        0,
        32
      ],
      "size": [
        6.5,
        3.4,
        5
      ],
      "color": "#bcc6ce"
    },
    {
      "type": "radar",
      "pos": [
        16,
        0,
        -34
      ],
      "size": [
        4.2,
        7,
        4.2
      ]
    },
    {
      "type": "tower",
      "pos": [
        -18,
        0,
        -26
      ],
      "size": [
        3.2,
        7.2,
        3.2
      ]
    },
    {
      "type": "tower",
      "pos": [
        26,
        0,
        -32
      ],
      "size": [
        3.2,
        7.2,
        3.2
      ]
    },
    {
      "type": "helipad",
      "pos": [
        36,
        0,
        30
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
        -4,
        0,
        4
      ],
      "rotY": 0.2,
      "color": "#a8532f"
    },
    {
      "type": "container",
      "pos": [
        16,
        0,
        0
      ],
      "rotY": -0.35,
      "color": "#395a73"
    },
    {
      "type": "sandbag",
      "pos": [
        0,
        0,
        22
      ],
      "size": [
        5.5,
        1.15,
        1.2
      ]
    },
    {
      "type": "barrier",
      "pos": [
        6,
        0,
        -10
      ],
      "size": [
        5.5,
        1.3,
        1
      ]
    },
    {
      "type": "crate",
      "pos": [
        -12,
        0,
        2
      ],
      "dynamic": true
    },
    {
      "type": "crate",
      "pos": [
        12,
        0,
        14
      ],
      "dynamic": true,
      "breakable": true,
      "hp": 35
    },
    {
      "type": "barrel",
      "pos": [
        -10,
        0,
        -12
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        14,
        0,
        -14
      ],
      "dynamic": true
    },
    {
      "type": "vehicle",
      "pos": [
        -14,
        0,
        26
      ],
      "rotY": 0.5
    },
    {
      "type": "vehicle",
      "pos": [
        14,
        0,
        22
      ],
      "rotY": -0.45
    }
  ],
  "pickups": [
    {
      "type": "health",
      "pos": [
        -18,
        0,
        -2
      ]
    },
    {
      "type": "armor",
      "pos": [
        12,
        0,
        -18
      ]
    },
    {
      "type": "ammo",
      "pos": [
        2,
        0,
        14
      ]
    },
    {
      "type": "grenade",
      "pos": [
        10,
        0,
        2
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
      12,
      0,
      6
    ],
    [
      -12,
      0,
      -10
    ],
    [
      4,
      0,
      -14
    ],
    [
      20,
      0,
      -16
    ]
  ],
  "wildlife": [
    {
      "id": "m6_wolves",
      "species": "wolf",
      "count": 3,
      "center": [
        -44,
        0,
        -38
      ],
      "radius": 15
    },
    {
      "id": "m6_deer",
      "species": "deer",
      "count": 2,
      "center": [
        48,
        0,
        40
      ],
      "radius": 11
    },
    {
      "id": "m6_rabbits",
      "species": "snow_rabbit",
      "count": 3,
      "center": [
        -42,
        0,
        36
      ],
      "radius": 12
    },
    {
      "id": "m6_eagles",
      "species": "eagle",
      "count": 2,
      "center": [
        0,
        0,
        -16
      ],
      "radius": 38,
      "minAlt": 15,
      "maxAlt": 26
    }
  ],
  "enterableBuildings": [],
  "roads": [
    {
      "pos": [
        0,
        0,
        6
      ],
      "length": 108,
      "width": 6,
      "rotY": 0,
      "kind": "dirt"
    }
  ],
  "spawnEntries": [
    {
      "id": "m6_sp_conv",
      "kind": "vehicle",
      "pos": [
        48,
        0,
        12
      ],
      "vehicleApproachFrom": [
        60,
        0,
        20
      ],
      "archetypes": [
        "heavy",
        "rifleman"
      ]
    },
    {
      "id": "m6_sp_n",
      "kind": "road",
      "pos": [
        -12,
        0,
        -52
      ],
      "archetypes": [
        "scout",
        "rifleman"
      ]
    },
    {
      "id": "m6_sp_w",
      "kind": "forest",
      "pos": [
        -50,
        0,
        -22
      ],
      "archetypes": [
        "scout",
        "scout"
      ]
    }
  ],
  "restrictedZones": [
    {
      "id": "m6_telemetry",
      "center": [
        6,
        0,
        -18
      ],
      "radius": 14,
      "label": "OBSERVATION STATION"
    }
  ]
};
