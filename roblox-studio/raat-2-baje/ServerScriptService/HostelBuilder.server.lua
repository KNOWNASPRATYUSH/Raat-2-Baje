-- Place in: ServerScriptService/HostelBuilder (Script)
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Remotes = ReplicatedStorage:WaitForChild("RaatRemotes")
local ToastEvent = Remotes:WaitForChild("Toast")
local OpenShopEvent = Remotes:WaitForChild("OpenShop")

-- 2:00 AM Stormy Horror Atmosphere
Lighting.ClockTime = 2
Lighting.Brightness = 0.2
Lighting.Ambient = Color3.fromRGB(10, 12, 20)
Lighting.OutdoorAmbient = Color3.fromRGB(8, 10, 16)
Lighting.FogColor = Color3.fromRGB(6, 8, 14)
Lighting.FogStart = 10
Lighting.FogEnd = 58

local World = Instance.new("Folder")
World.Name = "HostelMap"
World.Parent = workspace

local function makePart(size, pos, color, mat, parent, canCollide)
	local p = Instance.new("Part")
	p.Size = size
	p.Position = pos
	p.Anchored = true
	p.Color = color
	p.Material = mat or Enum.Material.Concrete
	if canCollide ~= nil then p.CanCollide = canCollide end
	p.Parent = parent or World
	return p
end

local function addSign(part, face, text, bgColor, textColor, textSize)
	local sg = Instance.new("SurfaceGui")
	sg.Face = face
	sg.Parent = part
	local lbl = Instance.new("TextLabel")
	lbl.Size = UDim2.new(1, 0, 1, 0)
	lbl.BackgroundColor3 = bgColor
	lbl.TextColor3 = textColor
	lbl.Text = text
	lbl.Font = Enum.Font.GothamBold
	lbl.TextScaled = true
	lbl.Parent = sg
end

-- Main Hostel Floor & Roof (144 x 72 studs)
makePart(Vector3.new(144, 1, 72), Vector3.new(0, 0, 0), Color3.fromRGB(45, 44, 42), Enum.Material.Slate)
makePart(Vector3.new(144, 1, 72), Vector3.new(0, 14, 0), Color3.fromRGB(30, 30, 34), Enum.Material.Concrete)

-- Outer Walls (Two-Tone Institutional Indian Hostel Paint)
local function buildWall(size, pos)
	makePart(Vector3.new(size.X, 4.5, size.Z), Vector3.new(pos.X, 2.25, pos.Z), Color3.fromRGB(46, 74, 58), Enum.Material.Concrete)
	makePart(Vector3.new(size.X, 9.5, size.Z), Vector3.new(pos.X, 9.25, pos.Z), Color3.fromRGB(165, 160, 145), Enum.Material.Plaster)
end

buildWall(Vector3.new(144, 14, 2), Vector3.new(0, 7, -35))
buildWall(Vector3.new(144, 14, 2), Vector3.new(0, 7, 35))
buildWall(Vector3.new(2, 14, 72), Vector3.new(-71, 7, 0))
buildWall(Vector3.new(2, 14, 72), Vector3.new(71, 7, 0))

