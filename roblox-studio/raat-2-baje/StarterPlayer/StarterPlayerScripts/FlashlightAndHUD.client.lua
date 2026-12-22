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
local OpenShopEvent = Remotes:WaitForChild("OpenShop")
local CaughtEvent = Remotes:WaitForChild("PlayerCaught")

local ls = player:WaitForChild("leaderstats")
local st = player:WaitForChild("HostelState")

local torchOn = true
local isFirstPerson = true
local stamina = 100
local sprinting = false
player.CameraMode = Enum.CameraMode.LockFirstPerson

local gui = Instance.new("ScreenGui")
gui.Name = "RaatHUD"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.Parent = player:WaitForChild("PlayerGui")

-- Red Horror Terror Vignette Overlay
local terrorOverlay = Instance.new("Frame")
terrorOverlay.Size = UDim2.new(1, 0, 1, 0)
terrorOverlay.BackgroundColor3 = Color3.fromRGB(185, 15, 15)
terrorOverlay.BackgroundTransparency = 1
terrorOverlay.BorderSizePixel = 0
terrorOverlay.ZIndex = 1
terrorOverlay.Parent = gui

-- Top-Left Player Status Card
local topCard = Instance.new("Frame")
topCard.Size = UDim2.new(0, 268, 0, 118)
topCard.Position = UDim2.new(0, 14, 0, 36)
topCard.BackgroundColor3 = Color3.fromRGB(14, 14, 18)
topCard.BackgroundTransparency = 0.2
topCard.ZIndex = 2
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
statsLabel.TextSize = 13
statsLabel.ZIndex = 3
statsLabel.Parent = topCard

local toastLabel = Instance.new("TextLabel")
toastLabel.Size = UDim2.new(0, 440, 0, 38)
toastLabel.Position = UDim2.new(0.5, -220, 0, 36)
toastLabel.BackgroundColor3 = Color3.fromRGB(24, 24, 27)
toastLabel.TextColor3 = Color3.fromRGB(251, 191, 36)
toastLabel.Font = Enum.Font.GothamBold
toastLabel.TextSize = 14
toastLabel.Visible = false
toastLabel.ZIndex = 4
toastLabel.Parent = gui
Instance.new("UICorner", toastLabel).CornerRadius = UDim.new(0, 16)

-- Top-Right Action Bar
local btnBar = Instance.new("Frame")
btnBar.Size = UDim2.new(0, 310, 0, 40)
btnBar.Position = UDim2.new(1, -324, 0, 36)
btnBar.BackgroundTransparency = 1
btnBar.ZIndex = 2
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
	b.ZIndex = 3
	b.Parent = btnBar
	Instance.new("UICorner", b).CornerRadius = UDim.new(0, 10)
	return b
end

local torchBtn = makeTopBtn("Torch [F]", Color3.fromRGB(250, 204, 21))
local canteenBtn = makeTopBtn("Canteen (₹)", Color3.fromRGB(52, 211, 153))
local robuxBtn = makeTopBtn("Robux Shop", Color3.fromRGB(251, 146, 60))

-- Shop Modal
local shopPanel = Instance.new("Frame")
shopPanel.Size = UDim2.new(0, 370, 0, 350)
shopPanel.Position = UDim2.new(0.5, -185, 0.5, -175)
shopPanel.BackgroundColor3 = Color3.fromRGB(20, 20, 25)
shopPanel.Visible = false
shopPanel.ZIndex = 5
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
shopTitle.ZIndex = 6
shopTitle.Parent = shopPanel

local closeShop = Instance.new("TextButton")
closeShop.Size = UDim2.new(0, 32, 0, 32)
closeShop.Position = UDim2.new(1, -42, 0, 10)
closeShop.BackgroundColor3 = Color3.fromRGB(63, 63, 70)
closeShop.TextColor3 = Color3.new(1, 1, 1)
closeShop.Text = "X"
closeShop.Font = Enum.Font.GothamBold
closeShop.ZIndex = 6
closeShop.Parent = shopPanel
Instance.new("UICorner", closeShop).CornerRadius = UDim.new(0, 8)
closeShop.MouseButton1Click:Connect(function()
	shopPanel.Visible = false
end)

local shopList = Instance.new("Frame")
shopList.Size = UDim2.new(1, -24, 1, -60)
shopList.Position = UDim2.new(0, 12, 0, 50)
shopList.BackgroundTransparency = 1
shopList.ZIndex = 6
shopList.Parent = shopPanel
local listLayout = Instance.new("UIListLayout", shopList)
listLayout.Padding = UDim.new(0, 8)

