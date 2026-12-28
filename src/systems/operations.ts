export type DeploymentMethod = 'helicopter' | 'vehicle' | 'foot' | 'transport_dock';
export type ExtractionMethod = 'helicopter' | 'vehicle' | 'boat';
export type RadioSpeaker = 'COMMAND' | 'SQUAD' | 'ENEMY' | 'PLAYER';

export interface RadioLine {
  speaker: RadioSpeaker;
  callsign: string;
  text: string;
  durationMs?: number;
}

export interface SquadMember {
  callsign: string;
  role: string;
  status: 'READY' | 'OVERWATCH' | 'STANDBY';
}

export interface MissionOperationProfile {
  missionId: number;
  deploymentMethod: DeploymentMethod;
  deploymentLabel: string;
  extractionMethod: ExtractionMethod;
  extractionLabel: string;
  assignedSquad: SquadMember[];
  enemyIntel: string;
  enemyRoles: string[];
  briefingLines: RadioLine[];
  activationLine: string;
  objectiveUpdatedLine: string;
  extractionReadyLine: string;
  extractionCompleteLine: string;
  lowHealthLine: string;
  reinforcementLine: string;
  patrolWarningLine: string;
  statusReportLine: string;
}

export const ENEMY_RADIO_LINES = {
  contact: [
    'Command, unidentified movement detected. Engaging.',
    'Contact front! Hostile spotted inside the sector.',
    'Intruder detected near the facility. Open fire!',
  ],
  lostVisual: [
    'Target lost. Search the last known location.',
    'Lost visual on the intruder. Sweep the perimeter.',
    'He broke line of sight. Move to flank.',
  ],
  allyDown: [
    'Man down! We lost a unit — check the flanks!',
    'Command, we have a casualty. Tightening security.',
    'All units, stay sharp — squadmate just went down!',
  ],
  gunfire: [
    'Gunshots reported in our sector. All units investigate.',
    'Heard weapons fire — checking the eastern corridor.',
  ],
  explosion: [
    'Explosion confirmed! Dispatching recon to the blast site.',
    'Command, heavy detonation near our position!',
  ],
  reinforcements: [
    'Command to enemy patrol, additional support is on the way.',
    'Requesting additional support at the compound immediately!',
  ],
} as const;