-- ==========================================================
-- SAFE LOBBY: ROOM 100 (Aarav's Dorm / Safe Zone: X < -48)
-- ==========================================================
makePart(Vector3.new(1.5, 14, 28), Vector3.new(-48, 7, -21), Color3.fromRGB(85, 80, 72))
makePart(Vector3.new(1.5, 14, 28), Vector3.new(-48, 7, 21), Color3.fromRGB(85, 80, 72))
makePart(Vector3.new(1.5, 4, 14), Vector3.new(-48, 12, 0), Color3.fromRGB(85, 80, 72))

-- Lobby SpawnLocation
local spawnLoc = Instance.new("SpawnLocation")
spawnLoc.Size = Vector3.new(6, 1, 6)
spawnLoc.Position = Vector3.new(-60, 0.6, 0)
spawnLoc.Anchored = true
spawnLoc.Transparency = 1
spawnLoc.CanCollide = false
spawnLoc.Parent = World

-- Warm Study Desk + Engineering Books + Study Lamp
makePart(Vector3.new(4, 2.5, 7), Vector3.new(-66, 1.75, -10), Color3.fromRGB(92, 56, 36), Enum.Material.Wood)
makePart(Vector3.new(1.2, 0.3, 1.5), Vector3.new(-65.5, 3.15, -11), Color3.fromRGB(220, 220, 215), Enum.Material.SmoothPlastic) -- Textbook
makePart(Vector3.new(0.6, 0.7, 0.6), Vector3.new(-65.5, 3.35, -8.5), Color3.fromRGB(200, 80, 50), Enum.Material.SmoothPlastic) -- Chai Mug
local lampHead = makePart(Vector3.new(0.8, 0.6, 0.8), Vector3.new(-66, 4.2, -12.5), Color3.fromRGB(251, 191, 36), Enum.Material.Neon)
local lobbyLight = Instance.new("PointLight")
lobbyLight.Color = Color3.fromRGB(255, 210, 140)
lobbyLight.Range = 28
lobbyLight.Brightness = 1.6
lobbyLight.Parent = lampHead

-- Notice Board in Lobby
local notice = makePart(Vector3.new(0.3, 4, 7), Vector3.new(-49, 6.5, -12), Color3.fromRGB(30, 30, 35), Enum.Material.Wood)
addSign(notice, Enum.NormalId.Left, "HOSTEL NOTICE\nLIGHTS OUT 11 PM.\nDO NOT ROAM AT 2 AM.", Color3.fromRGB(25, 25, 30), Color3.fromRGB(248, 113, 113), 24)

-- Lobby Bunk Bed
makePart(Vector3.new(8, 1.2, 4.2), Vector3.new(-64, 1.5, 12), Color3.fromRGB(70, 72, 78), Enum.Material.Metal)
makePart(Vector3.new(7.6, 0.6, 3.8), Vector3.new(-64, 2.4, 12), Color3.fromRGB(180, 190, 210), Enum.Material.Fabric)
makePart(Vector3.new(8, 1.2, 4.2), Vector3.new(-64, 5.5, 12), Color3.fromRGB(70, 72, 78), Enum.Material.Metal)

-- Spinning Ceiling Fan in Lobby
local fanHub = makePart(Vector3.new(1, 0.6, 1), Vector3.new(-59, 12.6, 0), Color3.fromRGB(200, 195, 185), Enum.Material.Metal)
local blade1 = makePart(Vector3.new(6, 0.15, 0.6), Vector3.new(-59, 12.5, 0), Color3.fromRGB(210, 205, 195), Enum.Material.Metal, fanHub, false)
local blade2 = makePart(Vector3.new(0.6, 0.15, 6), Vector3.new(-59, 12.5, 0), Color3.fromRGB(210, 205, 195), Enum.Material.Metal, fanHub, false)

RunService.Heartbeat:Connect(function(dt)
	fanHub.CFrame = fanHub.CFrame * CFrame.Angles(0, dt * 6, 0)
	blade1.CFrame = fanHub.CFrame * CFrame.new(0, -0.1, 0)
	blade2.CFrame = fanHub.CFrame * CFrame.new(0, -0.1, 0)
end)

-- ==========================================================
-- HAUNTED CORRIDOR TUBELIGHTS & THUNDER LIGHTNING
-- ==========================================================
local tubelights = {}
for x = -35, 50, 28 do
	local tube = makePart(Vector3.new(4.5, 0.25, 0.35), Vector3.new(x, 13.3, 0), Color3.fromRGB(210, 235, 255), Enum.Material.Neon)
	local light = Instance.new("PointLight")
	light.Color = Color3.fromRGB(185, 220, 255)
	light.Range = 20
	light.Brightness = 0.9
	light.Parent = tube
	table.insert(tubelights, { part = tube, light = light })
end

task.spawn(function()
	while true do
		task.wait(math.random(12, 40) / 100)
		local pick = tubelights[math.random(1, #tubelights)]
		pick.light.Enabled = false
		pick.part.Color = Color3.fromRGB(35, 35, 40)
		task.wait(0.07)
		pick.light.Enabled = true
		pick.part.Color = Color3.fromRGB(210, 235, 255)
	end
end)

-- Distant Storm Lightning Flashes
task.spawn(function()
	while true do
		task.wait(math.random(14, 28))
		Lighting.Brightness = 2.2
		Lighting.FogEnd = 110
		task.wait(0.12)
		Lighting.Brightness = 0.2
		Lighting.FogEnd = 58
		task.wait(0.08)
		Lighting.Brightness = 1.4
		task.wait(0.1)
		Lighting.Brightness = 0.2
	end
end)

-- ==========================================================
-- 4 DETAILED HOSTEL ROOMS (101 - 104)
-- ==========================================================
local roomCoords = {
	{ num = "ROOM 101", x = -28, z = -21, doorZ = -7.5 },
	{ num = "ROOM 102", x = 22, z = -21, doorZ = -7.5 },
	{ num = "ROOM 103", x = -28, z = 21, doorZ = 7.5 },
	{ num = "ROOM 104", x = 22, z = 21, doorZ = 7.5 },
}

for _, r in ipairs(roomCoords) do
	makePart(Vector3.new(1.5, 14, 26), Vector3.new(r.x - 16, 7, r.z), Color3.fromRGB(80, 76, 68))
	makePart(Vector3.new(1.5, 14, 26), Vector3.new(r.x + 16, 7, r.z), Color3.fromRGB(80, 76, 68))
	makePart(Vector3.new(12, 14, 1.5), Vector3.new(r.x - 10, 7, r.doorZ), Color3.fromRGB(80, 76, 68))
	makePart(Vector3.new(12, 14, 1.5), Vector3.new(r.x + 10, 7, r.doorZ), Color3.fromRGB(80, 76, 68))
	-- Header & Room Number Plaque
	local hdr = makePart(Vector3.new(8, 4, 1.5), Vector3.new(r.x, 12, r.doorZ), Color3.fromRGB(80, 76, 68))
	local plaque = makePart(Vector3.new(4, 1.2, 0.2), Vector3.new(r.x, 11.2, r.doorZ + (r.z < 0 and 0.9 or -0.9)), Color3.fromRGB(20, 20, 24))
	addSign(plaque, r.z < 0 and Enum.NormalId.Front or Enum.NormalId.Back, r.num, Color3.fromRGB(24, 24, 27), Color3.fromRGB(251, 191, 36), 20)

	-- Metal Bed + Mattress + Pillow
	makePart(Vector3.new(4.2, 1.2, 7.5), Vector3.new(r.x - 9, 1.1, r.z), Color3.fromRGB(65, 68, 72), Enum.Material.Metal)
	makePart(Vector3.new(3.8, 0.5, 7.1), Vector3.new(r.x - 9, 1.9, r.z), Color3.fromRGB(160, 170, 185), Enum.Material.Fabric)
	makePart(Vector3.new(2.4, 0.4, 1.4), Vector3.new(r.x - 9, 2.3, r.z - 2.4), Color3.fromRGB(225, 225, 225), Enum.Material.Fabric)

	-- Steel Almirah (Hostel Locker) + Study Desk
	makePart(Vector3.new(3.5, 8, 2.4), Vector3.new(r.x + 10, 4.5, r.z - 8), Color3.fromRGB(82, 92, 102), Enum.Material.Metal)
	makePart(Vector3.new(4, 2.6, 2.5), Vector3.new(r.x + 8, 1.8, r.z + 5), Color3.fromRGB(95, 58, 38), Enum.Material.Wood)

	-- Scattered Exam Papers
	for p = 1, 3 do
		local paper = makePart(Vector3.new(1.1, 0.05, 1.4), Vector3.new(r.x + p * 2 - 4, 0.55, r.z + p), Color3.fromRGB(235, 235, 230), Enum.Material.SmoothPlastic, World, false)
		paper.Rotation = Vector3.new(0, p * 35, 0)
	end
end

-- ==========================================================
-- NIGHT CANTEEN VENDING MACHINE (Room 103 Corner)
-- ==========================================================
local canteenMachine = makePart(Vector3.new(3.5, 7, 2.5), Vector3.new(-40, 4, 28), Color3.fromRGB(16, 185, 129), Enum.Material.Metal)
addSign(canteenMachine, Enum.NormalId.Front, "NIGHT CANTEEN\nCHAI & BATTERY", Color3.fromRGB(6, 78, 59), Color3.fromRGB(236, 253, 245), 22)
local cLight = Instance.new("PointLight")
cLight.Color = Color3.fromRGB(52, 211, 153)
cLight.Range = 14
cLight.Parent = canteenMachine
local cPrompt = Instance.new("ProximityPrompt")
cPrompt.ActionText = "Open Night Canteen (₹)"
cPrompt.ObjectText = "Chai & Batteries"
cPrompt.Parent = canteenMachine
cPrompt.Triggered:Connect(function(player)
	OpenShopEvent:FireClient(player, "canteen")
end)

-- ==========================================================
-- 3 GLOWING FUSE KEYS + CASH PICKUPS
-- ==========================================================
local keyPositions = {
	Vector3.new(-28, 2.2, -24),
	Vector3.new(22, 2.2, -24),
	Vector3.new(22, 2.2, 24),
}

for i, kpos in ipairs(keyPositions) do
	local keyPart = makePart(Vector3.new(1.2, 1.2, 0.5), kpos, Color3.fromRGB(250, 204, 21), Enum.Material.Neon, World, false)
	local kl = Instance.new("PointLight")
	kl.Color = Color3.fromRGB(250, 204, 21)
	kl.Range = 12
	kl.Parent = keyPart

	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Grab Fuse Key"
	prompt.ObjectText = "Fuse Key #" .. i
	prompt.HoldDuration = 0.25
	prompt.Parent = keyPart

	prompt.Triggered:Connect(function(player)
		local st = player:FindFirstChild("HostelState")
		if st and keyPart.Transparency == 0 then
			keyPart.Transparency = 1
			kl.Enabled = false
			prompt.Enabled = false
			st.FuseKeys.Value = math.min(3, st.FuseKeys.Value + 1)
			ToastEvent:FireClient(player, "Found Fuse Key! (" .. st.FuseKeys.Value .. "/3)")
			task.delay(25, function()
				keyPart.Transparency = 0
				kl.Enabled = true
				prompt.Enabled = true
			end)
		end
	end)
end

local cashSpots = {
	Vector3.new(-28, 1.5, 20),
	Vector3.new(-4, 1.5, -18),
	Vector3.new(44, 1.5, 14),
	Vector3.new(0, 1.5, 0),
	Vector3.new(54, 1.5, -15),
}
for _, cpos in ipairs(cashSpots) do
	local coin = makePart(Vector3.new(1.3, 0.25, 0.7), cpos, Color3.fromRGB(34, 197, 94), Enum.Material.Neon, World, false)
	coin.Touched:Connect(function(hit)
		if coin.Transparency > 0 then return end
		local player = Players:GetPlayerFromCharacter(hit.Parent)
		if not player then return end
		local ls = player:FindFirstChild("leaderstats")
		local st = player:FindFirstChild("HostelState")
		if ls and st then
			coin.Transparency = 1
			local amt = st.HasInfiniteBattery.Value and 200 or 100
			ls.Rupees.Value += amt
			ToastEvent:FireClient(player, "+₹" .. amt .. " Hostel Cash!")
			task.delay(15, function()
				coin.Transparency = 0
			end)
		end
	end)
end

-- ==========================================================
-- ROOFTOP ESCAPE GATE (East End)
-- ==========================================================
local exitGate = makePart(Vector3.new(2, 10, 10), Vector3.new(69, 5, 0), Color3.fromRGB(185, 28, 28), Enum.Material.Metal)
addSign(exitGate, Enum.NormalId.Left, "ROOFTOP EXIT\nINSERT 3 FUSE KEYS", Color3.fromRGB(69, 10, 10), Color3.fromRGB(254, 202, 202), 20)
local exitPrompt = Instance.new("ProximityPrompt")
exitPrompt.ActionText = "Unlock Rooftop Escape"
exitPrompt.ObjectText = "Requires 3 Fuse Keys"
exitPrompt.Parent = exitGate

exitPrompt.Triggered:Connect(function(player)
	local ls = player:FindFirstChild("leaderstats")
	local st = player:FindFirstChild("HostelState")
	if not ls or not st then return end
	if st.FuseKeys.Value >= 3 then
		st.FuseKeys.Value = 0
		ls.Escapes.Value += 1
		ls.Rupees.Value += 500
		ToastEvent:FireClient(player, "ESCAPED RAAT 2 BAJE! +1 Escape & +₹500!")
		if player.Character and player.Character:FindFirstChild("HumanoidRootPart") then
			player.Character.HumanoidRootPart.CFrame = CFrame.new(-60, 3, 0)
		end
	else
		ToastEvent:FireClient(player, "Locked! Need 3 Fuse Keys (" .. st.FuseKeys.Value .. "/3)")
	end
end)

-- ==========================================================
-- TERRIFYING WARDEN AI (Glowing Eyes + Red Lantern)
-- ==========================================================
local warden = Instance.new("Model")
warden.Name = "Warden"
local wBody = makePart(Vector3.new(2.2, 6.2, 1.4), Vector3.new(12, 3.6, 0), Color3.fromRGB(18, 18, 22), Enum.Material.Fabric, warden)
wBody.Name = "HumanoidRootPart"
local wHead = makePart(Vector3.new(1.5, 1.5, 1.5), Vector3.new(12, 7.5, 0), Color3.fromRGB(190, 175, 165), Enum.Material.SmoothPlastic, warden, false)
local eyeL = makePart(Vector3.new(0.25, 0.2, 0.2), Vector3.new(12, 7.6, 0), Color3.fromRGB(255, 30, 30), Enum.Material.Neon, warden, false)
local eyeR = makePart(Vector3.new(0.25, 0.2, 0.2), Vector3.new(12, 7.6, 0), Color3.fromRGB(255, 30, 30), Enum.Material.Neon, warden, false)
local lantern = makePart(Vector3.new(0.7, 1.1, 0.7), Vector3.new(12, 4.2, 0), Color3.fromRGB(239, 68, 68), Enum.Material.Neon, warden, false)
local redLight = Instance.new("PointLight")
redLight.Color = Color3.fromRGB(239, 68, 68)
redLight.Range = 22
redLight.Brightness = 3.0
redLight.Parent = lantern
warden.PrimaryPart = wBody
warden.Parent = World

local patrolPoints = {
	Vector3.new(45, 3.6, 0),
	Vector3.new(-28, 3.6, 0),
	Vector3.new(-28, 3.6, -20),
	Vector3.new(22, 3.6, 20),
}
local pIdx = 1

task.spawn(function()
	while true do
		local dt = task.wait(0.05)
		local target = patrolPoints[pIdx]
		local speed = 9.5

		local nearestRoot = nil
		local nearestDist = 28
		for _, plr in ipairs(Players:GetPlayers()) do
			local hrp = plr.Character and plr.Character:FindFirstChild("HumanoidRootPart")
			local hum = plr.Character and plr.Character:FindFirstChildOfClass("Humanoid")
			local st = plr:FindFirstChild("HostelState")
			local safeInLobby = hrp and hrp.Position.X < -48
			local shielded = st and st.HasSpawnShield.Value
			if hrp and hum and hum.Health > 0 and not safeInLobby and not shielded then
				local d = (hrp.Position - wBody.Position).Magnitude
				if d < nearestDist then
					nearestDist = d
					nearestRoot = hrp
				end
			end
		end

		if nearestRoot then
			target = Vector3.new(nearestRoot.Position.X, 3.6, nearestRoot.Position.Z)
			speed = 14.5
			if nearestDist < 3.8 then
				local hum = nearestRoot.Parent:FindFirstChildOfClass("Humanoid")
				if hum then hum.Health = 0 end
			end
		elseif (wBody.Position - target).Magnitude < 2 then
			pIdx = (pIdx % #patrolPoints) + 1
		end

		local dir = (target - wBody.Position)
		if dir.Magnitude > 0.2 then
			local step = dir.Unit * math.min(dir.Magnitude, speed * dt)
			local nextPos = wBody.Position + step
			wBody.CFrame = CFrame.lookAt(nextPos, Vector3.new(target.X, nextPos.Y, target.Z))
			wHead.CFrame = wBody.CFrame * CFrame.new(0, 3.85, 0)
			eyeL.CFrame = wHead.CFrame * CFrame.new(-0.35, 0.1, -0.75)
			eyeR.CFrame = wHead.CFrame * CFrame.new(0.35, 0.1, -0.75)
			lantern.CFrame = wBody.CFrame * CFrame.new(1.5, 0.2, -1.0)
		end
	end
end)
