export const LOG_DEFS = {
  log_ares: {
    id: 'log_ares',
    order: 1,
    title: 'AUDIO LOG 01 — GENESIS',
    speaker: 'Dr. Aris Vale // Chief Xenobiologist, Ares-7',
    place: 'Ares Research Station 7',
    text: "Sol 14. The core sample from Borehole Seven is not dead. Under the ice it slept for a million years, and the moment we warmed it, it began to divide. We classified it as a mineral. It was an egg.",
  },
  log_cinder: {
    id: 'log_cinder',
    order: 2,
    title: 'AUDIO LOG 02 — THE WATER REMEMBERS',
    speaker: 'M. Okafor // Life Support, Cinderfall',
    place: 'Cinderfall Colony',
    text: "The vents started humming three nights ago. Then the reclaimers clogged with chitin. They came up through the water lines. Twelve habitats, sealed one by one. If you can hear this, do not drink from the colony taps.",
  },
  log_mine: {
    id: 'log_mine',
    order: 3,
    title: 'AUDIO LOG 03 — WHAT THE DRILL WOKE',
    speaker: 'Foreman R. Kade // Red Basin Mining',
    place: 'Red Basin Mining Outpost',
    text: "We broke into a hollow at four hundred meters. The shaft floor was moving. Kade out. The nest goes down for kilometers, and something big is laying eggs in the dark. We sealed the lift. It didn't matter.",
  },
  log_wreck: {
    id: 'log_wreck',
    order: 4,
    title: 'AUDIO LOG 04 — FLIGHT OF THE VIGILANT',
    speaker: 'Lt. S. Ibarra // UES Vigilant',
    place: 'UES Vigilant Wreckage',
    text: "The colony uplink went dark at 0300. Command ordered containment. We never got to orbit. They came out of the dust and took the engines. They don't hunt by sight. They feel the reactor hum.",
  },
  log_echo: {
    id: 'log_echo',
    order: 5,
    title: 'AUDIO LOG 05 — THE SIGNAL BELOW',
    speaker: 'Operator J. Ren // Relay Echo-7',
    place: 'Echo-7 Relay & Basalt Cave',
    text: "Echo-7 is picking up a low-frequency pulse from under the basin. Not a distress call. A countdown. Every pulse wakes another clutch. Find the Queen before the whole frontier answers.",
  },
  log_cobalt: {
    id: 'log_cobalt',
    order: 6,
    title: 'AUDIO LOG 06 — COBALT-9',
    speaker: 'Hazmat Lead P. Sato // Exclusion Zone',
    place: 'Cobalt-9 Exclusion Zone',
    text: "Radiation should have sterilised this valley. Instead their shells drink it. We watched a scavenger molt into something armored in under an hour. Burn this place from orbit. Nothing here is salvage.",
  },
  log_hive: {
    id: 'log_hive',
    order: 7,
    title: 'AUDIO LOG 07 — THE QUEEN',
    speaker: 'Dr. Aris Vale // Final Entry',
    place: 'The Deep Hive',
    text: "If you've come this far, you've seen the pulse network. The Queen is the transmitter. Kill her, and every clutch on Mars goes silent. I'm sorry we woke her. Finish it.",
  },
};

export const LOG_ORDER = ['log_ares', 'log_cinder', 'log_mine', 'log_wreck', 'log_echo', 'log_cobalt', 'log_hive'];

export const TERMINAL_TRANSMISSION = {
  title: 'ARES-7 CENTRAL UPLINK — RECOVERED TRANSMISSION',
  speaker: 'Ares-7 Automated Relay // Sol 47',
  text: "Uplink restored. Three encrypted data cores are still broadcasting: Cinderfall Colony, Red Basin Mining, and the wreck of UES Vigilant. Recover all three. Their telemetry points to a nest beneath the basin. Priority one: terminate the Queen.",
};

export const LOGS_BY_PLACE = {
  log_ares: { lx: -6.4, ly: 1.0, lz: -2.8 },
  log_cinder: { lx: 0, ly: 0, lz: 0 },
};

