-- Place in: ServerScriptService/HostelBuilder (Script)
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = ReplicatedStorage:WaitForChild("RaatRemotes")
local ToastEvent = Remotes:WaitForChild("Toast")

-- 2:00 AM Horror Atmosphere
Lighting.ClockTime = 2
Lighting.Brightness = 0.25
Lighting.Ambient = Color3.fromRGB(12, 14, 22)
Lighting.OutdoorAmbient = Color3.fromRGB(10, 12, 18)
Lighting.FogColor = Color3.fromRGB(8, 10, 16)
Lighting.FogStart = 12
Lighting.FogEnd = 65

local World = Instance.new("Folder")
World.Name = "HostelMap"
World.Parent = workspace

local function makePart(size, pos, color, mat, parent)
	local p = Instance.new("Part")
	p.Size = size
	p.Position = pos
	p.Anchored = true
	p.Color = color
	p.Material = mat or Enum.Material.Concrete
	p.Parent = parent or World
	return p
end

-- Main Hostel Floor & Roof (140 x 70 studs)
makePart(Vector3.new(140, 1, 70), Vector3.new(0, 0, 0), Color3.fromRGB(48, 46, 44), Enum.Material.Slate)
makePart(Vector3.new(140, 1, 70), Vector3.new(0, 14, 0), Color3.fromRGB(35, 35, 38), Enum.Material.Concrete)

-- Outer Walls
makePart(Vector3.new(140, 14, 2), Vector3.new(0, 7, -34), Color3.fromRGB(70, 68, 62))
makePart(Vector3.new(140, 14, 2), Vector3.new(0, 7, 34), Color3.fromRGB(70, 68, 62))
makePart(Vector3.new(2, 14, 70), Vector3.new(-69, 7, 0), Color3.fromRGB(70, 68, 62))
makePart(Vector3.new(2, 14, 70), Vector3.new(69, 7, 0), Color3.fromRGB(70, 68, 62))

-- Spawn Point in Safe Lobby (West End)
local spawnLoc = Instance.new("SpawnLocation")
spawnLoc.Size = Vector3.new(8, 1, 8)
spawnLoc.Position = Vector3.new(-58, 0.6, 0)
spawnLoc.Anchored = true
spawnLoc.Transparency = 1
spawnLoc.CanCollide = false
spawnLoc.Parent = World

-- Flickering Corridor Tubelights
local tubelights = {}
for x = -45, 45, 30 do
	local tube = makePart(Vector3.new(4, 0.3, 0.4), Vector3.new(x, 13.2, 0), Color3.fromRGB(220, 240, 255), Enum.Material.Neon)
	local light = Instance.new("PointLight")
	light.Color = Color3.fromRGB(190, 225, 255)
	light.Range = 22
	light.Brightness = 1.2
	light.Parent = tube
	table.insert(tubelights, { part = tube, light = light })
end

