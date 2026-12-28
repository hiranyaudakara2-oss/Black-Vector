export type AlarmState = 'NONE' | 'ACTIVE' | 'INVESTIGATING' | 'DISABLED';

export type HackRewardKind =
  | 'unlock_intel'
  | 'disable_cameras'
  | 'radar_reveal'
  | 'security_override';

export interface HackTerminalDef {
  id: string;
  label: string;
  pos: [number, number, number];
  rotY?: number;
  difficulty: 1 | 2 | 3;
  reward: HackRewardKind;
  rewardText: string;
}

export interface AlarmPanelDef {
  id: string;
  label: string;
  pos: [number, number, number];
  rotY?: number;
  beaconPositions?: [number, number, number][];
}

export interface RopeClimbDef {
  id: string;
  label: string;
  kind: 'rope' | 'ladder' | 'rappel';
  bottomPos: [number, number, number];
  topPos: [number, number, number];
  rotY?: number;
}

export interface ZiplineDef {
  id: string;
  label: string;
  startPos: [number, number, number];
  endPos: [number, number, number];
}

export interface MissionSpecOpsDef {
  terminals: HackTerminalDef[];
  alarms: AlarmPanelDef[];
  ropes: RopeClimbDef[];
  ziplines: ZiplineDef[];
}

export interface ActiveHackSession {
  terminalId: string;
  label: string;
  difficulty: 1 | 2 | 3;
  rewardText: string;
  attemptsUsed: number;
}

export interface ActiveAlarmSession {
  panelId: string;
  label: string;
  state: AlarmState;
}

export interface TraversalSnapshot {
  active: boolean;
  kind: 'climb' | 'rappel' | 'zipline';
  label: string;
  progress: number; // 0..1
}

/**
 * Curated per-mission Special Forces infrastructure across all 10 campaign missions.
 * Each mission uses a distinct tactical combination suited to its environment and theme.
 */
