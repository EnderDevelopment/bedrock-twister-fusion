import { world, system } from "@minecraft/server";
import { CONFIG, FUJITA } from "./config.js";

/** @type {Array<{id:number, dim:Dimension, x:number, z:number, y:number, level:number,
 *                ticksLeft:number, dirAngle:number, sirenTimer:number, breakTimer:number}>} */
const tornadoes = [];
let nextId = 1;
let stormWatchArmed = false;

function chat(text) {
  world.sendMessage(CONFIG.chatPrefix + text);
}

function randomIntLevel() {
  // Weighted: weaker tornadoes are more common
  const roll = Math.random();
  if (roll < 0.35) return 0;
  if (roll < 0.60) return 1;
  if (roll < 0.78) return 2;
  if (roll < 0.92) return 3;
  if (roll < 0.98) return 4;
  return 5;
}

function nearestPlayerPos(dim) {
  const players = world.getAllPlayers().filter((p) => p.dimension.id === dim.id);
  if (players.length === 0) return undefined;
  const p = players[Math.floor(Math.random() * players.length)];
  const loc = p.location;
  return { x: loc.x, y: loc.y, z: loc.z };
}

// ---- Spawning ----

function spawnTornado(dim, cx, cz, level, announce = true) {
  if (tornadoes.length >= CONFIG.maxTornadoes) {
    chat("A tornado is already active - refusing to spawn another.");
    return undefined;
  }
  const f = FUJITA["f" + level];
  if (!f) return undefined;
  const t = {
    id: nextId++,
    dim,
    x: cx,
    z: cz,
    y: dim.heightRange.min,
    level,
    ticksLeft: f.duration,
    dirAngle: Math.random() * Math.PI * 2,
    sirenTimer: 0,
    breakTimer: 0
  };
  tornadoes.push(t);
  if (announce) {
    chat("§e" + f.label + "§f has touched down! Take shelter immediately!");
  }
  return t;
}

function commandSpawnTornado(origin, args) {
  const dim = origin.dimension;
  const loc = origin.location;
  let level = args[0] !== undefined ? parseInt(args[0], 10) : randomIntLevel();
  if (isNaN(level) || level < 0 || level > 5) level = randomIntLevel();
  let cx = loc.x;
  let cz = loc.z;
  if (args[1] !== undefined && args[2] !== undefined) {
    cx = parseFloat(args[1]);
    cz = parseFloat(args[2]);
    if (isNaN(cx) || isNaN(cz)) {
      chat("Usage: scriptevent tornado:spawn [0-5] [x z]");
      return;
    }
  } else {
    // Spawn a short distance away so it does not drop on the player
    const angle = Math.random() * Math.PI * 2;
    cx += Math.cos(angle) * 40;
    cz += Math.sin(angle) * 40;
  }
  const t = spawnTornado(dim, cx, cz, level, false);
  if (t) chat("Spawned §e" + FUJITA["f" + t.level].label + "§f at §7" + Math.floor(t.x) + ", " + Math.floor(t.z));
}

function commandKillTornado() {
  if (tornadoes.length === 0) {
    chat("No tornadoes are active.");
    return;
  }
  const count = tornadoes.length;
  tornadoes.length = 0;
  chat("Dissipated " + count + " active tornado" + (count === 1 ? "" : "es") + ".");
}

function commandStatus() {
  if (tornadoes.length === 0) {
    chat("No tornadoes are active. Skies are clear.");
    return;
  }
  for (const t of tornadoes) {
    const dist = nearestPlayerDist(t);
    chat(FUJITA["f" + t.level].label + " at §7" + Math.floor(t.x) + ", " + Math.floor(t.z) +
      "§f - " + Math.ceil(t.ticksLeft / 20) + "s left" + (dist !== undefined ? ", " + Math.floor(dist) + " blocks away" : ""));
  }
}

function nearestPlayerDist(t) {
  let best;
  for (const p of world.getAllPlayers()) {
    if (p.dimension.id !== t.dim.id) continue;
    const dx = p.location.x - t.x;
    const dz = p.location.z - t.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (best === undefined || d < best) best = d;
  }
  return best;
}

function onLightningSpawn(ev) {
  const entity = ev.entity;
  if (!entity || entity.typeId !== "minecraft:lightning_bolt") return;
  if (stormWatchArmed) return;
  stormWatchArmed = true;
  // A strike arms the watch for a while; a tornado may touch down near it
  system.runTimeout(() => {
    stormWatchArmed = false;
    if (Math.random() >= CONFIG.autoSpawnChance) return;
    if (tornadoes.length >= CONFIG.maxTornadoes) return;
    const dim = entity.dimension;
    if (dim.id !== "minecraft:overworld") return;
    const pos = nearestPlayerPos(dim);
    const cx = pos ? pos.x + (Math.random() - 0.5) * 120 : entity.location.x;
    const cz = pos ? pos.z + (Math.random() - 0.5) * 120 : entity.location.z;
    spawnTornado(dim, cx, cz, randomIntLevel());
  }, CONFIG.autoSpawnDelay);
}

// ---- Per-tick tornado behaviour ----

function pullEntity(t, entity, dx, dz, dist, radius, strength) {
  if (dist > radius || dist < 0.01) return;
  const falloff = 1 - dist / radius;
  // Orbit swirl plus inward pull, stronger closer to the core
  const nx = dx / dist;
  const nz = dz / dist;
  const swirlX = -nz * strength * 1.6 * falloff;
  const swirlZ = nx * strength * 1.6 * falloff;
  const pullX = -nx * strength * falloff;
  const pullZ = -nz * strength * falloff;
  entity.applyKnockback({ x: pullX + swirlX, z: pullZ + swirlZ }, 0.35 * falloff);
}

