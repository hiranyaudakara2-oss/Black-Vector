import { MissionMapData } from "../types";

export const MAP_DATA: MissionMapData = {
  "id": 7,
  "code": "OP-07",
  "operation": "OPERATION: NIGHTFALL",
  "title": "Nightfall",
  "location": "Port Vespera · Old Town District",
  "timeOfDay": "23:45 Local · Heavy Rain",
  "biome": "city",
  "weather": "rain",
  "difficulty": "ELITE",
  "briefing": "Heavy rain masks enemy snipers occupying an evacuated downtown grid. Sweep the flooded streets and intersections, rescue two trapped friendly operatives, and fight through the northern plaza to evacuation.",
  "intelNote": "Streetlamps illuminate patrol choke points. Flank around exterior rowhouses and parked wrecks to bypass entrenched heavies.",
  "parTime": 210,
  "rewardXP": 1150,
  "bounds": 68,
  "fogColor": "#161c24",
  "skyTop": "#080b10",
  "skyBottom": "#1f2836",
  "sunColor": "#9ab6db",
  "sunIntensity": 1.05,
  "sunPos": [
    -30,
    52,
    24
  ],
  "hemiSky": "#4e637d",
  "hemiGround": "#1a1c1f",
  "hemiIntensity": 0.9,
  "playerSpawn": [
    0,
    0,
    48
  ],
  "playerYaw": 0,
  "cameraPath": [
    [
      -34,
      17,
      34
    ],
    [
      0,
      13,
      2
    ],
    [
      34,
      17,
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
      "variant": "house",
      "pos": [
        -30,
        0,
        26
      ],
      "size": [
        12,
        8.5,
        10
      ],
      "color": "#393e42"
    },
    {
      "type": "building",
      "variant": "barracks",
      "pos": [
        30,
        0,
        24
      ],
      "size": [
        12,
        9.5,
        10
      ],
      "color": "#353a3e"
    },
    {
      "type": "building",
      "variant": "warehouse",
      "pos": [
        -32,
        0,
        -8
      ],
      "size": [
        11,
        7.5,
        10
      ],
      "color": "#3b4045"
    },
    {
      "type": "building",
      "variant": "command",
      "pos": [
        34,
        0,
        -4
      ],
      "size": [
        12,
        9.5,
        11
      ],
      "color": "#33383c"
    },
    {
      "type": "building",
      "variant": "house",
      "pos": [
        -24,
        0,
        -36
      ],
      "size": [
        10,
        5.2,
        8
      ],
      "color": "#3b4046"
    },
    {
      "type": "building",
      "variant": "garage",
      "pos": [
        24,
        0,
        -36
      ],
      "size": [
        10,
        4.4,
        8
      ],
      "color": "#353a3f"
    },
    {
      "type": "building",
      "variant": "checkpoint",
      "pos": [
        9.5,
        0,
        26
      ],
      "size": [
        5.5,
        3.6,
        5.5
      ],
      "color": "#41464a"
    },
    {
      "type": "helipad",
      "pos": [
        0,
        0,
        -40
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
        10,
        0,
        18
      ],
      "rotY": 0.45
    },
    {
      "type": "vehicle",
      "pos": [
        -16,
        0,
        -10
      ],
      "rotY": -0.9
    },
    {
      "type": "barrier",
      "pos": [
        0,
        0,
        14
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
        14,
        0,
        -14
      ],
      "size": [
        5,
        1.3,
        1
      ],
      "rotY": 0.4
    },
    {
      "type": "sandbag",
      "pos": [
        -18,
        0,
        0
      ],
      "size": [
        5,
        1.15,
        1.2
      ],
      "rotY": 0.2
    },
    {
      "type": "barrel",
      "pos": [
        6,
        0,
        4
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        -12,
        0,
        16
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        16,
        0,
        -20
      ],
      "dynamic": true
    },
    {
      "type": "crate",
      "pos": [
        8,
        0,
        -6
      ],
      "dynamic": true
    },
    {
      "type": "lamp",
      "pos": [
        -10,
        0,
        24
      ]
    },
    {
      "type": "lamp",
      "pos": [
        10,
        0,
        4
      ]
    },
    {
      "type": "lamp",
      "pos": [
        -14,
        0,
        -24
      ]
    },
    {
      "type": "lamp",
      "pos": [
        16,
        0,
        -26
      ]
    }
  ],
  "pickups": [
    {
      "type": "armor",
      "pos": [
        -4,
        0,
        28
      ]
    },
    {
      "type": "health",
      "pos": [
        -18,
        0,
        8
      ]
    },
    {
      "type": "ammo",
      "pos": [
        18,
        0,
        -6
      ]
    },
    {
      "type": "grenade",
      "pos": [
        4,
        0,
        2
      ]
    }
  ],
  "coverPoints": [
    [
      -10,
      0,
      16
    ],
    [
      10,
      0,
      10
    ],
    [
      -18,
      0,
      -4
    ],
    [
      14,
      0,
      -18
    ],
    [
      -4,
      0,
      -24
    ]
  ],
  "wildlife": [
    {
      "id": "m7_dogs",
      "species": "dog",
      "count": 2,
      "center": [
        -42,
        0,
        8
      ],
      "radius": 12
    },
    {
      "id": "m7_cats",
      "species": "cat",
      "count": 3,
      "center": [
        20,
        0,
        42
      ],
      "radius": 11
    },
    {
      "id": "m7_pigeons",
      "species": "pigeon",
      "count": 6,
      "center": [
        0,
        0,
        0
      ],
      "radius": 34,
      "minAlt": 10,
      "maxAlt": 20
    }
  ],
  "enterableBuildings": [],
  "roads": [
    {
      "pos": [
        0,
        0,
        2
      ],
      "length": 116,
      "width": 7.5,
      "rotY": 0,
      "kind": "asphalt"
    },
    {
      "pos": [
        0,
        0,
        10
      ],
      "length": 112,
      "width": 6.5,
      "rotY": 1.57,
      "kind": "asphalt"
    }
  ],
  "spawnEntries": [
    {
      "id": "m7_sp_conv",
      "kind": "vehicle",
      "pos": [
        48,
        0,
        10
      ],
      "vehicleApproachFrom": [
        60,
        0,
        10
      ],
      "archetypes": [
        "heavy",
        "rifleman"
      ]
    },
    {
      "id": "m7_sp_w",
      "kind": "road",
      "pos": [
        -50,
        0,
        10
      ],
      "archetypes": [
        "scout",
        "rifleman"
      ]
    },
    {
      "id": "m7_sp_n",
      "kind": "building",
      "pos": [
        14,
        0,
        -50
      ],
      "archetypes": [
        "rifleman",
        "sniper"
      ]
    }
  ],
  "restrictedZones": [
    {
      "id": "m7_plaza",
      "center": [
        0,
        0,
        -28
      ],
      "radius": 13,
      "label": "NORTH PLAZA"
    }
  ]
};
