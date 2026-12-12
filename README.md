# Tornado Storms - Bedrock Tornado Add-on

Tornado Storms is a Minecraft Bedrock Edition add-on that brings dynamic tornado weather to your worlds, combining automatic storm watching with a full Fujita scale system. During thunderstorms, tornadoes can touch down near players with weighted intensities from F0 to F5, pulling in and swirling mobs and players with a suction vortex, destroying blocks at F2 and above, and warning everyone nearby with action bar alerts, chat warnings and a periodic siren sound. Everything is script-driven using only the stable Script API, so no resource pack or experimental toggles are needed.

## Install

1. Get the `.mcaddon` file (download it from the releases page or build the pack folder yourself).
2. Open the file on any device running Minecraft Bedrock Edition. Minecraft imports the behavior pack automatically.
3. Create or edit a world and enable the **Tornado Storms BP** behavior pack in the world settings.
4. No resource pack is required - the tornado is fully script-driven, so there are no textures or experimental toggles to enable.

## Use

Automatic spawning:

1. Play in the Overworld during a thunderstorm.
2. When lightning strikes, there is a chance (default 35%) a tornado will arm and touch down after a short delay near a random player.
3. Watch for the chat warning and listen for the siren; the action bar shows live distance while you are near.

Chat commands (available to all players, no cheats needed):

- `.tornado spawn [0-5] [x z]` - spawn a tornado of the given intensity at your location (or ~40 blocks away if no coordinates are given), or at specific x/z coordinates.
- `.tornado kill` - dissipate all active tornadoes.
- `.tornado status` - list all active tornadoes with intensity, position, remaining time and distance.
- `.tornado help` - show the command list.

Tuning:

- All timings, suction strength, break radius, siren sound and the chat prefix are in `TornadoStorms_BP/scripts/config.js`, along with the Fujita scale durations. Edit the file to adjust behavior to your world.

Notes:

- Block destruction (F2 and stronger) uses `setblock ... air destroy`, so broken blocks drop as items. Bedrock, obsidian, barrier and end portal frames are never destroyed.
- The siren uses the vanilla wither spawn sound at low pitch; no custom audio files are included.
- Automatic spawning is capped at 3 simultaneous tornadoes (configurable).

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/c3eca746-f852-4e4b-9d04-2dcfdd5f7095?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=c3eca746-f852-4e4b-9d04-2dcfdd5f7095
