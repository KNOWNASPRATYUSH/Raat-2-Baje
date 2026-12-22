-- Place in: ServerScriptService/GameManager (Script)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local MarketplaceService = game:GetService("MarketplaceService")
local DataStoreService = game:GetService("DataStoreService")
local TeleportService = game:GetService("TeleportService")
local RunService = game:GetService("RunService")

local SaveStore = DataStoreService:GetDataStore("Raat2Baje_v1")

-- REPLACE THESE WITH YOUR REAL IDS FROM create.roblox.com
local PRODUCT_IDS = {
	CASH_2500 = 1000001,     -- 25 Robux: +₹2,500 Hostel Cash
	SKIP_KEY = 1000002,      -- 49 Robux: Instant Fuse Key / Skip Puzzle
	REVIVE = 1000003,        -- 35 Robux: Emergency Revive
	BATTERY_PACK = 1000004,  -- 15 Robux: Full Battery + Speed Chai
}

local GAMEPASS_IDS = {
	INF_FLASHLIGHT_2X = 2000001, -- 99 Robux: Infinite Battery + 2x Cash
	WARDEN_RADAR = 2000002,      -- 149 Robux: Live Warden & Key Radar
}

-- Create RemoteEvents for Client <-> Server
local Remotes = Instance.new("Folder")
Remotes.Name = "RaatRemotes"
Remotes.Parent = ReplicatedStorage

local BuyCanteenEvent = Instance.new("RemoteEvent")
BuyCanteenEvent.Name = "BuyCanteen"
BuyCanteenEvent.Parent = Remotes

local PromptRobuxEvent = Instance.new("RemoteEvent")
PromptRobuxEvent.Name = "PromptRobux"
PromptRobuxEvent.Parent = Remotes

local ToastEvent = Instance.new("RemoteEvent")
ToastEvent.Name = "Toast"
ToastEvent.Parent = Remotes

local ChooseModeEvent = Instance.new("RemoteEvent")
ChooseModeEvent.Name = "ChooseMode"
ChooseModeEvent.Parent = Remotes

local function setupPlayer(player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	leaderstats.Parent = player

	local cash = Instance.new("IntValue")
	cash.Name = "Rupees"
	cash.Value = 100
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

	local infPass = Instance.new("BoolValue")
	infPass.Name = "HasInfiniteBattery"
	infPass.Parent = state

	local radarPass = Instance.new("BoolValue")
	radarPass.Name = "HasRadar"
	radarPass.Parent = state

	-- Load Cloud Save
	local ok, data = pcall(function()
		return SaveStore:GetAsync("u_" .. player.UserId)
	end)
	if ok and type(data) == "table" then
		cash.Value = data.Rupees or 100
		wins.Value = data.Escapes or 0
	end

	-- Check GamePasses
	pcall(function()
		infPass.Value = MarketplaceService:UserOwnsGamePassAsync(player.UserId, GAMEPASS_IDS.INF_FLASHLIGHT_2X)
		radarPass.Value = MarketplaceService:UserOwnsGamePassAsync(player.UserId, GAMEPASS_IDS.WARDEN_RADAR)
	end)
end

local function savePlayer(player)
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

-- In-Game Canteen Shop (Spend Earned ₹)
BuyCanteenEvent.OnServerEvent:Connect(function(player, itemId)
	local ls = player:FindFirstChild("leaderstats")
	local st = player:FindFirstChild("HostelState")
	if not ls or not st then return end

	if itemId == "battery" and ls.Rupees.Value >= 150 then
		ls.Rupees.Value -= 150
		st.Battery.Value = 100
		ToastEvent:FireClient(player, "Bought Duracell Battery (-₹150)! Flashlight 100%.")
	elseif itemId == "chai" and ls.Rupees.Value >= 200 then
		ls.Rupees.Value -= 200
		local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if hum then
			hum.WalkSpeed = 24
			ToastEvent:FireClient(player, "Kadak Chai (-₹200)! Sprint speed boosted for 25s!")
			task.delay(25, function()
				if hum and hum.Parent then hum.WalkSpeed = 16 end
			end)
		end
	elseif itemId == "key_shortcut" and ls.Rupees.Value >= 1500 then
		ls.Rupees.Value -= 1500
		st.FuseKeys.Value = math.min(3, st.FuseKeys.Value + 1)
		ToastEvent:FireClient(player, "Bribed Watchman (-₹1,500)! +1 Fuse Key!")
	else
		ToastEvent:FireClient(player, "Not enough ₹! Explore dark rooms or use the Robux Shop.")
	end
end)

-- Solo vs Multiplayer Mode Handler
ChooseModeEvent.OnServerEvent:Connect(function(player, mode)
	if mode == "solo" then
		if RunService:IsStudio() then
			ToastEvent:FireClient(player, "Solo Mode active (Studio test).")
		else
			local ok, code = pcall(function()
				return TeleportService:ReserveServer(game.PlaceId)
			end)
			if ok and code then
				ToastEvent:FireClient(player, "Creating your private Solo Hostel...")
				TeleportService:TeleportToPrivateServer(game.PlaceId, code, { player })
			else
				ToastEvent:FireClient(player, "Solo server busy—starting in current hostel!")
			end
		end
	else
		ToastEvent:FireClient(player, "Multiplayer Mode: Survive Raat 2 Baje together!")
	end
end)

-- Prompt Robux Purchases
PromptRobuxEvent.OnServerEvent:Connect(function(player, kind, keyName)
	if kind == "product" and PRODUCT_IDS[keyName] then
		MarketplaceService:PromptProductPurchase(player, PRODUCT_IDS[keyName])
	elseif kind == "pass" and GAMEPASS_IDS[keyName] then
		MarketplaceService:PromptGamePassPurchase(player, GAMEPASS_IDS[keyName])
	end
end)

-- Handle Robux Developer Product Receipts
MarketplaceService.ProcessReceipt = function(receiptInfo)
	local player = Players:GetPlayerByUserId(receiptInfo.PlayerId)
	if not player then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end

	local ls = player:FindFirstChild("leaderstats")
	local st = player:FindFirstChild("HostelState")
	if not ls or not st then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end

	local pid = receiptInfo.ProductId
	if pid == PRODUCT_IDS.CASH_2500 then
		ls.Rupees.Value += 2500
		ToastEvent:FireClient(player, "Robux Purchase: +₹2,500 Hostel Cash added!")
	elseif pid == PRODUCT_IDS.SKIP_KEY then
		st.FuseKeys.Value = math.min(3, st.FuseKeys.Value + 1)
		ToastEvent:FireClient(player, "Robux Shortcut: +1 Fuse Key unlocked!")
	elseif pid == PRODUCT_IDS.BATTERY_PACK then
		st.Battery.Value = 100
		local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if hum then
			hum.WalkSpeed = 26
			task.delay(30, function()
				if hum and hum.Parent then hum.WalkSpeed = 16 end
			end)
		end
		ToastEvent:FireClient(player, "Robux Boost: 100% Battery + 30s Speed Chai!")
	elseif pid == PRODUCT_IDS.REVIVE then
		st.Battery.Value = 100
		local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if hum then hum.Health = hum.MaxHealth end
		ToastEvent:FireClient(player, "Emergency Revive activated! Run!")
	end

	savePlayer(player)
	return Enum.ProductPurchaseDecision.PurchaseGranted
end