export const ITEM_DEFS = {
  medkit: { name: 'MED-GEL', desc: 'Stops bleeding. Restores 45 health.', key: 'Q', color: '#57f0b0' },
  ration: { name: 'RATION PACK', desc: 'High-calorie colony ration. Restores 38 hunger.', key: 'X', color: '#ffb04a' },
  water: { name: 'WATER CELL', desc: 'Sealed potable water. Restores 45 thirst.', key: 'C', color: '#55cfff' },
  o2cell: { name: 'O2 CELL', desc: 'Emergency oxygen charge. Restores 45 oxygen.', key: 'V', color: '#9fdcff' },
  repairkit: { name: 'REPAIR KIT', desc: 'Restores 45 durability to the equipped weapon.', key: '', color: '#ffd15c' },
  radflush: { name: 'RAD FLUSH', desc: 'Clears 60 radiation and steadies the blood.', key: '', color: '#b8ff5a' },
};

export const RESOURCE_DEFS = {
  scrap: { name: 'SCRAP METAL', color: '#b8a48f' },
  electronics: { name: 'ELECTRONICS', color: '#5fe4ff' },
  chemicals: { name: 'CHEMICALS', color: '#ffcf5a' },
  fiber: { name: 'FIBER WEAVE', color: '#f0d8b0' },
  biomatter: { name: 'BIOMATTER', color: '#a8e05a' },
};

export const RECIPES = [
  { id: 'ammo_rifle', name: 'LIGHT RIFLE ROUNDS ×12', out: '12 rounds', cost: { scrap: 2, chemicals: 1 } },
  { id: 'ammo_pistol', name: 'PISTOL ROUNDS ×10', out: '10 rounds', cost: { scrap: 1, chemicals: 1 } },
  { id: 'ammo_shotgun', name: 'SHOTGUN SHELLS ×6', out: '6 shells', cost: { scrap: 2, chemicals: 1, biomatter: 1 } },
  { id: 'medkit', name: 'MED-GEL APPLICATOR', out: '+1 medkit', cost: { fiber: 2, chemicals: 1 } },
  { id: 'o2cell', name: 'EMERGENCY O2 CELL', out: '+1 O2 cell', cost: { electronics: 1, chemicals: 2 } },
  { id: 'repairkit', name: 'WEAPON REPAIR KIT', out: '+1 repair kit', cost: { scrap: 2, electronics: 1 } },
  { id: 'radflush', name: 'RAD FLUSH', out: '+1 rad flush', cost: { chemicals: 2, fiber: 1 } },
];

export const WEAPON_DEFS = [
  { id: 'rifle', name: 'M7 RANGER CARBINE', cls: 'ASSAULT RIFLE', ammo: 'rifle', magSize: 30, reserveMax: 240, damage: 26, fireRate: 9.5, auto: true, reload: 1.55, durabilityLoss: 0.42, spread: 0.011, pellets: 1, recoil: 0.015 },
  { id: 'pistol', name: 'VK-9 SIDEARM', cls: 'PISTOL', ammo: 'pistol', magSize: 12, reserveMax: 120, damage: 32, fireRate: 4.2, auto: false, reload: 1.15, durabilityLoss: 0.3, spread: 0.014, pellets: 1, recoil: 0.022 },
  { id: 'shotgun', name: 'BREACHER-12', cls: 'COMBAT SHOTGUN', ammo: 'shell', magSize: 6, reserveMax: 48, damage: 15, fireRate: 1.35, auto: false, reload: 2.0, durabilityLoss: 0.9, spread: 0.055, pellets: 8, recoil: 0.05 },
  { id: 'melee', name: 'KINETIC PIKE', cls: 'IMPROVISED MELEE', ammo: null, magSize: 0, reserveMax: 0, damage: 48, fireRate: 1.55, auto: false, reload: 0, durabilityLoss: 1.3, spread: 0, pellets: 1, recoil: 0.03 },
];

export const ENEMY_INFO = {
  scavenger: { name: 'SCAVENGER ROACH', sub: 'Fast · Aggressive swarm hunter' },
  stalker: { name: 'STALKER', sub: 'Ambush predator · Hunts in darkness' },
  armored: { name: 'ARMORED ROACH', sub: 'Heavy carapace · Charges and slams' },
  spitter: { name: 'SPITTER', sub: 'Ranged acid artillery' },
  queen: { name: 'QUEEN ROACH', sub: 'Apex organism · Transmits the swarm signal' },
};
