# Raat 2 Baje: Hostel Horror (Roblox Studio)

**Raat 2 Baje** is a 1st-person 3D Indian hostel survival horror game built in **Roblox Studio**, featuring **Solo (Private Server)** and **Multiplayer** modes, a `PathfindingService` **Night Warden AI** that auto-opens closed doors and chases fairly, **Steel Almirah** hiding spots, **Phone Flashlight** battery survival with walk-bob & dynamic heartbeat BPM, **Night Canteen (`₹`)** upgrades, and **Robux monetization** (`MarketplaceService`).

## Project Structure

- `roblox-studio/raat-2-baje/ServerScriptService/GameManager.server.lua` — Fast respawn (`1.5s`), safe cloud saves (`DataStoreService`), `CollectionService` handlers for swinging doors, hiding almirahs, bobbing Fuse Keys & cash notes, spinning ceiling fan, flickering tubelights, storm lightning, Solo/Multiplayer modes, Night Canteen (`₹`), and Robux monetization.
- `roblox-studio/raat-2-baje/ServerScriptService/WardenAI.server.lua` — Async `PathfindingService` + raycast line-of-sight AI (`PATROL 7.5` / `CHASE 12.8` vs Player `14.5` walk / `22` sprint), respects Safe Room 100 & hiding almirahs, auto-opens closed doors, procedural stride & flickering hurricane lantern.
- `roblox-studio/raat-2-baje/StarterPlayer/StarterPlayerScripts/FlashlightAndHUD.client.lua` — Roblox Audio API ambience (`AudioPlayer` → `Wire` → `AudioDeviceOutput`), clean modal mouse-unlocking, 1st-person camera walk-bob, sprint FOV punch, radial red terror vignette & live BPM readout, almirah vent-slats overlay, mobile Sprint toggle, and Canteen/Robux Shop UI.
- `roblox-studio/raat-2-baje/SETUP.md` — Step-by-step Roblox Studio setup & publishing guide.

## License

**Proprietary — All Rights Reserved.**  
Copyright © 2026 Pratyush Yadav. See [LICENSE](./LICENSE) for full terms.