export const MISSION_OPERATIONS: Record<number, MissionOperationProfile> = {
  1: {
    missionId: 1,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'Air Insertion · LZ Kestrel South',
    extractionMethod: 'helicopter',
    extractionLabel: 'Helipad Extraction · North Ridge',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Point Operator (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Mission Command', status: 'READY' },
      { callsign: 'RAVEN-2', role: 'Extraction Pilot', status: 'STANDBY' },
    ],
    enemyIntel: 'Scattered jungle outpost security with patrol scouts guarding the central relay hut.',
    enemyRoles: ['Patrol Soldier', 'Recon Soldier', 'Guard'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, this is Command. Operation First Contact is officially authorized.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Enemy activity has been detected at the Kestrel Sector jungle outpost.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Recover Recon Team Alpha’s encrypted beacon, then proceed to the north ridge helipad.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Move to the deployment zone to activate the operation. Good luck, soldier.' },
    ],
    activationLine: 'Viper One, you are inside Kestrel Sector. Operation First Contact is live.',
    objectiveUpdatedLine: 'Objective updated. Locate the encrypted intelligence beacon inside the central outpost.',
    extractionReadyLine: 'Beacon secured, Viper One. Raven-2 is inbound to the northern helipad. Proceed immediately.',
    extractionCompleteLine: 'Raven-2 has Viper One aboard. Returning to Command. Outstanding work.',
    lowHealthLine: 'Viper One, your vitals are dropping. Find cover and deploy a medical kit immediately.',
    reinforcementLine: 'Warning, Viper One. Hostile radio traffic indicates reinforcements entering from the treeline.',
    patrolWarningLine: 'Stay sharp — enemy patrol detected sweeping near your sector.',
    statusReportLine: 'Command to Viper One, relay beacon signal remains active inside the central structure.',
  },
  2: {
    missionId: 2,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'Night Airlift · Compound Landing Pad',
    extractionMethod: 'helicopter',
    extractionLabel: 'Helipad Extraction · Warehouse District',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Breach Lead (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Mission Command', status: 'READY' },
      { callsign: 'NOMAD-AIR', role: 'Night Extraction Pilot', status: 'STANDBY' },
    ],
    enemyIntel: 'Mercenary depot guards holding interlocking fire lanes across shipping containers and warehouse yards.',
    enemyRoles: ['Assault Soldier', 'Heavy Soldier', 'Patrol Soldier'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, your next operation at the Black Harbor depot is authorized.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Mercenary units are staging illegal munitions across the main warehouse yard.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Secure the depot manifests, clear hostile control, and reach Nomad-3 for extraction.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Advance to the freight staging marker to begin. Command out.' },
    ],
    activationLine: 'Operation live. Depot perimeter breached — sweep the container lanes and stay sharp.',
    objectiveUpdatedLine: 'Objective updated. Move through the shipping bays and neutralize the target cargo.',
    extractionReadyLine: 'Warehouse targets neutralized. Extraction transport waiting at the marked zone.',
    extractionCompleteLine: 'Viper One secured inside Nomad-3. Clearing the harbor now.',
    lowHealthLine: 'Viper One, take cover behind containers and patch up with a medkit.',
    reinforcementLine: 'Alert — hostile armored truck approaching from the depot road.',
    patrolWarningLine: 'Scouts active near the crane bridge and shipping stacks. Check angles.',
    statusReportLine: 'Command confirms hostile communications remain jammed across the depot yard.',
  },
  3: {
    missionId: 3,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'High-Altitude Drop · Ridge South',
    extractionMethod: 'helicopter',
    extractionLabel: 'Helipad Extraction · Relay Peak',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Recon Lead (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Mission Command', status: 'READY' },
      { callsign: 'EAGLE-6', role: 'Air Overwatch', status: 'OVERWATCH' },
    ],
    enemyIntel: 'Long-range snipers overlooking steep mountain relay switchbacks.',
    enemyRoles: ['Sniper', 'Patrol Soldier', 'Recon Soldier'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, Eagle-6 reports encrypted relays operating on the northern ridge.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Expect long-range snipers and rocky choke points along the approach.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Disable the enemy transmitter array and extract via Eagle-6 on the summit.' },
    ],
    activationLine: 'You are on the ridge. Watch elevated positions for sniper glints.',
    objectiveUpdatedLine: 'Transmitter coordinates locked onto your minimap. Move out.',
    extractionReadyLine: 'Array offline. Eagle-6 is orbiting the summit pad for immediate pickup.',
    extractionCompleteLine: 'Extraction complete. Clearing mountain airspace now.',
    lowHealthLine: 'Viper One, seek hard rock cover and treat your injuries.',
    reinforcementLine: 'Hostile response team climbing the ridge road behind you.',
    patrolWarningLine: 'Enemy sniper team scanning the canyon trail ahead.',
    statusReportLine: 'Relay signal strength declining. Proceed directly to the primary mast.',
  },
  4: {
    missionId: 4,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'Desert Air Insertion · Military LZ',
    extractionMethod: 'helicopter',
    extractionLabel: 'Dust-Off Helipad · East Dunes',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Strike Operator (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Mission Command', status: 'READY' },
      { callsign: 'DUNE-4', role: 'Medevac / Extract', status: 'STANDBY' },
    ],
    enemyIntel: 'Armored desert compound backed by heavy troopers and mobile vehicle patrols.',
    enemyRoles: ['Heavy Soldier', 'Assault Soldier', 'Sniper'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, satellite imagery confirms hostile staging inside the desert sector.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Neutralize their supply infrastructure before convoys disperse east.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Push to the deployment marker in the wadi to initiate the strike.' },
    ],
    activationLine: 'Operation active. Desert wind will mask distant gunfire — stay alert.',
    objectiveUpdatedLine: 'Target assets highlighted. Approach with grenades for entrenched heavies.',
    extractionReadyLine: 'Primary targets eliminated. Dune-4 is on final approach to extraction.',
    extractionCompleteLine: 'Viper One aboard Dune-4. Returning to Command HQ.',
    lowHealthLine: 'Heat and heavy fire — get behind sandstone cover and heal immediately.',
    reinforcementLine: 'Convoy dust plume spotted heading toward the compound.',
    patrolWarningLine: 'Armored patrol sweeping the open courtyard ahead.',
    statusReportLine: 'Command tracking reduced hostile convoy movement. Finish the sector.',
  },
  5: {
    missionId: 5,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'Exterior Airlift · Underground Gate LZ',
    extractionMethod: 'helicopter',
    extractionLabel: 'Surface Extraction Pad',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Infiltration Specialist (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Mission Command', status: 'READY' },
      { callsign: 'SPECTER-2', role: 'Signals Intercept', status: 'OVERWATCH' },
    ],
    enemyIntel: 'Fortified mountain black-site surface compound guarding reinforced bunker vault gates and exterior cooling silos.',
    enemyRoles: ['Assault Soldier', 'Heavy Soldier', 'Guard'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, you have reached the Iron Gate surface compound high in the ridge.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Mountain acoustics carry gunfire across the basin — expect rapid enemy squad response.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Override the surface vault terminals and reach the ridge extraction pad.' },
    ],
    activationLine: 'Signals clear. You are inside the black-site outer yard. Good hunting.',
    objectiveUpdatedLine: 'Compound server substations flagged on your tactical radar.',
    extractionReadyLine: 'Security neutralized. Move to the eastern extraction pad immediately.',
    extractionCompleteLine: 'Viper One cleared the Iron Gate compound. Returning to Command.',
    lowHealthLine: 'Critical hit detected. Break line of sight behind cooling silos and heal.',
    reinforcementLine: 'Bunker blast gates cycling — security reinforcements incoming.',
    patrolWarningLine: 'Heavy trooper stationed near the main blast gate apron.',
    statusReportLine: 'Compound floodlights active. Follow the marked minimap route.',
  },
  6: {
    missionId: 6,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'Snowstorm Insertion · South Basin',
    extractionMethod: 'helicopter',
    extractionLabel: 'Glacier Pad Extraction',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Arctic Operator (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Mission Command', status: 'READY' },
      { callsign: 'FROST-1', role: 'Arctic Air Wing', status: 'STANDBY' },
    ],
    enemyIntel: 'Frozen outpost fortified with thermal-gear patrols and elevated watchtowers.',
    enemyRoles: ['Sniper', 'Recon Soldier', 'Heavy Soldier'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, visibility is low across the arctic outpost.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Use blizzard cover to close distance and secure the station intelligence.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Frost-1 stands ready once the objective is confirmed.' },
    ],
    activationLine: 'Arctic operation active. Blizzard reduces hostile sight range — exploit it.',
    objectiveUpdatedLine: 'Outpost comms building marked on your minimap.',
    extractionReadyLine: 'Frost-1 inbound through the squall. Reach the glacier pad now.',
    extractionCompleteLine: 'Viper One extracted cleanly from the arctic sector.',
    lowHealthLine: 'Viper One, you are bleeding in sub-zero conditions. Use a medkit behind cover.',
    reinforcementLine: 'Hostile snowcat team dispatched from the ridge gate.',
    patrolWarningLine: 'Patrol scouts crossing the snowdrift ahead.',
    statusReportLine: 'Frost-1 holding pattern just outside radar range.',
  },
  7: {
    missionId: 7,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'Night Searchlight Insertion · City LZ',
    extractionMethod: 'helicopter',
    extractionLabel: 'Plaza Helipad Extraction',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Urban Lead (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Mission Command', status: 'READY' },
      { callsign: 'KNIGHT-5', role: 'City Extraction', status: 'OVERWATCH' },
    ],
    enemyIntel: 'Flooded urban streets bordered by sealed multi-storey buildings, flanking alleys, and elevated snipers.',
    enemyRoles: ['Assault Soldier', 'Sniper', 'Recon Soldier', 'Commander'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, hostile cells have locked down the downtown sector.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Watch street intersections, alleys, and balconies. Squads will attempt to flank your last known position.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Execute the urban sweep and proceed to extraction.' },
    ],
    activationLine: 'Urban sector live. Use side alleys, parked wrecks, and barricades to break sightlines.',
    objectiveUpdatedLine: 'Primary urban target marked. Coordinate movement with radar sweeps.',
    extractionReadyLine: 'City sector secured. Knight-5 is descending to the plaza LZ.',
    extractionCompleteLine: 'Viper One onboard Knight-5. Evacuating urban airspace.',
    lowHealthLine: 'Fall back behind hard street cover and deploy your medical kit.',
    reinforcementLine: 'Warning — hostile units moving out from the side streets.',
    patrolWarningLine: 'Squad coordination detected over enemy radio nearby.',
    statusReportLine: 'Urban perimeter under surveillance. Continue advancing to objective.',
  },
  8: {
    missionId: 8,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'Coastal Air Insertion · Pier 04 Pad',
    extractionMethod: 'helicopter',
    extractionLabel: 'Dockside Extraction · North Pier',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Maritime Lead (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Mission Command', status: 'READY' },
      { callsign: 'TRIDENT-2', role: 'Coastal Patrol Craft', status: 'STANDBY' },
    ],
    enemyIntel: 'Rain-soaked shipping port packed with container corridors and crane snipers.',
    enemyRoles: ['Assault Soldier', 'Heavy Soldier', 'Sniper'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, Trident-2 has dropped you near the container docks.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Hostile shipments are being staged along Pier 04 under heavy rain.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Sabotage the port network and return to the north dock for extraction.' },
    ],
    activationLine: 'Operation live on Pier 04. Rain masks your footsteps — push decisively.',
    objectiveUpdatedLine: 'Container yard targets confirmed on your tactical map.',
    extractionReadyLine: 'Port targets neutralized. Trident-2 approaching the north pier.',
    extractionCompleteLine: 'Viper One aboard Trident-2. Returning to Command.',
    lowHealthLine: 'Viper One, duck behind steel containers and apply first aid.',
    reinforcementLine: 'Hostile squad deploying from the warehouse loading road.',
    patrolWarningLine: 'Watch elevated crane angles over the main shipping lane.',
    statusReportLine: 'Trident-2 standing by offshore for your extraction beacon.',
  },
  9: {
    missionId: 9,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'Tactical Air Insertion · HQ Outer LZ',
    extractionMethod: 'helicopter',
    extractionLabel: 'Courtyard Airlift · HQ Pad',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Shadow Operator (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Mission Command', status: 'READY' },
      { callsign: 'ATLAS-7', role: 'Heavy Airlift', status: 'STANDBY' },
    ],
    enemyIntel: 'Heavily defended enemy command headquarters with coordinated radio officers.',
    enemyRoles: ['Commander', 'Heavy Soldier', 'Assault Soldier', 'Sniper'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, this is high-priority intelligence recovery inside enemy HQ.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Enemy officers actively coordinate squads across the courtyard. Cut them down fast.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Move to the breach point to activate the mission.' },
    ],
    activationLine: 'Inside the HQ outer ring. Expect coordinated enemy flank maneuvers.',
    objectiveUpdatedLine: 'Command vault terminal coordinates transmitted to your HUD.',
    extractionReadyLine: 'Intel secured. Atlas-7 cleared to land at the courtyard pad.',
    extractionCompleteLine: 'Viper One out of enemy HQ. Preparing final assault dossier.',
    lowHealthLine: 'Viper One, heavy resistance detected. Stabilize health behind solid masonry.',
    reinforcementLine: 'HQ alarm active — elite security teams responding.',
    patrolWarningLine: 'Enemy commander radio traffic spiking near the hall.',
    statusReportLine: 'One step from the final stronghold, Viper One. Complete the sweep.',
  },
  10: {
    missionId: 10,
    deploymentMethod: 'helicopter',
    deploymentLabel: 'Final Assault · Fortress South Wall',
    extractionMethod: 'helicopter',
    extractionLabel: 'Grand Extraction · Summit Helipad',
    assignedSquad: [
      { callsign: 'VIPER-1', role: 'Spearhead Lead (You)', status: 'READY' },
      { callsign: 'VIPER-LEAD', role: 'Strategic Command', status: 'READY' },
      { callsign: 'VALKYRIE-1', role: 'Assault Extraction', status: 'OVERWATCH' },
    ],
    enemyIntel: 'Commander Vex and his elite Blackrock Fortress guard unit.',
    enemyRoles: ['Commander', 'Heavy Soldier', 'Sniper', 'Assault Soldier'],
    briefingLines: [
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Viper One, this is the final operation. Blackrock Fortress stands ahead.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Commander Vex has barricaded the inner keep with his best armored guards.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'Eliminate Vex, dismantle the stronghold, and extract on Valkyrie-1.' },
      { speaker: 'COMMAND', callsign: 'COMMAND', text: 'History depends on this run. Good luck, soldier.' },
    ],
    activationLine: 'Final assault authorized. Break Blackrock Fortress and terminate Commander Vex.',
    objectiveUpdatedLine: 'Fortress objectives online. Expect heavy coordinated resistance.',
    extractionReadyLine: 'Commander Vex is down! Valkyrie-1 is inbound to the summit helipad. Move now!',
    extractionCompleteLine: 'Operation successful. Campaign complete. Welcome home, Viper One.',
    lowHealthLine: 'Hold the line, Viper One — heal behind fortress pillars and stay alive!',
    reinforcementLine: 'Fortress reserve guards mobilizing from the inner compound!',
    patrolWarningLine: 'Vex is directing squads via encrypted radio. Watch your flanks.',
    statusReportLine: 'Finish Vex and secure extraction. All of Command is monitoring this channel.',
  },
};

export function getMissionOperation(missionId: number): MissionOperationProfile {
  return MISSION_OPERATIONS[missionId] ?? MISSION_OPERATIONS[1];
}
