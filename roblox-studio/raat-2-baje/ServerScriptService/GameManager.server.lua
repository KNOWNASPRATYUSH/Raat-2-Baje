-- Place in: ServerScriptService/GameManager (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local MarketplaceService = game:GetService("MarketplaceService")
local DataStoreService = game:GetService("DataStoreService")
local TeleportService = game:GetService("TeleportService")
local RunService = game:GetService("RunService")
local CollectionService = game:GetService("CollectionService")
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")

-- Snappy respawn (fixes slow default 5s spawn delay!)
Players.RespawnTime = 1.5

local SaveStore = nil
pcall(function()
	SaveStore = DataStoreService:GetDataStore("Raat2Baje_v2")
end)

-- REPLACE WITH YOUR REAL IDS FROM create.roblox.com
local PRODUCT_IDS = {
	CASH_2500 = 1000001,     -- 25 Robux: +₹2,500 Cash
	SKIP_KEY = 1000002,      -- 49 Robux: +1 Fuse Key / Skip Room
	REVIVE = 1000003,        -- 35 Robux: Instant Revive
	BATTERY_PACK = 1000004,  -- 15 Robux: Full Battery + 30s Chai Sprint
}

local GAMEPASS_IDS = {
	INF_FLASHLIGHT_2X = 2000001, -- 99 Robux: Infinite Torch + 2x Cash
	WARDEN_RADAR = 2000002,      -- 149 Robux: Live Warden & Key Radar
}

-- Create RemoteEvents
local Remotes = ReplicatedStorage:FindFirstChild("RaatRemotes")
if Remotes then Remotes:Destroy() end
Remotes = Instance.new("Folder")
Remotes.Name = "RaatRemotes"
Remotes.Parent = ReplicatedStorage

local function makeRemote(name)
	local r = Instance.new("RemoteEvent")
	r.Name = name
	r.Parent = Remotes
	return r
end

local BuyCanteenEvent = makeRemote("BuyCanteen")
local PromptRobuxEvent = makeRemote("PromptRobux")
local ToastEvent = makeRemote("Toast")
local ChooseModeEvent = makeRemote("ChooseMode")
local OpenShopEvent = makeRemote("OpenShop")
local CaughtEvent = makeRemote("PlayerCaught")
local EscapeEvent = makeRemote("PlayerEscaped")

local IsPrivateServer = Instance.new("BoolValue")
IsPrivateServer.Name = "IsPrivateServer"
IsPrivateServer.Value = (game.PrivateServerId ~= "")
IsPrivateServer.Parent = Remotes

local map = workspace:WaitForChild("HostelMap")
local interact = map:WaitForChild("Interactables")

local function updateFuseSockets(count)
	for i = 1, 3 do
		local sock = interact:FindFirstChild("FuseSocket_" .. i)
		if sock then
			local lit = i <= count
			local col = lit and Color3.fromRGB(34, 197, 94) or Color3.fromRGB(239, 68, 68)
			sock.Color = col
			local pl = sock:FindFirstChildOfClass("PointLight")
			if pl then pl.Color = col end
		end
	end
end

local function setupPlayer(player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	leaderstats.Parent = player

	local cash = Instance.new("IntValue")
	cash.Name = "Rupees"
	cash.Value = 150
	cash.Parent = leaderstats

	local wins = Instance.new("IntValue")
	wins.Name = "Escapes"
	wins.Value = 0
	wins.Parent = leaderstats

	local state = Instance.new("Folder")
	state.Name = "HostelState"
	state.Parent = player

	local keys = Instance.new("IntValue")
	keys.Name = "FuseKeys"
	keys.Value = 0
	keys.Parent = state

	local battery = Instance.new("NumberValue")
	battery.Name = "Battery"
	battery.Value = 100
	battery.Parent = state

	local speedBoost = Instance.new("BoolValue")
	speedBoost.Name = "HasSpeedChai"
	speedBoost.Value = false
	speedBoost.Parent = state

	local shield = Instance.new("BoolValue")
	shield.Name = "HasSpawnShield"
	shield.Value = false
	shield.Parent = state

	local isHidden = Instance.new("BoolValue")
	isHidden.Name = "IsHidden"
	isHidden.Value = false
	isHidden.Parent = state

	local infPass = Instance.new("BoolValue")
	infPass.Name = "HasInfiniteBattery"
	infPass.Parent = state

	local radarPass = Instance.new("BoolValue")
	radarPass.Name = "HasRadar"
	radarPass.Parent = state

	if SaveStore then
		local ok, data = pcall(function()
			return SaveStore:GetAsync("u_" .. player.UserId)
		end)
		if ok and type(data) == "table" then
			cash.Value = data.Rupees or 150
			wins.Value = data.Escapes or 0
		end
	end

	pcall(function()
		infPass.Value = MarketplaceService:UserOwnsGamePassAsync(player.UserId, GAMEPASS_IDS.INF_FLASHLIGHT_2X)
		radarPass.Value = MarketplaceService:UserOwnsGamePassAsync(player.UserId, GAMEPASS_IDS.WARDEN_RADAR)
	end)

	player.CharacterAdded:Connect(function(char)
		isHidden.Value = false
		battery.Value = 100
		shield.Value = true
		task.delay(2.5, function()
			if shield and shield.Parent then shield.Value = false end
		end)
		local hum = char:WaitForChild("Humanoid", 5)
		if hum then
			hum.WalkSpeed = 14.5
			hum.Died:Connect(function()
				isHidden.Value = false
				CaughtEvent:FireClient(player)
			end)
		end
	end)
end

local function savePlayer(player)
	if not SaveStore then return end
	local ls = player:FindFirstChild("leaderstats")
	if not ls then return end
	pcall(function()
		SaveStore:SetAsync("u_" .. player.UserId, {
			Rupees = ls.Rupees.Value,
			Escapes = ls.Escapes.Value,
		})
	end)
end

Players.PlayerAdded:Connect(setupPlayer)
Players.PlayerRemoving:Connect(savePlayer)
for _, p in ipairs(Players:GetPlayers()) do
	task.spawn(setupPlayer, p)
end

-- ==========================================================
-- INTERACTIVE WORLD OBJECTS (Doors, Almirahs, Keys, Cash, Gate)
-- ==========================================================
-- 1. Swinging Hostel Doors
for _, panel in ipairs(CollectionService:GetTagged("HostelDoor")) do
	local prompt = panel:FindFirstChildOfClass("ProximityPrompt")
	local hinge = panel.Parent
	if prompt and hinge and hinge:IsA("BasePart") then
		prompt.Triggered:Connect(function()
			local isOpen = panel:GetAttribute("IsOpen")
			local baseY = panel:GetAttribute("BaseY") or 0
			local targetY = isOpen and baseY or (baseY + math.rad(88))
			panel:SetAttribute("IsOpen", not isOpen)
			TweenService:Create(hinge, TweenInfo.new(0.32, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
				CFrame = CFrame.new(hinge.Position) * CFrame.Angles(0, targetY, 0),
			}):Play()
		end)
	end
end

-- 2. Hiding Steel Almirahs (Lockers)
for _, body in ipairs(CollectionService:GetTagged("HidingLocker")) do
	local prompt = body:FindFirstChildOfClass("ProximityPrompt")
	local model = body.Parent
	if prompt and model then
		prompt.Triggered:Connect(function(player)
			local st = player:FindFirstChild("HostelState")
			local char = player.Character
			local hrp = char and char:FindFirstChild("HumanoidRootPart")
			local hum = char and char:FindFirstChildOfClass("Humanoid")
			if not st or not hrp or not hum then return end

			if not st.IsHidden.Value then
				st.IsHidden.Value = true
				local hp = model:GetAttribute("HidePos")
				if hp then hrp.CFrame = CFrame.new(hp) end
				hrp.Anchored = true
				prompt.ActionText = "Exit Almirah"
				ToastEvent:FireClient(player, "Hidden! Hold your breath until the Warden passes.")
			else
				st.IsHidden.Value = false
				hrp.Anchored = false
				local ep = model:GetAttribute("ExitPos")
				if ep then hrp.CFrame = CFrame.new(ep) end
				prompt.ActionText = "Hide Inside Almirah"
			end
		end)
	end
end

-- 3. Fuse Keys
for _, kp in ipairs(CollectionService:GetTagged("FuseKey")) do
	local prompt = kp:FindFirstChildOfClass("ProximityPrompt")
	local pl = kp:FindFirstChildOfClass("PointLight")
	if prompt then
		prompt.Triggered:Connect(function(player)
			local st = player:FindFirstChild("HostelState")
			if st and kp.Transparency == 0 then
				kp.Transparency = 1
				if pl then pl.Enabled = false end
				local halo = map:FindFirstChild("Props") and map.Props:FindFirstChild("KeyPedestals") and map.Props.KeyPedestals:FindFirstChild(kp.Name .. "_Halo")
				if halo then halo.Transparency = 1 end
				prompt.Enabled = false
				st.FuseKeys.Value = math.min(3, st.FuseKeys.Value + 1)
				updateFuseSockets(st.FuseKeys.Value)
				if st.FuseKeys.Value >= 3 then
					ToastEvent:FireClient(player, "ALL 3 KEYS FOUND! RUN TO THE EAST ROOFTOP GATE →")
				else
					ToastEvent:FireClient(player, "Grabbed Fuse Key (" .. st.FuseKeys.Value .. "/3)!")
				end
				task.delay(22, function()
					kp.Transparency = 0
					if pl then pl.Enabled = true end
					if halo then halo.Transparency = 0.86 end
					prompt.Enabled = true
				end)
			end
		end)
	end
end

-- 4. Cash Pickups (₹)
for _, coin in ipairs(CollectionService:GetTagged("CashPickup")) do
	local pl = coin:FindFirstChildOfClass("PointLight")
	coin.Touched:Connect(function(hit)
		if coin.Transparency > 0 then return end
		local player = Players:GetPlayerFromCharacter(hit.Parent)
		if not player then return end
		local ls = player:FindFirstChild("leaderstats")
		local st = player:FindFirstChild("HostelState")
		if ls and st then
			coin.Transparency = 1
			if pl then pl.Enabled = false end
			local amt = st.HasInfiniteBattery.Value and 200 or 100
			ls.Rupees.Value += amt
			ToastEvent:FireClient(player, "+₹" .. amt .. " Hostel Cash!")
			task.delay(14, function()
				coin.Transparency = 0
				if pl then pl.Enabled = true end
			end)
		end
	end)
end

-- 5. Night Canteen Vending Machine
local canteen = interact:FindFirstChild("NightCanteen")
if canteen then
	local cp = canteen:FindFirstChildOfClass("ProximityPrompt")
	if cp then
		cp.Triggered:Connect(function(player)
			OpenShopEvent:FireClient(player, "canteen")
		end)
	end
end

-- 6. Rooftop Escape Gate
local gate = interact:FindFirstChild("EscapeGate")
if gate then
	local gp = gate:FindFirstChildOfClass("ProximityPrompt")
	if gp then
		gp.Triggered:Connect(function(player)
			local ls = player:FindFirstChild("leaderstats")
			local st = player:FindFirstChild("HostelState")
			if not ls or not st then return end
			if st.FuseKeys.Value >= 3 then
				st.FuseKeys.Value = 0
				updateFuseSockets(0)
				ls.Escapes.Value += 1
				ls.Rupees.Value += 500
				savePlayer(player)
				EscapeEvent:FireClient(player, ls.Escapes.Value)
				local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
				if hrp then hrp.CFrame = CFrame.new(-63, 3, 0) * CFrame.Angles(0, -math.pi/2, 0) end
			else
				ToastEvent:FireClient(player, "Locked! Need 3 Fuse Keys (" .. st.FuseKeys.Value .. "/3).")
			end
		end)
	end
end

-- 7. Spinning Ceiling Fan, Bobbing Pickups, Flickering Tubelights & Storm Lightning
local fans = CollectionService:GetTagged("SpinFan")
local fanBlades = {}
for _, f in ipairs(fans) do
	local rels = {}
	for _, b in ipairs(f:GetChildren()) do
		if b:IsA("BasePart") then
			table.insert(rels, { part = b, rel = f.CFrame:ToObjectSpace(b.CFrame) })
		end
	end
	fanBlades[f] = rels
end

local bobItems = {}
for _, kp in ipairs(CollectionService:GetTagged("FuseKey")) do
	table.insert(bobItems, { part = kp, baseY = kp:GetAttribute("BaseY") or kp.Position.Y, phase = math.random() * 6.28, amp = 0.22, spin = true })
end
for _, coin in ipairs(CollectionService:GetTagged("CashPickup")) do
	table.insert(bobItems, { part = coin, baseY = coin:GetAttribute("BaseY") or coin.Position.Y, phase = math.random() * 6.28, amp = 0.14, spin = false })
end

RunService.Heartbeat:Connect(function(dt)
	for _, f in ipairs(fans) do
		f.CFrame = f.CFrame * CFrame.Angles(0, dt * 6.2, 0)
		local rels = fanBlades[f]
		if rels then
			for _, entry in ipairs(rels) do
				if entry.part and entry.part.Parent then
					entry.part.CFrame = f.CFrame * entry.rel
				end
			end
		end
	end
	local t = os.clock()
	for _, item in ipairs(bobItems) do
		local p = item.part
		if p and p.Parent then
			local y = item.baseY + math.sin(t * 2.8 + item.phase) * item.amp
			local pos = Vector3.new(p.Position.X, y, p.Position.Z)
			if item.spin then
				p.CFrame = CFrame.new(pos) * CFrame.Angles(0, t * 1.8 + item.phase, math.rad(90))
			else
				p.CFrame = CFrame.new(pos) * CFrame.Angles(0, t * 1.4 + item.phase, 0)
			end
		end
	end
end)

local flickerLights = CollectionService:GetTagged("FlickerLight")
if #flickerLights > 0 then
	task.spawn(function()
		while true do
			task.wait(math.random(22, 65) / 100)
			local tube = flickerLights[math.random(1, #flickerLights)]
			local pl = tube:FindFirstChildOfClass("PointLight")
			if pl then
				pl.Enabled = false
				tube.Color = Color3.fromRGB(36, 38, 44)
				task.wait(0.06)
				pl.Enabled = true
				tube.Color = Color3.fromRGB(205, 232, 255)
			end
		end
	end)
end

task.spawn(function()
	while true do
		task.wait(math.random(16, 30))
		Lighting.Brightness = 2.1
		task.wait(0.1)
		Lighting.Brightness = 0.45
		task.wait(0.08)
		Lighting.Brightness = 1.55
		task.wait(0.09)
		Lighting.Brightness = 0.45
	end
end)

-- ==========================================================
-- SOLO / MULTIPLAYER / CANTEEN / ROBUX HANDLERS
-- ==========================================================
ChooseModeEvent.OnServerEvent:Connect(function(player, mode)
	if mode == "solo" then
		if RunService:IsStudio() then
			ToastEvent:FireClient(player, "Solo Mode! Find 3 Fuse Keys in Rooms 101-104.")
		else
			local ok, code = pcall(function()
				return TeleportService:ReserveServer(game.PlaceId)
			end)
			if ok and code then
				TeleportService:TeleportToPrivateServer(game.PlaceId, code, { player })
			else
				ToastEvent:FireClient(player, "Private server busy—starting here!")
			end
		end
	else
		ToastEvent:FireClient(player, "Multiplayer: Survive Block-C together!")
	end
end)

BuyCanteenEvent.OnServerEvent:Connect(function(player, itemId)
	local ls = player:FindFirstChild("leaderstats")
	local st = player:FindFirstChild("HostelState")
	if not ls or not st then return end
	if itemId == "battery" and ls.Rupees.Value >= 150 then
		ls.Rupees.Value -= 150
		st.Battery.Value = 100
		ToastEvent:FireClient(player, "Battery 100% (-₹150)!")
	elseif itemId == "chai" and ls.Rupees.Value >= 200 then
		ls.Rupees.Value -= 200
		st.HasSpeedChai.Value = true
		ToastEvent:FireClient(player, "Kadak Chai (-₹200)! Unlimited sprint 25s!")
		task.delay(25, function()
			if st and st.Parent then st.HasSpeedChai.Value = false end
		end)
	elseif itemId == "key_shortcut" and ls.Rupees.Value >= 1500 then
		ls.Rupees.Value -= 1500
		st.FuseKeys.Value = math.min(3, st.FuseKeys.Value + 1)
		updateFuseSockets(st.FuseKeys.Value)
		ToastEvent:FireClient(player, "Bribed Watchman (-₹1,500)! +1 Fuse Key!")
	else
		ToastEvent:FireClient(player, "Not enough ₹! Grab green cash notes or check Robux Shop.")
	end
end)

PromptRobuxEvent.OnServerEvent:Connect(function(player, kind, keyName)
	if kind == "product" and PRODUCT_IDS[keyName] then
		MarketplaceService:PromptProductPurchase(player, PRODUCT_IDS[keyName])
	elseif kind == "pass" and GAMEPASS_IDS[keyName] then
		MarketplaceService:PromptGamePassPurchase(player, GAMEPASS_IDS[keyName])
	end
end)

MarketplaceService.ProcessReceipt = function(receiptInfo)
	local player = Players:GetPlayerByUserId(receiptInfo.PlayerId)
	if not player then return Enum.ProductPurchaseDecision.NotProcessedYet end
	local ls = player:FindFirstChild("leaderstats")
	local st = player:FindFirstChild("HostelState")
	if not ls or not st then return Enum.ProductPurchaseDecision.NotProcessedYet end
	local pid = receiptInfo.ProductId
	if pid == PRODUCT_IDS.CASH_2500 then
		ls.Rupees.Value += 2500
		ToastEvent:FireClient(player, "+₹2,500 Hostel Cash added!")
	elseif pid == PRODUCT_IDS.SKIP_KEY then
		st.FuseKeys.Value = math.min(3, st.FuseKeys.Value + 1)
		updateFuseSockets(st.FuseKeys.Value)
		ToastEvent:FireClient(player, "Shortcut unlocked: +1 Fuse Key!")
	elseif pid == PRODUCT_IDS.BATTERY_PACK then
		st.Battery.Value = 100
		st.HasSpeedChai.Value = true
		task.delay(30, function()
			if st and st.Parent then st.HasSpeedChai.Value = false end
		end)
		ToastEvent:FireClient(player, "100% Battery + 30s Unlimited Sprint!")
	elseif pid == PRODUCT_IDS.REVIVE then
		st.Battery.Value = 100
		st.HasSpawnShield.Value = true
		player:LoadCharacter()
		ToastEvent:FireClient(player, "Emergency Revive! Run!")
	end
	savePlayer(player)
	return Enum.ProductPurchaseDecision.PurchaseGranted
end