function damageCore(t, entity, dist) {
  if (dist > CONFIG.coreRadius) return;
  entity.applyDamage(CONFIG.coreDamageBase + t.level * 2);
}

function processEntities(t) {
  const radius = CONFIG.suctionRadiusBase + t.level * 4;
  const strength = CONFIG.suctionStrengthBase + t.level * 0.02;
  for (const entity of t.dim.getEntities()) {
    if (entity.typeId === "minecraft:player") continue;
    const loc = entity.location;
    const dx = t.x - loc.x;
    const dz = t.z - loc.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    pullEntity(t, entity, dx, dz, dist, radius, strength);
    damageCore(t, entity, dist);
  }
  for (const player of world.getAllPlayers()) {
    if (player.dimension.id !== t.dim.id) continue;
    const loc = player.location;
    const dx = t.x - loc.x;
    const dz = t.z - loc.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    // Players are pulled but never damaged inside the core
    pullEntity(t, player, dx, dz, dist, radius, strength);
    if (dist < radius + 32) {
      player.onScreenDisplay.setActionBar(
        "§c⚠ Tornado " + Math.floor(dist) + " blocks away §7(" + FUJITA["f" + t.level].label.split(" - ")[0] + ")"
      );
    }
  }
}

function destroyBlocks(t) {
  if (t.level < 2) return;
  const interval = Math.max(4, CONFIG.breakIntervalBase - t.level * 2);
  t.breakTimer++;
  if (t.breakTimer < interval) return;
  t.breakTimer = 0;
  const r = CONFIG.breakRadiusBase + Math.floor(t.level / 2);
  const baseX = Math.floor(t.x);
  const baseZ = Math.floor(t.z);
  for (let y = Math.floor(t.y) ; y < Math.floor(t.y) + CONFIG.breakHeight; y++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (dx * dx + dz * dz > r * r) continue;
        const block = t.dim.getBlock({ x: baseX + dx, y, z: baseZ + dz });
        if (!block || block.isAir || block.isLiquid) continue;
        const id = block.typeId;
        if (id === "minecraft:bedrock" || id === "minecraft:obsidian" ||
            id === "minecraft:end_portal_frame" || id === "minecraft:barrier") continue;
        try {
          block.dimension.runCommand("setblock " + (baseX + dx) + " " + y + " " + (baseZ + dz) + " air destroy");
        } catch { /* unbreakable or unloaded block */ }
      }
    }
  }
}

function moveTornado(t) {
  // Gentle wandering: slowly rotate heading
  t.dirAngle += (Math.random() - 0.5) * CONFIG.wanderTurnSpeed;
  t.x += Math.cos(t.dirAngle) * CONFIG.moveSpeed;
  t.z += Math.sin(t.dirAngle) * CONFIG.moveSpeed;
  // Keep near surface height
  try {
    const block = t.dim.getTopmostBlock({ x: Math.floor(t.x), z: Math.floor(t.z) });
    if (block) t.y = block.location.y;
  } catch { /* unloaded chunk - keep last height */ }
}

function tickTornadoes() {
  for (let i = tornadoes.length - 1; i >= 0; i--) {
    const t = tornadoes[i];
    t.ticksLeft--;
    moveTornado(t);
    processEntities(t);
    destroyBlocks(t);

    // Periodic siren warning when a player is nearby
    t.sirenTimer++;
    if (t.sirenTimer >= CONFIG.sirenInterval) {
      t.sirenTimer = 0;
      const dist = nearestPlayerDist(t);
      if (dist !== undefined && dist < 96) {
        t.dim.playSound(CONFIG.sirenSound, { x: t.x, y: t.y, z: t.z },
          { volume: 1, pitch: 0.7 });
        chat("§c⚠ TORNADO WARNING §f- " + FUJITA["f" + t.level].label +
          " §7" + Math.floor(dist) + " blocks away, heading " + headingName(t.dirAngle));
      }
    }

    if (t.ticksLeft <= 0) {
      tornadoes.splice(i, 1);
      chat("The tornado has dissipated.");
    }
  }
}

function headingName(angle) {
  const deg = ((angle * 180 / Math.PI) % 360 + 360) % 360;
  const names = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
  return names[Math.round(deg / 45) % 8];
}

// ---- Chat commands ----

function onChat(e) {
  const msg = e.message.trim().toLowerCase();
  const sender = e.sender;
  if (msg === ".tornado spawn") {
    e.cancel = true;
    system.run(() => commandSpawnTornado(sender, []));
  } else if (msg.startsWith(".tornado spawn ")) {
    e.cancel = true;
    system.run(() => commandSpawnTornado(sender, msg.slice(".tornado spawn ".length).split(/\s+/)));
  } else if (msg === ".tornado kill") {
    e.cancel = true;
    system.run(() => commandKillTornado());
  } else if (msg === ".tornado status") {
    e.cancel = true;
    system.run(() => commandStatus());
  } else if (msg === ".tornado help") {
    e.cancel = true;
    system.run(() => chat("Commands: .tornado spawn [0-5] [x z], .tornado kill, .tornado status"));
  }
}

// ---- Main loop ----

world.beforeEvents.chatSend.subscribe(onChat);

system.runInterval(() => {
  tickTornadoes();
}, 3);

world.afterEvents.entitySpawn.subscribe(onLightningSpawn);

world.afterEvents.worldLoad.subscribe(() => {
  chat("Tornado Storms loaded. Type §e.tornado help§f for commands.");
});
