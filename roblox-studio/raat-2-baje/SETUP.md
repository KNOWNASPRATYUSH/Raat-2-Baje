# Raat 2 Baje: Hostel Horror — Roblox Studio Setup Guide

## 1. Map & Studio Place
The **Block-C Hostel** 3D map (`workspace.HostelMap`) is built directly in **Roblox Studio Edit mode**, including:
- **Room 100 (Safe Zone Lobby):** Warm ceiling bulb, bunk bed, study desk & lamp, hostel notice board, 1998 fire poster, spinning ceiling fan, and `SpawnLocation`.
- **Rooms 101–104 (Room 102 is burned 1998 theme):** Swinging doors (`HostelDoor`), steel hiding almirahs (`HidingLocker`), bunk beds, study desks with grounded chairs, barred rain windows, and glowing Fuse Key pedestals.
- **Corridor & Rooftop Exit:** Flickering tubelights, wet monsoon puddles, `Thanda Paani` water cooler, `Night Canteen` vending machine, and the East **Rooftop Escape Gate** with 3 live `FuseSocket` indicator lights (Red → Green).
- **Articulated Warden NPC:** Peaked guard cap, gaunt ash-grey head, sunken crimson ember eyes, tattered trench coat, and swaying flickering hurricane lantern.

> **Important:** Save and publish your place (**File → Publish to Roblox As...**) to keep the Edit-mode map and enable `DataStoreService` cloud saves and `MarketplaceService` Robux products.

## 2. Active Scripts
1. **ServerScriptService**
   - `GameManager` (`Script`) — paste [GameManager.server.lua](./ServerScriptService/GameManager.server.lua)
   - `WardenAI` (`Script`) — paste [WardenAI.server.lua](./ServerScriptService/WardenAI.server.lua)
2. **StarterPlayer → StarterPlayerScripts**
   - `FlashlightAndHUD` (`LocalScript`) — paste [FlashlightAndHUD.client.lua](./StarterPlayer/StarterPlayerScripts/FlashlightAndHUD.client.lua)

*(Legacy `HostelBuilder.server.lua` has been removed because the detailed hostel map now lives directly in `workspace.HostelMap`.)*

## 3. Enable Cloud Save & Monetization (Robux)
1. Click **File → Publish to Roblox As...** to publish your game.
2. Go to **Home → Game Settings → Security** → enable **Enable Studio Access to API Services** (for `DataStoreService`).
3. On `create.roblox.com` → your game → **Monetization**:
   - Create **4 Developer Products** (`+₹2,500 Cash`, `Skip Room / +1 Fuse Key`, `Emergency Revive`, `Battery + 30s Chai Pack`).
   - Create **2 GamePasses** (`2x Cash + Infinite Flashlight`, `Warden Radar VIP`).
   - Copy their IDs into `PRODUCT_IDS` and `GAMEPASS_IDS` at the top of `GameManager.server.lua`.

## 4. Controls
- **`W A S D` / Touch Joystick:** Walk
- **`Shift` / Mobile Sprint Button:** Sprint (uses stamina)
- **`F` / Torch Button:** Toggle Phone Flashlight
- **`E` / Tap Prompt:** Open Doors, Hide/Exit Steel Almirahs, Grab Fuse Keys, Use Night Canteen, Unlock Rooftop Exit
- **`V` / POV Button:** Switch 1st-Person POV ↔ 3rd-Person
