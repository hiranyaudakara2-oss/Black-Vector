import { MissionMapData } from "../types";

export const MAP_DATA: MissionMapData = {
  "id": 4,
  "code": "OP-04",
  "operation": "OPERATION: DESERT STORM",
  "title": "Desert Storm",
  "location": "Ar-Rashid Basin · Supply Depot 9",
  "timeOfDay": "14:20 Local · High Sand Haze",
  "biome": "desert",
  "weather": "sand",
  "difficulty": "VETERAN",
  "briefing": "Enemy armored columns draw fuel and munitions from a fortified desert depot. Cross the open dunes, destroy three high-value supply caches, defeat hostile patrols, and push north to the canyon extraction helipad.",
  "intelNote": "You can shoot supply caches directly or throw frag grenades (G) to trigger chain explosions.",
  "parTime": 195,
  "rewardXP": 880,
  "bounds": 72,
  "fogColor": "#c9a87c",
  "skyTop": "#6b94b8",
  "skyBottom": "#dfc092",
  "sunColor": "#fff0c9",
  "sunIntensity": 2.7,
  "sunPos": [
    44,
    64,
    20
  ],
  "hemiSky": "#f0d7a8",
  "hemiGround": "#8c6b42",
  "hemiIntensity": 1.05,
  "playerSpawn": [
    0,
    0,
    52
  ],
  "playerYaw": 0,
  "cameraPath": [
    [
      -44,
      20,
      36
    ],
    [
      0,
      16,
      -4
    ],
    [
      44,
      20,
      -34
    ]
  ],
  "cameraTarget": [
    0,
    2,
    -6
  ],
  "props": [
    {
      "type": "building",
      "variant": "warehouse",
      "pos": [
        -26,
        0,
        -16
      ],
      "size": [
        11,
        5.4,
        9
      ],
      "color": "#a8906b"
    },
    {
      "type": "building",
      "variant": "warehouse",
      "pos": [
        26,
        0,
        -18
      ],
      "size": [
        11,
        5.4,
        9
      ],
      "color": "#9e855f"
    },
    {
      "type": "building",
      "variant": "garage",
      "pos": [
        -40,
        0,
        24
      ],
      "size": [
        11,
        4.4,
        8
      ],
      "color": "#99815d"
    },
    {
      "type": "building",
      "variant": "house",
      "pos": [
        40,
        0,
        22
      ],
      "size": [
        8.5,
        3.8,
        7.5
      ],
      "color": "#a68d68"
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
      "color": "#947d58"
    },
    {
      "type": "container",
      "pos": [
        -8,
        0,
        -4
      ],
      "rotY": 0.2,
      "color": "#7a5837"
    },
    {
      "type": "container",
      "pos": [
        10,
        0,
        -4
      ],
      "rotY": -0.15,
      "color": "#5c5442"
    },
    {
      "type": "tower",
      "pos": [
        22,
        0,
        -28
      ],
      "size": [
        3.4,
        7.2,
        3.4
      ]
    },
    {
      "type": "tower",
      "pos": [
        -24,
        0,
        12
      ],
      "size": [
        3.4,
        7.2,
        3.4
      ]
    },
    {
      "type": "helipad",
      "pos": [
        0,
        0,
        -48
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
        -16,
        0,
        26
      ],
      "rotY": 0.8
    },
    {
      "type": "vehicle",
      "pos": [
        16,
        0,
        -24
      ],
      "rotY": -0.7
    },
    {
      "type": "sandbag",
      "pos": [
        0,
        0,
        24
      ],
      "size": [
        6.5,
        1.15,
        1.2
      ]
    },
    {
      "type": "sandbag",
      "pos": [
        -12,
        0,
        8
      ],
      "size": [
        5,
        1.15,
        1.2
      ],
      "rotY": 0.4
    },
    {
      "type": "sandbag",
      "pos": [
        14,
        0,
        8
      ],
      "size": [
        5,
        1.15,
        1.2
      ],
      "rotY": -0.3
    },
    {
      "type": "barrel",
      "pos": [
        -20,
        0,
        -2
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        -23,
        0,
        -6
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        2,
        0,
        -16
      ],
      "dynamic": true
    },
    {
      "type": "barrel",
      "pos": [
        22,
        0,
        -4
      ],
      "dynamic": true
    },
    {
      "type": "crate",
      "pos": [
        4,
        0,
        12
      ],
      "dynamic": true,
      "breakable": true,
      "hp": 35
    },
    {
      "type": "crate",
      "pos": [
        -4,
        0,
        6
      ],
      "dynamic": true
    }
  ],
  "pickups": [
    {
      "type": "grenade",
      "pos": [
        0,
        0,
        26
      ]
    },
    {
      "type": "ammo",
      "pos": [
        -16,
        0,
        6
      ]
    },
    {
      "type": "armor",
      "pos": [
        14,
        0,
        12
      ]
    },
    {
      "type": "health",
      "pos": [
        -2,
        0,
        -26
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
      12
    ],
    [
      -18,
      0,
      -10
    ],
    [
      18,
      0,
      -10
    ],
    [
      0,
      0,
      2
    ]
  ],
  "wildlife": [
    {
      "id": "m4_camels",
      "species": "camel",
      "count": 3,
      "center": [
        -48,
        0,
        -34
      ],
      "radius": 14
    },
    {
      "id": "m4_foxes",
      "species": "desert_fox",
      "count": 3,
      "center": [
        48,
        0,
        36
      ],
      "radius": 13
    },
    {
      "id": "m4_birds",
      "species": "eagle",
      "count": 2,
      "center": [
        8,
        0,
        -10
      ],
      "radius": 36,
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
        2
      ],
      "length": 110,
      "width": 6.5,
      "rotY": 0,
      "kind": "asphalt"
    },
    {
      "pos": [
        0,
        0,
        22
      ],
      "length": 68,
      "width": 5,
      "rotY": 1.57,
      "kind": "dirt"
    }
  ],
  "spawnEntries": [
    {
      "id": "m4_sp_w",
      "kind": "camp",
      "pos": [
        -54,
        0,
        -16
      ],
      "archetypes": [
        "scout",
        "rifleman"
      ]
    },
    {
      "id": "m4_sp_conv",
      "kind": "vehicle",
      "pos": [
        50,
        0,
        4
      ],
      "vehicleApproachFrom": [
        64,
        0,
        16
      ],
      "archetypes": [
        "heavy",
        "rifleman"
      ]
    },
    {
      "id": "m4_sp_n",
      "kind": "road",
      "pos": [
        24,
        0,
        -52
      ],
      "archetypes": [
        "rifleman",
        "scout"
      ]
    }
  ],
  "restrictedZones": [
    {
      "id": "m4_dump",
      "center": [
        0,
        0,
        -18
      ],
      "radius": 14,
      "label": "MUNITIONS DEPOT"
    }
  ]
};
