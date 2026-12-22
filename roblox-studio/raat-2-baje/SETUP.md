# Raat 2 Baje: Hostel Horror — Roblox Studio Setup Guide

## 1. Create a New Baseplate in Roblox Studio
1. Open **Roblox Studio** → click **New** → **Baseplate**.
2. Delete the default `Baseplate` inside `Workspace` (the script builds the full 3D Hostel automatically).

## 2. Add the 3 Scripts
1. In **Explorer** → **ServerScriptService**:
   - Right-click → **Insert Object** → **Script** → rename to `GameManager` → paste contents of [GameManager.server.lua](./ServerScriptService/GameManager.server.lua).
   - Right-click → **Insert Object** → **Script** → rename to `HostelBuilder` → paste contents of [HostelBuilder.server.lua](./ServerScriptService/HostelBuilder.server.lua).
2. In **Explorer** → **StarterPlayer** → **StarterPlayerScripts**:
   - Right-click → **Insert Object** → **LocalScript** → rename to `FlashlightAndHUD` → paste contents of [FlashlightAndHUD.client.lua](./StarterPlayer/StarterPlayerScripts/FlashlightAndHUD.client.lua).

## 3. Enable Cloud Save & Monetization (Robux)
1. Click **File → Publish to Roblox As...** to publish your game.
2. Go to **Home → Game Settings → Security** → enable **Enable Studio Access to API Services** (for `DataStoreService`).
3. On `create.roblox.com` → your game → **Monetization**:
   - Create **4 Developer Products** (`+₹2,500 Cash`, `Skip Puzzle / +1 Fuse Key`, `Emergency Revive`, `Battery + Speed Pack`).
   - Create **2 GamePasses** (`2x Cash + Infinite Flashlight`, `Warden Radar VIP`).
   - Copy their IDs into `PRODUCT_IDS` and `GAMEPASS_IDS` at the top of `GameManager.server.lua`.

## 4. Controls
- **`W A S D` / Touch Joystick:** Walk
- **`F` / Torch Button:** Toggle Phone Flashlight
- **`E` / Tap Prompt:** Grab Fuse Keys & Unlock Rooftop Escape
- **`V`:** Switch 1st-Person POV ↔ 3rd-Person