task.spawn(function()
	while true do
		task.wait(math.random(15, 45) / 100)
		local pick = tubelights[math.random(1, #tubelights)]
		pick.light.Enabled = false
		pick.part.Color = Color3.fromRGB(40, 40, 45)
		task.wait(0.08)
		pick.light.Enabled = true
		pick.part.Color = Color3.fromRGB(220, 240, 255)
	end
end)

-- Build 4 Hostel Rooms (2 North, 2 South) with Doorways
local roomCoords = {
	{ x = -30, z = -20, doorZ = -7 },
	{ x = 20, z = -20, doorZ = -7 },
	{ x = -30, z = 20, doorZ = 7 },
	{ x = 20, z = 20, doorZ = 7 },
}

for _, r in ipairs(roomCoords) do
	-- Side divider walls
	makePart(Vector3.new(1.5, 14, 26), Vector3.new(r.x - 16, 7, r.z), Color3.fromRGB(85, 80, 72))
	makePart(Vector3.new(1.5, 14, 26), Vector3.new(r.x + 16, 7, r.z), Color3.fromRGB(85, 80, 72))
	-- Front wall split for doorway
	makePart(Vector3.new(12, 14, 1.5), Vector3.new(r.x - 10, 7, r.doorZ), Color3.fromRGB(85, 80, 72))
	makePart(Vector3.new(12, 14, 1.5), Vector3.new(r.x + 10, 7, r.doorZ), Color3.fromRGB(85, 80, 72))
	-- Metal Hostel Bed inside room
	makePart(Vector3.new(4, 1.4, 7), Vector3.new(r.x - 8, 1.2, r.z), Color3.fromRGB(90, 45, 35), Enum.Material.Wood)
end

-- Spawn 3 Glowing Fuse Keys in Rooms
local keyPositions = {
	Vector3.new(-30, 2.2, -22),
	Vector3.new(20, 2.2, -22),
	Vector3.new(20, 2.2, 22),
}

for i, kpos in ipairs(keyPositions) do
	local keyPart = makePart(Vector3.new(1.2, 1.2, 0.5), kpos, Color3.fromRGB(250, 204, 21), Enum.Material.Neon)
	keyPart.Name = "FuseKey_" .. i
	keyPart.CanCollide = false

	local kl = Instance.new("PointLight")
	kl.Color = Color3.fromRGB(250, 204, 21)
	kl.Range = 10
	kl.Parent = keyPart

	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Grab Fuse Key"
	prompt.ObjectText = "Fuse Key #" .. i
	prompt.HoldDuration = 0.3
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

-- Spawn Hostel Cash (₹) Pickups
local cashSpots = {
	Vector3.new(-30, 1.8, 22),
	Vector3.new(-5, 1.8, -18),
	Vector3.new(40, 1.8, 12),
	Vector3.new(0, 1.8, 0),
	Vector3.new(50, 1.8, -15),
}

for _, cpos in ipairs(cashSpots) do
	local coin = makePart(Vector3.new(1.3, 0.3, 0.7), cpos, Color3.fromRGB(34, 197, 94), Enum.Material.Neon)
	coin.CanCollide = false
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

-- Escape Gate (East End)
local exitGate = makePart(Vector3.new(2, 10, 10), Vector3.new(67, 5, 0), Color3.fromRGB(220, 38, 38), Enum.Material.Metal)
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
		ToastEvent:FireClient(player, "ESCAPED RAAT 2 BAJE! +1 Escape & +₹500 Bonus!")
		if player.Character and player.Character:FindFirstChild("HumanoidRootPart") then
			player.Character.HumanoidRootPart.CFrame = CFrame.new(-58, 3, 0)
		end
	else
		ToastEvent:FireClient(player, "Locked! Need 3 Fuse Keys (" .. st.FuseKeys.Value .. "/3) or buy Skip Key!")
	end
end)

-- Patrolling Warden AI
local warden = Instance.new("Model")
warden.Name = "Warden"
local wBody = makePart(Vector3.new(2.4, 6.2, 1.6), Vector3.new(10, 3.6, 0), Color3.fromRGB(20, 20, 24), Enum.Material.SmoothPlastic, warden)
wBody.Name = "HumanoidRootPart"
local wHead = makePart(Vector3.new(1.6, 1.6, 1.6), Vector3.new(10, 7.5, 0), Color3.fromRGB(210, 190, 180), Enum.Material.SmoothPlastic, warden)
local redLight = Instance.new("PointLight")
redLight.Color = Color3.fromRGB(239, 68, 68)
redLight.Range = 18
redLight.Brightness = 2.5
redLight.Parent = wHead
warden.PrimaryPart = wBody
warden.Parent = World

local patrolPoints = {
	Vector3.new(35, 3.6, 0),
	Vector3.new(-15, 3.6, 0),
	Vector3.new(-15, 3.6, -20),
	Vector3.new(20, 3.6, 20),
}
local pIdx = 1

task.spawn(function()
	while true do
		local dt = task.wait(0.05)
		local target = patrolPoints[pIdx]
		local speed = 9

		-- Chase nearest player within 26 studs
		local nearestRoot = nil
		local nearestDist = 26
		for _, plr in ipairs(Players:GetPlayers()) do
			local hrp = plr.Character and plr.Character:FindFirstChild("HumanoidRootPart")
			local hum = plr.Character and plr.Character:FindFirstChildOfClass("Humanoid")
			if hrp and hum and hum.Health > 0 then
				local d = (hrp.Position - wBody.Position).Magnitude
				if d < nearestDist then
					nearestDist = d
					nearestRoot = hrp
				end
			end
		end

		if nearestRoot then
			target = Vector3.new(nearestRoot.Position.X, 3.6, nearestRoot.Position.Z)
			speed = 13.5
			if nearestDist < 3.6 then
				local hum = nearestRoot.Parent:FindFirstChildOfClass("Humanoid")
				if hum then
					hum.Health = 0
				end
			end
		elseif (wBody.Position - target).Magnitude < 2 then
			pIdx = (pIdx % #patrolPoints) + 1
		end

		local dir = (target - wBody.Position)
		if dir.Magnitude > 0.2 then
			local step = dir.Unit * math.min(dir.Magnitude, speed * dt)
			local nextPos = wBody.Position + step
			wBody.CFrame = CFrame.lookAt(nextPos, Vector3.new(target.X, nextPos.Y, target.Z))
			wHead.CFrame = wBody.CFrame * CFrame.new(0, 3.9, 0)
		end
	end
end)