export const MISSION_SPEC_OPS: Record<number, MissionSpecOpsDef> = {
  // RANGE (-1): Enemy-free Tactical Firing Range sandbox stations
  [-1]: {
    terminals: [
      {
        id: 'rg_practice_term',
        label: 'Practice Hacking Terminal',
        pos: [-13.5, 0, 16],
        rotY: Math.PI * 0.5,
        difficulty: 1,
        reward: 'radar_reveal',
        rewardText: 'Sandbox override complete — terminal ready for re-testing.',
      },
    ],
    alarms: [
      {
        id: 'rg_practice_alarm',
        label: 'Practice Alarm Control Box',
        pos: [14, 0, 21],
        rotY: -0.7,
        beaconPositions: [[14, 4.2, 21]],
      },
    ],
    ropes: [
      {
        id: 'rg_climb_rope',
        label: 'Practice Climbing Rope',
        kind: 'rope',
        bottomPos: [-23.5, 0, 6],
        topPos: [-23.5, 6.2, 6],
        rotY: 0,
      },
    ],
    ziplines: [
      {
        id: 'rg_west_zipline',
        label: 'Range Flank Zipline',
        startPos: [-23.5, 6.2, 5],
        endPos: [-20, 1.4, -14],
      },
    ],
  },

  // OP-01: First Contact (Jungle) — alternate jungle climbing rope + stealth relay hack + outpost alarm
  1: {
    terminals: [
      {
        id: 'm1_relay_term',
        label: 'Outpost Relay Terminal',
        pos: [-8, 0, -8],
        rotY: 0.4,
        difficulty: 1,
        reward: 'radar_reveal',
        rewardText: 'Enemy patrol positions revealed on tactical radar.',
      },
    ],
    alarms: [
      {
        id: 'm1_camp_alarm',
        label: 'Jungle Camp Siren Box',
        pos: [7.5, 0, -10],
        rotY: -0.6,
        beaconPositions: [[7.5, 4.2, -10], [-6, 4.2, -16]],
      },
    ],
    ropes: [
      {
        id: 'm1_ridge_rope',
        label: 'Jungle Overwatch Rope',
        kind: 'rope',
        bottomPos: [-16, 0, 12],
        topPos: [-16, 6.2, 12],
        rotY: 0.8,
      },
    ],
    ziplines: [],
  },

  // OP-02: Dark Shadow (Warehouse) — night security terminal + building alarm control panel
  2: {
    terminals: [
      {
        id: 'm2_sec_term',
        label: 'Warehouse Security Console',
        pos: [-10, 0, -6],
        rotY: 1.57,
        difficulty: 2,
        reward: 'disable_cameras',
        rewardText: 'Compound surveillance disabled and bonus intel unlocked.',
      },
    ],
    alarms: [
      {
        id: 'm2_depot_alarm',
        label: 'Depot Alarm Control Panel',
        pos: [10, 0, -12],
        rotY: -1.57,
        beaconPositions: [[10, 4.5, -12], [-10, 4.5, -16]],
      },
    ],
    ropes: [
      {
        id: 'm2_catwalk_ladder',
        label: 'Service Catwalk Ladder',
        kind: 'ladder',
        bottomPos: [15, 0, 8],
        topPos: [15, 5.8, 8],
        rotY: 0,
      },
    ],
    ziplines: [],
  },

  // OP-03: Broken Signal (Mountain) — fixed mountain climbing ropes + transmitter hack + alpine rappel
  3: {
    terminals: [
      {
        id: 'm3_comms_term',
        label: 'Transmitter Encryption Unit',
        pos: [4, 0, -14],
        rotY: 0.2,
        difficulty: 2,
        reward: 'security_override',
        rewardText: 'Enemy encrypted relay weakened — squad radio jammed.',
      },
    ],
    alarms: [],
    ropes: [
      {
        id: 'm3_tower_rope',
        label: 'Relay Tower Access Rope',
        kind: 'rope',
        bottomPos: [-12, 0, 4],
        topPos: [-12, 7.6, 4],
        rotY: 0,
      },
      {
        id: 'm3_cliff_rappel',
        label: 'Alpine Ridge Rappel Anchor',
        kind: 'rappel',
        bottomPos: [16, 0, -4],
        topPos: [16, 7.2, -4],
        rotY: Math.PI,
      },
    ],
    ziplines: [],
  },

  // OP-04: Desert Storm (Desert) — guarded compound alarm + radar hack + tactical sand zipline
  4: {
    terminals: [
      {
        id: 'm4_grid_term',
        label: 'Desert Defense Grid Terminal',
        pos: [-11, 0, -11],
        rotY: 0.7,
        difficulty: 2,
        reward: 'radar_reveal',
        rewardText: 'Compound defense grid offline — patrols marked on radar.',
      },
    ],
    alarms: [
      {
        id: 'm4_compound_alarm',
        label: 'Compound Siren Panel',
        pos: [12, 0, -8],
        rotY: -0.9,
        beaconPositions: [[12, 4.4, -8], [-8, 4.4, -20]],
      },
    ],
    ropes: [],
    ziplines: [
      {
        id: 'm4_dune_zipline',
        label: 'Watchtower Tactical Zipline',
        startPos: [-16, 6.2, 12],
        endPos: [10, 1.4, -6],
      },
    ],
  },

  // OP-05: Iron Gate (Underground) — high-security lab terminal + facility alarm shutdown
  5: {
    terminals: [
      {
        id: 'm5_vault_term',
        label: 'Laboratory Security Terminal',
        pos: [-9, 0, -12],
        rotY: 0,
        difficulty: 3,
        reward: 'unlock_intel',
        rewardText: 'Classified laboratory records unlocked & added to dossier.',
      },
    ],
    alarms: [
      {
        id: 'm5_bunker_alarm',
        label: 'Underground Siren Shutdown',
        pos: [9, 0, -6],
        rotY: Math.PI,
        beaconPositions: [[9, 3.8, -6], [-9, 3.8, -6], [0, 3.8, -18]],
      },
    ],
    ropes: [],
    ziplines: [],
  },

  // OP-06: Frozen Front (Snow) — cliff rappel descent + return climbing rope + arctic outpost hack
  6: {
    terminals: [
      {
        id: 'm6_weather_term',
        label: 'Arctic Observation Terminal',
        pos: [6, 0, -14],
        rotY: -0.5,
        difficulty: 2,
        reward: 'radar_reveal',
        rewardText: 'Thermal radar boosted through blizzard — hostiles tagged.',
      },
    ],
    alarms: [
      {
        id: 'm6_outpost_alarm',
        label: 'Outpost Emergency Siren',
        pos: [-11, 0, -9],
        rotY: 0.6,
        beaconPositions: [[-11, 4.4, -9]],
      },
    ],
    ropes: [
      {
        id: 'm6_valley_rappel',
        label: 'Snow Valley Rappel Line',
        kind: 'rappel',
        bottomPos: [-14, 0, 14],
        topPos: [-14, 6.8, 14],
        rotY: 0,
      },
      {
        id: 'm6_ridge_climb',
        label: 'Glacier Ridge Climbing Rope',
        kind: 'rope',
        bottomPos: [14, 0, 8],
        topPos: [14, 6.4, 8],
        rotY: 0,
      },
    ],
    ziplines: [],
  },

  // OP-07: Nightfall (City) — rooftop rappel descent + urban security hack + siren panel
  7: {
    terminals: [
      {
        id: 'm7_city_term',
        label: 'Urban Surveillance Console',
        pos: [-8, 0, -15],
        rotY: 0.3,
        difficulty: 2,
        reward: 'disable_cameras',
        rewardText: 'City surveillance grid disabled — stealth advantage gained.',
      },
    ],
    alarms: [
      {
        id: 'm7_plaza_alarm',
        label: 'District Alarm Switchboard',
        pos: [12, 0, -10],
        rotY: -1.1,
        beaconPositions: [[12, 4.6, -10], [-10, 4.6, -4]],
      },
    ],
    ropes: [
      {
        id: 'm7_roof_rappel',
        label: 'Abandoned Tower Rappel Point',
        kind: 'rappel',
        bottomPos: [-14, 0, 10],
        topPos: [-14, 7.8, 10],
        rotY: 0.5,
      },
    ],
    ziplines: [],
  },

  // OP-08: Deep Strike (Port) — coastal crane zipline + dock climbing ladder + port alarm
  8: {
    terminals: [
      {
        id: 'm8_manifest_term',
        label: 'Port Logistics Terminal',
        pos: [8, 0, -12],
        rotY: -0.4,
        difficulty: 2,
        reward: 'unlock_intel',
        rewardText: 'Shipment logs extracted — bonus mission intelligence secured.',
      },
    ],
    alarms: [
      {
        id: 'm8_pier_alarm',
        label: 'Harbor Siren Control Box',
        pos: [-11, 0, -8],
        rotY: 1.2,
        beaconPositions: [[-11, 4.6, -8], [14, 4.6, -16]],
      },
    ],
    ropes: [
      {
        id: 'm8_dock_ladder',
        label: 'Dock Crane Ladder',
        kind: 'ladder',
        bottomPos: [16, 0, 10],
        topPos: [16, 6.2, 10],
        rotY: 0,
      },
    ],
    ziplines: [
      {
        id: 'm8_crane_zipline',
        label: 'Container Crane Zipline',
        startPos: [16, 6.4, 9],
        endPos: [-12, 1.4, -10],
      },
    ],
  },

  // OP-09: Last Stand (HQ) — dual security override + HQ alarm + rooftop rappel entry
  9: {
    terminals: [
      {
        id: 'm9_hq_term',
        label: 'HQ Command Encryption Desk',
        pos: [-9, 0, -14],
        rotY: 0,
        difficulty: 3,
        reward: 'security_override',
        rewardText: 'HQ command network disrupted — squad coordination degraded.',
      },
    ],
    alarms: [
      {
        id: 'm9_hq_alarm',
        label: 'HQ Master Alarm Panel',
        pos: [10, 0, -11],
        rotY: -Math.PI * 0.5,
        beaconPositions: [[10, 4.8, -11], [-10, 4.8, -11]],
      },
    ],
    ropes: [
      {
        id: 'm9_wall_rappel',
        label: 'Perimeter Wall Rappel',
        kind: 'rappel',
        bottomPos: [-16, 0, 12],
        topPos: [-16, 7.0, 12],
        rotY: 0,
      },
    ],
    ziplines: [],
  },

  // OP-10: Final Horizon (Fortress) — full special forces multi-stage suite!
  10: {
    terminals: [
      {
        id: 'm10_core_term',
        label: 'Fortress Core Override Terminal',
        pos: [-10, 0, -16],
        rotY: 0.4,
        difficulty: 3,
        reward: 'security_override',
        rewardText: 'Blackrock Fortress defenses crippled for final assault.',
      },
    ],
    alarms: [
      {
        id: 'm10_fort_alarm',
        label: 'Fortress Siren Control Station',
        pos: [11, 0, -13],
        rotY: -0.7,
        beaconPositions: [[11, 5.0, -13], [-11, 5.0, -13], [0, 5.2, -24]],
      },
    ],
    ropes: [
      {
        id: 'm10_breach_rope',
        label: 'Fortress Wall Breach Rope',
        kind: 'rope',
        bottomPos: [-16, 0, 10],
        topPos: [-16, 7.2, 10],
        rotY: 0,
      },
      {
        id: 'm10_keep_rappel',
        label: 'Inner Keep Rappel Anchor',
        kind: 'rappel',
        bottomPos: [16, 0, 4],
        topPos: [16, 7.4, 4],
        rotY: Math.PI,
      },
    ],
    ziplines: [
      {
        id: 'm10_bastion_zipline',
        label: 'Summit Assault Zipline',
        startPos: [-15, 7.2, 9],
        endPos: [10, 1.5, -10],
      },
    ],
  },
};

export function getMissionSpecOps(missionId: number): MissionSpecOpsDef {
  return (
    MISSION_SPEC_OPS[missionId] ?? {
      terminals: [],
      alarms: [],
      ropes: [],
      ziplines: [],
    }
  );
}
