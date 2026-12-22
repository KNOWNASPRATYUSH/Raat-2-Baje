-- Place in: StarterPlayer/StarterPlayerScripts/FlashlightAndHUD (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")

local player = Players.LocalPlayer
local Remotes = ReplicatedStorage:WaitForChild("RaatRemotes")
local BuyCanteenEvent = Remotes:WaitForChild("BuyCanteen")
local PromptRobuxEvent = Remotes:WaitForChild("PromptRobux")
local ToastEvent = Remotes:WaitForChild("Toast")
local ChooseModeEvent = Remotes:WaitForChild("ChooseMode")

local ls = player:WaitForChild("leaderstats")
local st = player:WaitForChild("HostelState")

local torchOn = true
local isFirstPerson = true
player.CameraMode = Enum.CameraMode.LockFirstPerson

-- Build ScreenGui HUD
local gui = Instance.new("ScreenGui")
gui.Name = "RaatHUD"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local topCard = Instance.new("Frame")
topCard.Size = UDim2.new(0, 260, 0, 105)
topCard.Position = UDim2.new(0, 14, 0, 14)
topCard.BackgroundColor3 = Color3.fromRGB(15, 15, 20)
topCard.BackgroundTransparency = 0.2
topCard.Parent = gui
Instance.new("UICorner", topCard).CornerRadius = UDim.new(0, 12)

local statsLabel = Instance.new("TextLabel")
statsLabel.Size = UDim2.new(1, -16, 1, -12)
statsLabel.Position = UDim2.new(0, 8, 0, 6)
statsLabel.BackgroundTransparency = 1
statsLabel.TextColor3 = Color3.fromRGB(245, 245, 244)
statsLabel.TextXAlignment = Enum.TextXAlignment.Left
statsLabel.TextYAlignment = Enum.TextYAlignment.Top
statsLabel.Font = Enum.Font.GothamBold
statsLabel.TextSize = 14
statsLabel.Parent = topCard

local toastLabel = Instance.new("TextLabel")
toastLabel.Size = UDim2.new(0, 420, 0, 38)
toastLabel.Position = UDim2.new(0.5, -210, 0, 16)
toastLabel.BackgroundColor3 = Color3.fromRGB(24, 24, 27)
toastLabel.TextColor3 = Color3.fromRGB(251, 191, 36)
toastLabel.Font = Enum.Font.GothamBold
toastLabel.TextSize = 14
toastLabel.Visible = false
toastLabel.Parent = gui
Instance.new("UICorner", toastLabel).CornerRadius = UDim.new(0, 16)

-- Top-Right Shop & Torch Buttons
local btnBar = Instance.new("Frame")
btnBar.Size = UDim2.new(0, 310, 0, 40)
btnBar.Position = UDim2.new(1, -324, 0, 14)
btnBar.BackgroundTransparency = 1
btnBar.Parent = gui

local layout = Instance.new("UIListLayout", btnBar)
layout.FillDirection = Enum.FillDirection.Horizontal
layout.HorizontalAlignment = Enum.HorizontalAlignment.Right
layout.Padding = UDim.new(0, 8)

local function makeTopBtn(text, bg)
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(0, 96, 0, 36)
	b.BackgroundColor3 = bg
	b.TextColor3 = Color3.fromRGB(15, 15, 20)
	b.Font = Enum.Font.GothamBold
	b.TextSize = 12
	b.Text = text
	b.Parent = btnBar
	Instance.new("UICorner", b).CornerRadius = UDim.new(0, 10)
	return b
end

local torchBtn = makeTopBtn("Torch [F]", Color3.fromRGB(250, 204, 21))
local canteenBtn = makeTopBtn("Canteen (₹)", Color3.fromRGB(52, 211, 153))
local robuxBtn = makeTopBtn("Robux Shop", Color3.fromRGB(251, 146, 60))

-- Shop Modal
local shopPanel = Instance.new("Frame")
shopPanel.Size = UDim2.new(0, 360, 0, 340)
shopPanel.Position = UDim2.new(0.5, -180, 0.5, -170)
shopPanel.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
shopPanel.Visible = false
shopPanel.Parent = gui
Instance.new("UICorner", shopPanel).CornerRadius = UDim.new(0, 16)

local shopTitle = Instance.new("TextLabel")
shopTitle.Size = UDim2.new(1, -50, 0, 40)
shopTitle.Position = UDim2.new(0, 16, 0, 8)
shopTitle.BackgroundTransparency = 1
shopTitle.TextColor3 = Color3.fromRGB(251, 191, 36)
shopTitle.TextXAlignment = Enum.TextXAlignment.Left
shopTitle.Font = Enum.Font.GothamBold
shopTitle.TextSize = 16
shopTitle.Parent = shopPanel

local closeShop = Instance.new("TextButton")
closeShop.Size = UDim2.new(0, 32, 0, 32)
closeShop.Position = UDim2.new(1, -42, 0, 10)
closeShop.BackgroundColor3 = Color3.fromRGB(63, 63, 70)
closeShop.TextColor3 = Color3.new(1, 1, 1)
closeShop.Text = "X"
closeShop.Font = Enum.Font.GothamBold
closeShop.Parent = shopPanel
Instance.new("UICorner", closeShop).CornerRadius = UDim.new(0, 8)
closeShop.MouseButton1Click:Connect(function()
	shopPanel.Visible = false
end)

local shopList = Instance.new("Frame")
shopList.Size = UDim2.new(1, -24, 1, -60)
shopList.Position = UDim2.new(0, 12, 0, 50)
shopList.BackgroundTransparency = 1
shopList.Parent = shopPanel
local listLayout = Instance.new("UIListLayout", shopList)
listLayout.Padding = UDim.new(0, 8)

local function addShopRow(label, onClick)
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(1, 0, 0, 40)
	b.BackgroundColor3 = Color3.fromRGB(39, 39, 42)
	b.TextColor3 = Color3.fromRGB(244, 244, 245)
	b.Font = Enum.Font.GothamSemibold
	b.TextSize = 12
	b.Text = label
	b.Parent = shopList
	Instance.new("UICorner", b).CornerRadius = UDim.new(0, 10)
	b.MouseButton1Click:Connect(onClick)
end

local function openCanteen()
	for _, c in ipairs(shopList:GetChildren()) do
		if c:IsA("TextButton") then c:Destroy() end
	end
	shopTitle.Text = "Night Canteen (Spend ₹)"
	addShopRow("Duracell Battery (100%) — ₹150", function()
		BuyCanteenEvent:FireServer("battery")
	end)
	addShopRow("Kadak Chai (25s Speed Boost) — ₹200", function()
		BuyCanteenEvent:FireServer("chai")
	end)
	addShopRow("Watchman Bribe (+1 Fuse Key) — ₹1,500", function()
		BuyCanteenEvent:FireServer("key_shortcut")
	end)
	shopPanel.Visible = true
end

local function openRobuxShop()
	for _, c in ipairs(shopList:GetChildren()) do
		if c:IsA("TextButton") then c:Destroy() end
	end
	shopTitle.Text = "VIP & Shortcuts (Robux)"
	addShopRow("+₹2,500 Hostel Cash — 25 R$", function()
		PromptRobuxEvent:FireServer("product", "CASH_2500")
	end)
	addShopRow("Skip Puzzle (+1 Fuse Key) — 49 R$", function()
		PromptRobuxEvent:FireServer("product", "SKIP_KEY")
	end)
	addShopRow("100% Battery + 30s Speed — 15 R$", function()
		PromptRobuxEvent:FireServer("product", "BATTERY_PACK")
	end)
	addShopRow("2x Cash + Infinite Torch (Pass) — 99 R$", function()
		PromptRobuxEvent:FireServer("pass", "INF_FLASHLIGHT_2X")
	end)
	addShopRow("Warden Radar VIP (Pass) — 149 R$", function()
		PromptRobuxEvent:FireServer("pass", "WARDEN_RADAR")
	end)
	shopPanel.Visible = true
end

canteenBtn.MouseButton1Click:Connect(openCanteen)
robuxBtn.MouseButton1Click:Connect(openRobuxShop)

-- Solo vs Multiplayer Start Overlay (only in public servers)
if game.PrivateServerId == "" then
	local modePanel = Instance.new("Frame")
	modePanel.Size = UDim2.new(0, 340, 0, 200)
	modePanel.Position = UDim2.new(0.5, -170, 0.5, -100)
	modePanel.BackgroundColor3 = Color3.fromRGB(18, 18, 22)
	modePanel.Parent = gui
	Instance.new("UICorner", modePanel).CornerRadius = UDim.new(0, 16)

	local mTitle = Instance.new("TextLabel")
	mTitle.Size = UDim2.new(1, -24, 0, 48)
	mTitle.Position = UDim2.new(0, 12, 0, 12)
	mTitle.BackgroundTransparency = 1
	mTitle.TextColor3 = Color3.fromRGB(251, 191, 36)
	mTitle.Font = Enum.Font.GothamBold
	mTitle.TextSize = 18
	mTitle.Text = "Raat 2 Baje — Choose Mode"
	mTitle.Parent = modePanel

	local soloBtn = Instance.new("TextButton")
	soloBtn.Size = UDim2.new(1, -32, 0, 48)
	soloBtn.Position = UDim2.new(0, 16, 0, 72)
	soloBtn.BackgroundColor3 = Color3.fromRGB(59, 130, 246)
	soloBtn.TextColor3 = Color3.new(1, 1, 1)
	soloBtn.Font = Enum.Font.GothamBold
	soloBtn.TextSize = 14
	soloBtn.Text = "SOLO (Private Hostel)"
	soloBtn.Parent = modePanel
	Instance.new("UICorner", soloBtn).CornerRadius = UDim.new(0, 10)
	soloBtn.MouseButton1Click:Connect(function()
		modePanel:Destroy()
		ChooseModeEvent:FireServer("solo")
	end)

	local multiBtn = Instance.new("TextButton")
	multiBtn.Size = UDim2.new(1, -32, 0, 48)
	multiBtn.Position = UDim2.new(0, 16, 0, 132)
	multiBtn.BackgroundColor3 = Color3.fromRGB(16, 185, 129)
	multiBtn.TextColor3 = Color3.fromRGB(15, 15, 20)
	multiBtn.Font = Enum.Font.GothamBold
	multiBtn.TextSize = 14
	multiBtn.Text = "MULTIPLAYER (With Friends)"
	multiBtn.Parent = modePanel
	Instance.new("UICorner", multiBtn).CornerRadius = UDim.new(0, 10)
	multiBtn.MouseButton1Click:Connect(function()
		modePanel:Destroy()
		ChooseModeEvent:FireServer("multiplayer")
	end)
end

-- Attach Flashlight to Head
local currentSpotLight = nil
local function attachTorch(char)
	local head = char:WaitForChild("Head", 5)
	if not head then return end
	local sl = Instance.new("SpotLight")
	sl.Range = 45
	sl.Angle = 55
	sl.Brightness = 2.6
	sl.Color = Color3.fromRGB(255, 245, 215)
	sl.Enabled = torchOn
	sl.Parent = head
	currentSpotLight = sl
end

if player.Character then attachTorch(player.Character) end
player.CharacterAdded:Connect(attachTorch)

local function toggleTorch()
	torchOn = not torchOn
	if currentSpotLight then
		currentSpotLight.Enabled = torchOn and st.Battery.Value > 0
	end
end
torchBtn.MouseButton1Click:Connect(toggleTorch)

UserInputService.InputBegan:Connect(function(input, gp)
	if gp then return end
	if input.KeyCode == Enum.KeyCode.F then
		toggleTorch()
	elseif input.KeyCode == Enum.KeyCode.V then
		isFirstPerson = not isFirstPerson
		player.CameraMode = isFirstPerson and Enum.CameraMode.LockFirstPerson or Enum.CameraMode.Classic
	end
end)

ToastEvent.OnClientEvent:Connect(function(msg)
	toastLabel.Text = msg
	toastLabel.Visible = true
	task.delay(3, function()
		toastLabel.Visible = false
	end)
end)

-- Battery Drain & HUD Update
RunService.RenderStepped:Connect(function(dt)
	if torchOn and not st.HasInfiniteBattery.Value and st.Battery.Value > 0 then
		st.Battery.Value = math.max(0, st.Battery.Value - dt * 1.4)
		if st.Battery.Value <= 0 and currentSpotLight then
			currentSpotLight.Enabled = false
		end
	elseif currentSpotLight then
		currentSpotLight.Enabled = torchOn
	end

	local radarTxt = ""
	if st.HasRadar.Value then
		local warden = workspace:FindFirstChild("HostelMap") and workspace.HostelMap:FindFirstChild("Warden")
		local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
		if warden and warden.PrimaryPart and hrp then
			local dist = math.floor((warden.PrimaryPart.Position - hrp.Position).Magnitude)
			radarTxt = "\nWarden Radar: " .. dist .. " studs"
		end
	end

	local batText = st.HasInfiniteBattery.Value and "INF" or (math.floor(st.Battery.Value) .. "%")
	statsLabel.Text = string.format(
		"Raat 2 Baje | Escapes: %d\nCash: ₹%d | Keys: %d/3\nTorch Battery: %s%s",
		ls.Escapes.Value, ls.Rupees.Value, st.FuseKeys.Value, batText, radarTxt
	)
end)