local function addShopRow(label, onClick)
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(1, 0, 0, 42)
	b.BackgroundColor3 = Color3.fromRGB(39, 39, 42)
	b.TextColor3 = Color3.fromRGB(244, 244, 245)
	b.Font = Enum.Font.GothamSemibold
	b.TextSize = 12
	b.Text = label
	b.ZIndex = 7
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
	addShopRow("Kadak Chai (25s Unlimited Sprint) — ₹200", function()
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
OpenShopEvent.OnClientEvent:Connect(function(kind)
	if kind == "canteen" then openCanteen() else openRobuxShop() end
end)

-- Caught / Jumpscare Screen with Instant Revive
local caughtPanel = Instance.new("Frame")
caughtPanel.Size = UDim2.new(0, 360, 0, 210)
caughtPanel.Position = UDim2.new(0.5, -180, 0.5, -105)
caughtPanel.BackgroundColor3 = Color3.fromRGB(30, 10, 12)
caughtPanel.Visible = false
caughtPanel.ZIndex = 8
caughtPanel.Parent = gui
Instance.new("UICorner", caughtPanel).CornerRadius = UDim.new(0, 16)

local cTitle = Instance.new("TextLabel")
cTitle.Size = UDim2.new(1, -24, 0, 50)
cTitle.Position = UDim2.new(0, 12, 0, 14)
cTitle.BackgroundTransparency = 1
cTitle.TextColor3 = Color3.fromRGB(248, 113, 113)
cTitle.Font = Enum.Font.GothamBlack
cTitle.TextSize = 20
cTitle.Text = "THE WARDEN CAUGHT YOU!"
cTitle.ZIndex = 9
cTitle.Parent = caughtPanel

local cSub = Instance.new("TextLabel")
cSub.Size = UDim2.new(1, -24, 0, 40)
cSub.Position = UDim2.new(0, 12, 0, 62)
cSub.BackgroundTransparency = 1
cSub.TextColor3 = Color3.fromRGB(228, 228, 231)
cSub.Font = Enum.Font.Gotham
cSub.TextSize = 13
cSub.Text = "Respawning in Room 100... or Revive Now!"
cSub.ZIndex = 9
cSub.Parent = caughtPanel

local revBtn = Instance.new("TextButton")
revBtn.Size = UDim2.new(1, -32, 0, 48)
revBtn.Position = UDim2.new(0, 16, 0, 125)
revBtn.BackgroundColor3 = Color3.fromRGB(251, 146, 60)
revBtn.TextColor3 = Color3.fromRGB(15, 15, 20)
revBtn.Font = Enum.Font.GothamBold
revBtn.TextSize = 14
revBtn.Text = "Emergency Revive (35 R$)"
revBtn.ZIndex = 9
revBtn.Parent = caughtPanel
Instance.new("UICorner", revBtn).CornerRadius = UDim.new(0, 10)
revBtn.MouseButton1Click:Connect(function()
	PromptRobuxEvent:FireServer("product", "REVIVE")
end)

CaughtEvent.OnClientEvent:Connect(function()
	caughtPanel.Visible = true
	task.delay(4.5, function()
		caughtPanel.Visible = false
	end)
end)

-- Themed Lobby Mode Selector (Room 100 Briefing)
if not Remotes:WaitForChild("IsPrivateServer").Value then
	local modePanel = Instance.new("Frame")
	modePanel.Size = UDim2.new(0, 380, 0, 260)
	modePanel.Position = UDim2.new(0.5, -190, 0.5, -130)
	modePanel.BackgroundColor3 = Color3.fromRGB(16, 16, 20)
	modePanel.ZIndex = 10
	modePanel.Parent = gui
	Instance.new("UICorner", modePanel).CornerRadius = UDim.new(0, 16)

	local mTitle = Instance.new("TextLabel")
	mTitle.Size = UDim2.new(1, -24, 0, 42)
	mTitle.Position = UDim2.new(0, 12, 0, 12)
	mTitle.BackgroundTransparency = 1
	mTitle.TextColor3 = Color3.fromRGB(251, 191, 36)
	mTitle.Font = Enum.Font.GothamBlack
	mTitle.TextSize = 20
	mTitle.Text = "RAAT 2 BAJE — BLOCK-C HOSTEL"
	mTitle.ZIndex = 11
	mTitle.Parent = modePanel

	local mDesc = Instance.new("TextLabel")
	mDesc.Size = UDim2.new(1, -32, 0, 56)
	mDesc.Position = UDim2.new(0, 16, 0, 54)
	mDesc.BackgroundTransparency = 1
	mDesc.TextColor3 = Color3.fromRGB(212, 212, 216)
	mDesc.TextWrapped = true
	mDesc.Font = Enum.Font.Gotham
	mDesc.TextSize = 12
	mDesc.Text = "1:59 AM. Power cut. Find 3 Fuse Keys in Rooms 101-104 to unlock the Rooftop Exit. Room 100 is safe—do not let the Warden catch you."
	mDesc.ZIndex = 11
	mDesc.Parent = modePanel

	local soloBtn = Instance.new("TextButton")
	soloBtn.Size = UDim2.new(1, -32, 0, 46)
	soloBtn.Position = UDim2.new(0, 16, 0, 124)
	soloBtn.BackgroundColor3 = Color3.fromRGB(59, 130, 246)
	soloBtn.TextColor3 = Color3.new(1, 1, 1)
	soloBtn.Font = Enum.Font.GothamBold
	soloBtn.TextSize = 14
	soloBtn.Text = "SOLO (Private Hostel)"
	soloBtn.ZIndex = 11
	soloBtn.Parent = modePanel
	Instance.new("UICorner", soloBtn).CornerRadius = UDim.new(0, 10)
	soloBtn.MouseButton1Click:Connect(function()
		modePanel:Destroy()
		ChooseModeEvent:FireServer("solo")
	end)

	local multiBtn = Instance.new("TextButton")
	multiBtn.Size = UDim2.new(1, -32, 0, 46)
	multiBtn.Position = UDim2.new(0, 16, 0, 182)
	multiBtn.BackgroundColor3 = Color3.fromRGB(16, 185, 129)
	multiBtn.TextColor3 = Color3.fromRGB(15, 15, 20)
	multiBtn.Font = Enum.Font.GothamBold
	multiBtn.TextSize = 14
	multiBtn.Text = "MULTIPLAYER (With Friends)"
	multiBtn.ZIndex = 11
	multiBtn.Parent = modePanel
	Instance.new("UICorner", multiBtn).CornerRadius = UDim.new(0, 10)
	multiBtn.MouseButton1Click:Connect(function()
		modePanel:Destroy()
		ChooseModeEvent:FireServer("multiplayer")
	end)
end

-- Attach Phone Flashlight
local currentSpotLight = nil
local function attachTorch(char)
	local head = char:WaitForChild("Head", 5)
	if not head then return end
	local sl = Instance.new("SpotLight")
	sl.Range = 48
	sl.Angle = 58
	sl.Brightness = 2.8
	sl.Color = Color3.fromRGB(255, 245, 215)
	sl.Enabled = torchOn
	sl.Parent = head
	currentSpotLight = sl
end

if player.Character then attachTorch(player.Character) end
player.CharacterAdded:Connect(attachTorch)

local function toggleTorch()
	torchOn = not torchOn
end
torchBtn.MouseButton1Click:Connect(toggleTorch)

UserInputService.InputBegan:Connect(function(input, gp)
	if gp then return end
	if input.KeyCode == Enum.KeyCode.F then
		toggleTorch()
	elseif input.KeyCode == Enum.KeyCode.V then
		isFirstPerson = not isFirstPerson
		player.CameraMode = isFirstPerson and Enum.CameraMode.LockFirstPerson or Enum.CameraMode.Classic
	elseif input.KeyCode == Enum.KeyCode.LeftShift then
		sprinting = true
	end
end)

UserInputService.InputEnded:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.LeftShift then
		sprinting = false
	end
end)

ToastEvent.OnClientEvent:Connect(function(msg)
	toastLabel.Text = msg
	toastLabel.Visible = true
	task.delay(3.2, function()
		toastLabel.Visible = false
	end)
end)

RunService.RenderStepped:Connect(function(dt)
	-- Battery & Low-Battery Flicker
	if torchOn and not st.HasInfiniteBattery.Value and st.Battery.Value > 0 then
		st.Battery.Value = math.max(0, st.Battery.Value - dt * 1.35)
	end
	if currentSpotLight then
		if not torchOn or st.Battery.Value <= 0 then
			currentSpotLight.Enabled = false
		elseif st.Battery.Value < 20 and math.random() < 0.14 then
			currentSpotLight.Enabled = false
		else
			currentSpotLight.Enabled = true
		end
	end

	-- Sprint & Stamina
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if hum then
		if st.HasSpeedChai.Value then
			hum.WalkSpeed = 25
			stamina = 100
		elseif sprinting and stamina > 4 then
			hum.WalkSpeed = 23
			stamina = math.max(0, stamina - dt * 26)
		else
			hum.WalkSpeed = 16
			stamina = math.min(100, stamina + dt * 18)
		end
	end

	-- Warden Terror Vignette & Radar
	local warden = workspace:FindFirstChild("HostelMap") and workspace.HostelMap:FindFirstChild("Warden")
	local radarTxt = ""
	if warden and warden.PrimaryPart and hrp then
		local dist = (warden.PrimaryPart.Position - hrp.Position).Magnitude
		if dist < 32 and hrp.Position.X > -48 then
			local pulse = 0.5 + 0.5 * math.sin(os.clock() * (14 - dist * 0.25))
			local intensity = math.clamp((32 - dist) / 32, 0, 1)
			terrorOverlay.BackgroundTransparency = 1 - (0.38 * intensity * pulse)
		else
			terrorOverlay.BackgroundTransparency = 1
		end
		if st.HasRadar.Value then
			radarTxt = "\nWarden Radar: " .. math.floor(dist) .. " studs"
		end
	else
		terrorOverlay.BackgroundTransparency = 1
	end

	local batText = st.HasInfiniteBattery.Value and "INF" or (math.floor(st.Battery.Value) .. "%")
	local zone = (hrp and hrp.Position.X < -48) and "ROOM 100 (SAFE)" or "BLOCK-C CORRIDOR"
	statsLabel.Text = string.format(
		"RAAT 2 BAJE | %s\nCash: ₹%d | Keys: %d/3 | Escapes: %d\nTorch: %s | Stamina: %d%%%s",
		zone, ls.Rupees.Value, st.FuseKeys.Value, ls.Escapes.Value, batText, math.floor(stamina), radarTxt
	)
end)
