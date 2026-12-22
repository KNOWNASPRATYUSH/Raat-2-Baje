-- Place in: StarterPlayer/StarterPlayerScripts/FlashlightAndHUD (LocalScript)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")

local player = Players.LocalPlayer
local Remotes = ReplicatedStorage:WaitForChild("RaatRemotes")
local BuyCanteenEvent = Remotes:WaitForChild("BuyCanteen")
local PromptRobuxEvent = Remotes:WaitForChild("PromptRobux")
local ToastEvent = Remotes:WaitForChild("Toast")
local ChooseModeEvent = Remotes:WaitForChild("ChooseMode")
local OpenShopEvent = Remotes:WaitForChild("OpenShop")
local CaughtEvent = Remotes:WaitForChild("PlayerCaught")
local EscapeEvent = Remotes:WaitForChild("PlayerEscaped")

local ls = player:WaitForChild("leaderstats")
local st = player:WaitForChild("HostelState")

-- Ambient Horror Audio using Roblox Audio API (AudioPlayer -> Wire -> AudioDeviceOutput)
pcall(function()
	local ap = Instance.new("AudioPlayer")
	ap.Name = "AmbiencePlayer"
	ap.Asset = "rbxassetid://134959834418523"
	ap.Looping = true
	ap.Volume = 0.28
	ap.Parent = SoundService
	local out = Instance.new("AudioDeviceOutput")
	out.Parent = SoundService
	local wire = Instance.new("Wire")
	wire.SourceInstance = ap
	wire.TargetInstance = out
	wire.Parent = SoundService
	ap:Play()
end)

local torchOn = true
local isFirstPerson = true
local stamina = 100
local sprinting = false
local modalOpenCount = 0

local function syncCameraLock()
	if modalOpenCount > 0 then
		player.CameraMode = Enum.CameraMode.Classic
		UserInputService.MouseBehavior = Enum.MouseBehavior.Default
		UserInputService.MouseIconEnabled = true
	else
		player.CameraMode = isFirstPerson and Enum.CameraMode.LockFirstPerson or Enum.CameraMode.Classic
	end
end

local gui = Instance.new("ScreenGui")
gui.Name = "RaatHUD"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.Parent = player:WaitForChild("PlayerGui")

-- Soft Radial Edge Horror Vignette (4 edge bars, never blinds center!)
local function makeEdge(size, pos, anchor)
	local f = Instance.new("Frame")
	f.Size = size
	f.Position = pos
	f.AnchorPoint = anchor
	f.BackgroundColor3 = Color3.fromRGB(160, 12, 16)
	f.BackgroundTransparency = 1
	f.BorderSizePixel = 0
	f.ZIndex = 1
	f.Parent = gui
	return f
end
local vTop = makeEdge(UDim2.new(1, 0, 0, 56), UDim2.new(0, 0, 0, 0), Vector2.new(0, 0))
local vBot = makeEdge(UDim2.new(1, 0, 0, 56), UDim2.new(0, 0, 1, 0), Vector2.new(0, 1))
local vLeft = makeEdge(UDim2.new(0, 48, 1, 0), UDim2.new(0, 0, 0, 0), Vector2.new(0, 0))
local vRight = makeEdge(UDim2.new(0, 48, 1, 0), UDim2.new(1, 0, 0, 0), Vector2.new(1, 0))

-- Hiding Almirah Slats Overlay
local hideFrame = Instance.new("Frame")
hideFrame.Size = UDim2.new(1, 0, 1, 0)
hideFrame.BackgroundColor3 = Color3.fromRGB(6, 8, 12)
hideFrame.BackgroundTransparency = 0.35
hideFrame.Visible = false
hideFrame.ZIndex = 2
hideFrame.Parent = gui
for i = 0, 5 do
	local slat = Instance.new("Frame")
	slat.Size = UDim2.new(1, 0, 0.08, 0)
	slat.Position = UDim2.new(0, 0, i * 0.17, 0)
	slat.BackgroundColor3 = Color3.fromRGB(10, 12, 14)
	slat.BorderSizePixel = 0
	slat.ZIndex = 2
	slat.Parent = hideFrame
end
local hideLabel = Instance.new("TextLabel")
hideLabel.Size = UDim2.new(0, 320, 0, 34)
hideLabel.Position = UDim2.new(0.5, -160, 0.78, 0)
hideLabel.BackgroundTransparency = 1
hideLabel.TextColor3 = Color3.fromRGB(110, 231, 183)
hideLabel.Font = Enum.Font.GothamBold
hideLabel.TextSize = 15
hideLabel.Text = "HIDDEN IN ALMIRAH — Press [E] to exit"
hideLabel.ZIndex = 3
hideLabel.Parent = hideFrame

-- Center Crosshair Dot (1st-person)
local dot = Instance.new("Frame")
dot.Size = UDim2.new(0, 5, 0, 5)
dot.Position = UDim2.new(0.5, -2, 0.5, -2)
dot.BackgroundColor3 = Color3.fromRGB(255, 255, 255)
dot.BackgroundTransparency = 0.45
dot.ZIndex = 2
dot.Parent = gui
Instance.new("UICorner", dot).CornerRadius = UDim.new(1, 0)

-- Top-Center Objective Banner
local objCard = Instance.new("Frame")
objCard.Size = UDim2.new(0, 360, 0, 42)
objCard.Position = UDim2.new(0.5, -180, 0, 22)
objCard.BackgroundColor3 = Color3.fromRGB(12, 12, 16)
objCard.BackgroundTransparency = 0.22
objCard.ZIndex = 3
objCard.Parent = gui
Instance.new("UICorner", objCard).CornerRadius = UDim.new(0, 12)
local objStroke = Instance.new("UIStroke", objCard)
objStroke.Color = Color3.fromRGB(245, 158, 11)
objStroke.Thickness = 1.2
objStroke.Transparency = 0.35

local objLabel = Instance.new("TextLabel")
objLabel.Size = UDim2.new(1, -18, 1, 0)
objLabel.Position = UDim2.new(0, 9, 0, 0)
objLabel.BackgroundTransparency = 1
objLabel.TextColor3 = Color3.fromRGB(254, 243, 199)
objLabel.Font = Enum.Font.GothamBold
objLabel.TextSize = 13
objLabel.ZIndex = 4
objLabel.Parent = objCard

-- Bottom-Left Compact Vitals Panel (Bars!)
local vitals = Instance.new("Frame")
vitals.Size = UDim2.new(0, 232, 0, 110)
vitals.Position = UDim2.new(0, 16, 1, -126)
vitals.BackgroundColor3 = Color3.fromRGB(12, 12, 16)
vitals.BackgroundTransparency = 0.22
vitals.ZIndex = 3
vitals.Parent = gui
Instance.new("UICorner", vitals).CornerRadius = UDim.new(0, 14)

local function makeBar(y, title, col)
	local t = Instance.new("TextLabel")
	t.Size = UDim2.new(0, 58, 0, 14)
	t.Position = UDim2.new(0, 12, 0, y)
	t.BackgroundTransparency = 1
	t.TextColor3 = Color3.fromRGB(212, 212, 216)
	t.Font = Enum.Font.GothamBold
	t.TextSize = 10
	t.TextXAlignment = Enum.TextXAlignment.Left
	t.Text = title
	t.ZIndex = 4
	t.Parent = vitals

	local bg = Instance.new("Frame")
	bg.Size = UDim2.new(1, -86, 0, 8)
	bg.Position = UDim2.new(0, 72, 0, y + 3)
	bg.BackgroundColor3 = Color3.fromRGB(39, 39, 42)
	bg.BorderSizePixel = 0
	bg.ZIndex = 4
	bg.Parent = vitals
	Instance.new("UICorner", bg).CornerRadius = UDim.new(1, 0)

	local fill = Instance.new("Frame")
	fill.Size = UDim2.new(1, 0, 1, 0)
	fill.BackgroundColor3 = col
	fill.BorderSizePixel = 0
	fill.ZIndex = 5
	fill.Parent = bg
	Instance.new("UICorner", fill).CornerRadius = UDim.new(1, 0)
	return fill
end

local topMeta = Instance.new("TextLabel")
topMeta.Size = UDim2.new(1, -24, 0, 22)
topMeta.Position = UDim2.new(0, 12, 0, 10)
topMeta.BackgroundTransparency = 1
topMeta.TextColor3 = Color3.fromRGB(251, 191, 36)
topMeta.Font = Enum.Font.GothamBlack
topMeta.TextSize = 13
topMeta.TextXAlignment = Enum.TextXAlignment.Left
topMeta.ZIndex = 4
topMeta.Parent = vitals

local torchFill = makeBar(40, "TORCH", Color3.fromRGB(250, 204, 21))
local stamFill = makeBar(62, "STAMINA", Color3.fromRGB(56, 189, 248))

local bpmLabel = Instance.new("TextLabel")
bpmLabel.Size = UDim2.new(1, -24, 0, 18)
bpmLabel.Position = UDim2.new(0, 12, 0, 84)
bpmLabel.BackgroundTransparency = 1
bpmLabel.TextColor3 = Color3.fromRGB(161, 161, 170)
bpmLabel.Font = Enum.Font.GothamBold
bpmLabel.TextSize = 11
bpmLabel.TextXAlignment = Enum.TextXAlignment.Left
bpmLabel.ZIndex = 4
bpmLabel.Parent = vitals

-- Top-Right Compact Controls Bar
local btnBar = Instance.new("Frame")
btnBar.Size = UDim2.new(0, 340, 0, 36)
btnBar.Position = UDim2.new(1, -354, 0, 22)
btnBar.BackgroundTransparency = 1
btnBar.ZIndex = 3
btnBar.Parent = gui
local lay = Instance.new("UIListLayout", btnBar)
lay.FillDirection = Enum.FillDirection.Horizontal
lay.HorizontalAlignment = Enum.HorizontalAlignment.Right
lay.Padding = UDim.new(0, 6)

local function makeBtn(txt, bg, w)
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(0, w or 82, 0, 32)
	b.BackgroundColor3 = bg
	b.TextColor3 = Color3.fromRGB(14, 14, 18)
	b.Font = Enum.Font.GothamBold
	b.TextSize = 11
	b.Text = txt
	b.ZIndex = 4
	b.Parent = btnBar
	Instance.new("UICorner", b).CornerRadius = UDim.new(0, 9)
	return b
end

local torchBtn = makeBtn("Torch [F]", Color3.fromRGB(250, 204, 21), 74)
local povBtn = makeBtn("POV [V]", Color3.fromRGB(212, 212, 216), 62)
local canteenBtn = makeBtn("Canteen ₹", Color3.fromRGB(52, 211, 153), 78)
local robuxBtn = makeBtn("Shop R$", Color3.fromRGB(251, 146, 60), 70)

-- Toast Pill
local toastLabel = Instance.new("TextLabel")
toastLabel.Size = UDim2.new(0, 420, 0, 34)
toastLabel.Position = UDim2.new(0.5, -210, 0, 74)
toastLabel.BackgroundColor3 = Color3.fromRGB(20, 20, 26)
toastLabel.TextColor3 = Color3.fromRGB(251, 191, 36)
toastLabel.Font = Enum.Font.GothamBold
toastLabel.TextSize = 13
toastLabel.Visible = false
toastLabel.ZIndex = 6
toastLabel.Parent = gui
Instance.new("UICorner", toastLabel).CornerRadius = UDim.new(1, 0)

-- Shop Modal (Unlocks Mouse cleanly!)
local shopPanel = Instance.new("Frame")
shopPanel.Size = UDim2.new(0, 370, 0, 340)
shopPanel.Position = UDim2.new(0.5, -185, 0.5, -170)
shopPanel.BackgroundColor3 = Color3.fromRGB(18, 18, 22)
shopPanel.Visible = false
shopPanel.ZIndex = 8
shopPanel.Parent = gui
Instance.new("UICorner", shopPanel).CornerRadius = UDim.new(0, 16)
Instance.new("UIStroke", shopPanel).Color = Color3.fromRGB(63, 63, 70)

local shopTitle = Instance.new("TextLabel")
shopTitle.Size = UDim2.new(1, -54, 0, 38)
shopTitle.Position = UDim2.new(0, 16, 0, 8)
shopTitle.BackgroundTransparency = 1
shopTitle.TextColor3 = Color3.fromRGB(251, 191, 36)
shopTitle.TextXAlignment = Enum.TextXAlignment.Left
shopTitle.Font = Enum.Font.GothamBlack
shopTitle.TextSize = 15
shopTitle.ZIndex = 9
shopTitle.Parent = shopPanel

local closeShop = Instance.new("TextButton")
closeShop.Size = UDim2.new(0, 30, 0, 30)
closeShop.Position = UDim2.new(1, -40, 0, 10)
closeShop.BackgroundColor3 = Color3.fromRGB(63, 63, 70)
closeShop.TextColor3 = Color3.new(1, 1, 1)
closeShop.Text = "X"
closeShop.Modal = true
closeShop.Font = Enum.Font.GothamBold
closeShop.ZIndex = 9
closeShop.Parent = shopPanel
Instance.new("UICorner", closeShop).CornerRadius = UDim.new(0, 8)
closeShop.MouseButton1Click:Connect(function()
	if shopPanel.Visible then
		shopPanel.Visible = false
		modalOpenCount = math.max(0, modalOpenCount - 1)
		syncCameraLock()
	end
end)

local shopList = Instance.new("Frame")
shopList.Size = UDim2.new(1, -24, 1, -60)
shopList.Position = UDim2.new(0, 12, 0, 50)
shopList.BackgroundTransparency = 1
shopList.ZIndex = 9
shopList.Parent = shopPanel
local slLay = Instance.new("UIListLayout", shopList)
slLay.Padding = UDim.new(0, 8)

local function addRow(label, cb)
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(1, 0, 0, 42)
	b.BackgroundColor3 = Color3.fromRGB(32, 32, 38)
	b.TextColor3 = Color3.fromRGB(244, 244, 245)
	b.Font = Enum.Font.GothamSemibold
	b.TextSize = 12
	b.Text = label
	b.Modal = true
	b.ZIndex = 10
	b.Parent = shopList
	Instance.new("UICorner", b).CornerRadius = UDim.new(0, 10)
	b.MouseButton1Click:Connect(cb)
end

local function openShop(kind)
	if not shopPanel.Visible then
		modalOpenCount += 1
		syncCameraLock()
	end
	for _, c in ipairs(shopList:GetChildren()) do
		if c:IsA("TextButton") then c:Destroy() end
	end
	if kind == "canteen" then
		shopTitle.Text = "Night Canteen (Spend ₹)"
		addRow("Duracell Battery (100%) — ₹150", function() BuyCanteenEvent:FireServer("battery") end)
		addRow("Kadak Chai (25s Sprint) — ₹200", function() BuyCanteenEvent:FireServer("chai") end)
		addRow("Watchman Bribe (+1 Key) — ₹1,500", function() BuyCanteenEvent:FireServer("key_shortcut") end)
	else
		shopTitle.Text = "VIP & Shortcuts (Robux)"
		addRow("+₹2,500 Hostel Cash — 25 R$", function() PromptRobuxEvent:FireServer("product", "CASH_2500") end)
		addRow("Skip Room (+1 Fuse Key) — 49 R$", function() PromptRobuxEvent:FireServer("product", "SKIP_KEY") end)
		addRow("Battery + 30s Speed Chai — 15 R$", function() PromptRobuxEvent:FireServer("product", "BATTERY_PACK") end)
		addRow("2x Cash + Infinite Torch (Pass) — 99 R$", function() PromptRobuxEvent:FireServer("pass", "INF_FLASHLIGHT_2X") end)
		addRow("Warden Radar VIP (Pass) — 149 R$", function() PromptRobuxEvent:FireServer("pass", "WARDEN_RADAR") end)
	end
	shopPanel.Visible = true
end

canteenBtn.MouseButton1Click:Connect(function() openShop("canteen") end)
robuxBtn.MouseButton1Click:Connect(function() openShop("robux") end)
OpenShopEvent.OnClientEvent:Connect(openShop)

-- Fast Caught / Jumpscare Banner (1.5s respawn!)
local caughtPanel = Instance.new("Frame")
caughtPanel.Size = UDim2.new(0, 340, 0, 150)
caughtPanel.Position = UDim2.new(0.5, -170, 0.5, -75)
caughtPanel.BackgroundColor3 = Color3.fromRGB(38, 10, 12)
caughtPanel.Visible = false
caughtPanel.ZIndex = 12
caughtPanel.Parent = gui
Instance.new("UICorner", caughtPanel).CornerRadius = UDim.new(0, 16)

local cTitle = Instance.new("TextLabel")
cTitle.Size = UDim2.new(1, -20, 0, 44)
cTitle.Position = UDim2.new(0, 10, 0, 14)
cTitle.BackgroundTransparency = 1
cTitle.TextColor3 = Color3.fromRGB(248, 113, 113)
cTitle.Font = Enum.Font.GothamBlack
cTitle.TextSize = 20
cTitle.Text = "CAUGHT BY THE WARDEN"
cTitle.ZIndex = 13
cTitle.Parent = caughtPanel

local revBtn = Instance.new("TextButton")
revBtn.Size = UDim2.new(1, -36, 0, 44)
revBtn.Position = UDim2.new(0, 18, 0, 82)
revBtn.BackgroundColor3 = Color3.fromRGB(251, 146, 60)
revBtn.TextColor3 = Color3.fromRGB(15, 15, 20)
revBtn.Font = Enum.Font.GothamBold
revBtn.TextSize = 13
revBtn.Text = "Emergency Revive (35 R$)"
revBtn.Modal = true
revBtn.ZIndex = 13
revBtn.Parent = caughtPanel
Instance.new("UICorner", revBtn).CornerRadius = UDim.new(0, 10)
revBtn.MouseButton1Click:Connect(function() PromptRobuxEvent:FireServer("product", "REVIVE") end)

CaughtEvent.OnClientEvent:Connect(function()
	caughtPanel.Visible = true
	modalOpenCount += 1
	syncCameraLock()
	task.delay(1.8, function()
		if caughtPanel.Visible then
			caughtPanel.Visible = false
			modalOpenCount = math.max(0, modalOpenCount - 1)
			syncCameraLock()
		end
	end)
end)

EscapeEvent.OnClientEvent:Connect(function(total)
	toastLabel.Text = "ESCAPED BLOCK-C! Total Escapes: " .. total .. " (+₹500)"
	toastLabel.Visible = true
	task.delay(4, function() toastLabel.Visible = false end)
end)

-- Kamla-style Short Story Intro + Mode Selector in Room 100 Lobby (Mouse cleanly unlocked!)
local function showModeSelector()
	if Remotes:WaitForChild("IsPrivateServer").Value then
		syncCameraLock()
		return
	end

	local modePanel = Instance.new("Frame")
	modePanel.Size = UDim2.new(0, 390, 0, 260)
	modePanel.Position = UDim2.new(0.5, -195, 0.5, -130)
	modePanel.BackgroundColor3 = Color3.fromRGB(14, 14, 18)
	modePanel.ZIndex = 14
	modePanel.Parent = gui
	Instance.new("UICorner", modePanel).CornerRadius = UDim.new(0, 18)
	local ms = Instance.new("UIStroke", modePanel)
	ms.Color = Color3.fromRGB(245, 158, 11)
	ms.Thickness = 1.5

	local mTitle = Instance.new("TextLabel")
	mTitle.Size = UDim2.new(1, -24, 0, 40)
	mTitle.Position = UDim2.new(0, 12, 0, 14)
	mTitle.BackgroundTransparency = 1
	mTitle.TextColor3 = Color3.fromRGB(251, 191, 36)
	mTitle.Font = Enum.Font.GothamBlack
	mTitle.TextSize = 22
	mTitle.Text = "RAAT 2 BAJE"
	mTitle.ZIndex = 15
	mTitle.Parent = modePanel

	local mDesc = Instance.new("TextLabel")
	mDesc.Size = UDim2.new(1, -36, 0, 56)
	mDesc.Position = UDim2.new(0, 18, 0, 54)
	mDesc.BackgroundTransparency = 1
	mDesc.TextColor3 = Color3.fromRGB(212, 212, 216)
	mDesc.TextWrapped = true
	mDesc.Font = Enum.Font.Gotham
	mDesc.TextSize = 12
	mDesc.Text = "BLOCK-C HOSTEL • 2:00 AM\nFind 3 Fuse Keys in Rooms 101-104.\nHide in Steel Almirahs [E] • Sprint [Shift] • Torch [F]"
	mDesc.ZIndex = 15
	mDesc.Parent = modePanel

	local function closeMode(mode)
		modePanel:Destroy()
		modalOpenCount = math.max(0, modalOpenCount - 1)
		syncCameraLock()
		ChooseModeEvent:FireServer(mode)
	end

	local soloBtn = Instance.new("TextButton")
	soloBtn.Size = UDim2.new(1, -36, 0, 44)
	soloBtn.Position = UDim2.new(0, 18, 0, 126)
	soloBtn.BackgroundColor3 = Color3.fromRGB(59, 130, 246)
	soloBtn.TextColor3 = Color3.new(1, 1, 1)
	soloBtn.Font = Enum.Font.GothamBold
	soloBtn.TextSize = 14
	soloBtn.Text = "SOLO (Private Hostel)"
	soloBtn.Modal = true
	soloBtn.ZIndex = 15
	soloBtn.Parent = modePanel
	Instance.new("UICorner", soloBtn).CornerRadius = UDim.new(0, 10)
	soloBtn.MouseButton1Click:Connect(function() closeMode("solo") end)

	local multiBtn = Instance.new("TextButton")
	multiBtn.Size = UDim2.new(1, -36, 0, 44)
	multiBtn.Position = UDim2.new(0, 18, 0, 182)
	multiBtn.BackgroundColor3 = Color3.fromRGB(16, 185, 129)
	multiBtn.TextColor3 = Color3.fromRGB(12, 16, 14)
	multiBtn.Font = Enum.Font.GothamBold
	multiBtn.TextSize = 14
	multiBtn.Text = "MULTIPLAYER (With Friends)"
	multiBtn.Modal = true
	multiBtn.ZIndex = 15
	multiBtn.Parent = modePanel
	Instance.new("UICorner", multiBtn).CornerRadius = UDim.new(0, 10)
	multiBtn.MouseButton1Click:Connect(function() closeMode("multiplayer") end)
end

do
	modalOpenCount += 1
	syncCameraLock()

	local storySlides = {
		{
			tag = "CHAPTER I  •  1998 FIRE",
			title = "BLOCK-C HOSTEL",
			body = "In the winter of 1998, a fire tore through Block-C during the 2:00 AM power cut.\n\nThe old hostel caretaker never escaped the corridor.",
		},
		{
			tag = "CHAPTER II  •  RAAT 2:00 BAJE",
			title = "HE STILL WALKS",
			body = "Every night when the lights flicker out, he drags himself back into the hall —\nhunched in charred rags, swinging a rusted red lantern, hunting anyone still awake.",
		},
		{
			tag = "CHAPTER III  •  SURVIVE",
			title = "YOUR ONLY ESCAPE",
			body = "Open the doors to Rooms 101, 102 & 104 to recover 3 Fuse Keys.\nWhen you hear footsteps, hide inside a Steel Almirah [E].\nReach the East Rooftop Gate before he finds you.",
		},
	}

	local storyBg = Instance.new("Frame")
	storyBg.Name = "StoryIntro"
	storyBg.Size = UDim2.new(1, 0, 1, 0)
	storyBg.BackgroundColor3 = Color3.fromRGB(5, 5, 8)
	storyBg.BackgroundTransparency = 0.08
	storyBg.ZIndex = 18
	storyBg.Parent = gui

	local card = Instance.new("Frame")
	card.Size = UDim2.new(0, 520, 0, 290)
	card.Position = UDim2.new(0.5, -260, 0.5, -145)
	card.BackgroundColor3 = Color3.fromRGB(12, 11, 14)
	card.ZIndex = 19
	card.Parent = storyBg
	Instance.new("UICorner", card).CornerRadius = UDim.new(0, 18)
	local cs = Instance.new("UIStroke", card)
	cs.Color = Color3.fromRGB(185, 28, 28)
	cs.Thickness = 1.5
	cs.Transparency = 0.25

	local tagLbl = Instance.new("TextLabel")
	tagLbl.Size = UDim2.new(1, -120, 0, 24)
	tagLbl.Position = UDim2.new(0, 24, 0, 20)
	tagLbl.BackgroundTransparency = 1
	tagLbl.TextColor3 = Color3.fromRGB(248, 113, 113)
	tagLbl.Font = Enum.Font.GothamBold
	tagLbl.TextSize = 11
	tagLbl.TextXAlignment = Enum.TextXAlignment.Left
	tagLbl.ZIndex = 20
	tagLbl.Parent = card

	local skipBtn = Instance.new("TextButton")
	skipBtn.Size = UDim2.new(0, 68, 0, 26)
	skipBtn.Position = UDim2.new(1, -90, 0, 18)
	skipBtn.BackgroundColor3 = Color3.fromRGB(39, 39, 46)
	skipBtn.TextColor3 = Color3.fromRGB(212, 212, 216)
	skipBtn.Font = Enum.Font.GothamBold
	skipBtn.TextSize = 11
	skipBtn.Text = "Skip"
	skipBtn.Modal = true
	skipBtn.ZIndex = 20
	skipBtn.Parent = card
	Instance.new("UICorner", skipBtn).CornerRadius = UDim.new(0, 8)

	local sTitle = Instance.new("TextLabel")
	sTitle.Size = UDim2.new(1, -48, 0, 38)
	sTitle.Position = UDim2.new(0, 24, 0, 48)
	sTitle.BackgroundTransparency = 1
	sTitle.TextColor3 = Color3.fromRGB(251, 191, 36)
	sTitle.Font = Enum.Font.GothamBlack
	sTitle.TextSize = 24
	sTitle.TextXAlignment = Enum.TextXAlignment.Left
	sTitle.ZIndex = 20
	sTitle.Parent = card

	local sBody = Instance.new("TextLabel")
	sBody.Size = UDim2.new(1, -48, 0, 118)
	sBody.Position = UDim2.new(0, 24, 0, 96)
	sBody.BackgroundTransparency = 1
	sBody.TextColor3 = Color3.fromRGB(228, 228, 231)
	sBody.Font = Enum.Font.Gotham
	sBody.TextSize = 14
	sBody.TextWrapped = true
	sBody.TextXAlignment = Enum.TextXAlignment.Left
	sBody.TextYAlignment = Enum.TextYAlignment.Top
	sBody.LineHeight = 1.25
	sBody.ZIndex = 20
	sBody.Parent = card

	local progressLbl = Instance.new("TextLabel")
	progressLbl.Size = UDim2.new(0, 100, 0, 36)
	progressLbl.Position = UDim2.new(0, 24, 1, -56)
	progressLbl.BackgroundTransparency = 1
	progressLbl.TextColor3 = Color3.fromRGB(161, 161, 170)
	progressLbl.Font = Enum.Font.GothamBold
	progressLbl.TextSize = 12
	progressLbl.TextXAlignment = Enum.TextXAlignment.Left
	progressLbl.ZIndex = 20
	progressLbl.Parent = card

	local nextBtn = Instance.new("TextButton")
	nextBtn.Size = UDim2.new(0, 148, 0, 40)
	nextBtn.Position = UDim2.new(1, -172, 1, -58)
	nextBtn.BackgroundColor3 = Color3.fromRGB(220, 38, 38)
	nextBtn.TextColor3 = Color3.new(1, 1, 1)
	nextBtn.Font = Enum.Font.GothamBlack
	nextBtn.TextSize = 13
	nextBtn.Text = "Next  →"
	nextBtn.Modal = true
	nextBtn.ZIndex = 20
	nextBtn.Parent = card
	Instance.new("UICorner", nextBtn).CornerRadius = UDim.new(0, 10)

	local idx = 1
	local typeToken = 0
	local finished = false

	local function finishStory()
		if finished then return end
		finished = true
		typeToken += 1
		storyBg:Destroy()
		if Remotes:WaitForChild("IsPrivateServer").Value then
			modalOpenCount = math.max(0, modalOpenCount - 1)
			syncCameraLock()
		else
			showModeSelector()
		end
	end

	local function showSlide(i)
		local sl = storySlides[i]
		tagLbl.Text = sl.tag
		sTitle.Text = sl.title
		progressLbl.Text = i .. " / " .. #storySlides
		nextBtn.Text = (i == #storySlides) and "ENTER HOSTEL →" or "Next  →"
		sBody.Text = ""
		typeToken += 1
		local myToken = typeToken
		task.spawn(function()
			local full = sl.body
			for k = 1, #full do
				if typeToken ~= myToken or finished then return end
				sBody.Text = string.sub(full, 1, k)
				task.wait(0.018)
			end
		end)
	end

	nextBtn.MouseButton1Click:Connect(function()
		if idx < #storySlides then
			idx += 1
			showSlide(idx)
		else
			finishStory()
		end
	end)
	skipBtn.MouseButton1Click:Connect(finishStory)
	showSlide(1)
end

-- Phone Flashlight attached to Head
local currentSpotLight = nil
local function attachTorch(char)
	local head = char:WaitForChild("Head", 5)
	if not head then return end
	local sl = Instance.new("SpotLight")
	sl.Range = 62
	sl.Angle = 60
	sl.Brightness = 3.6
	sl.Shadows = true
	sl.Color = Color3.fromRGB(255, 246, 220)
	sl.Enabled = torchOn
	sl.Parent = head
	currentSpotLight = sl
end
if player.Character then attachTorch(player.Character) end
player.CharacterAdded:Connect(attachTorch)

local function toggleTorch()
	torchOn = not torchOn
end
local function togglePov()
	isFirstPerson = not isFirstPerson
	syncCameraLock()
end

torchBtn.MouseButton1Click:Connect(toggleTorch)
povBtn.MouseButton1Click:Connect(togglePov)

UserInputService.InputBegan:Connect(function(input, gp)
	if gp then return end
	if input.KeyCode == Enum.KeyCode.F then
		toggleTorch()
	elseif input.KeyCode == Enum.KeyCode.V then
		togglePov()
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
	task.delay(3, function() toastLabel.Visible = false end)
end)

local walkBobT = 0
local sprintToggleBtn = nil
if UserInputService.TouchEnabled then
	sprintToggleBtn = makeBtn("Sprint", Color3.fromRGB(56, 189, 248), 64)
	sprintToggleBtn.MouseButton1Click:Connect(function()
		sprinting = not sprinting
		sprintToggleBtn.BackgroundColor3 = sprinting and Color3.fromRGB(14, 165, 233) or Color3.fromRGB(56, 189, 248)
		sprintToggleBtn.Text = sprinting and "Run: ON" or "Sprint"
	end)
end

RunService.RenderStepped:Connect(function(dt)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	local cam = workspace.CurrentCamera

	-- Hide overlay when inside steel almirah
	hideFrame.Visible = st.IsHidden.Value
	dot.Visible = isFirstPerson and modalOpenCount == 0 and not st.IsHidden.Value

	-- Battery drain & low-battery flicker
	if torchOn and not st.HasInfiniteBattery.Value and st.Battery.Value > 0 and modalOpenCount == 0 then
		st.Battery.Value = math.max(0, st.Battery.Value - dt * 1.1)
	end
	if currentSpotLight then
		if not torchOn or st.Battery.Value <= 0 or st.IsHidden.Value then
			currentSpotLight.Enabled = false
		elseif st.Battery.Value < 18 and math.random() < 0.14 then
			currentSpotLight.Enabled = false
		else
			currentSpotLight.Enabled = true
		end
	end

	-- Smooth Sprint, Stamina, Walk-Bob & FOV Punch
	local isMoving = hum and hum.MoveDirection.Magnitude > 0.1
	local wantSprint = sprinting and isMoving and not st.IsHidden.Value
	if hum and not st.IsHidden.Value then
		if st.HasSpeedChai.Value then
			hum.WalkSpeed = 24
			stamina = 100
		elseif wantSprint and stamina > 4 then
			hum.WalkSpeed = 22
			stamina = math.max(0, stamina - dt * 24)
		else
			hum.WalkSpeed = 14.5
			stamina = math.min(100, stamina + dt * 20)
		end
		if isMoving and isFirstPerson and modalOpenCount == 0 then
			local freq = wantSprint and 13 or 8.5
			local amp = wantSprint and 0.14 or 0.07
			walkBobT += dt * freq
			hum.CameraOffset = Vector3.new(math.cos(walkBobT * 0.5) * amp * 0.5, math.sin(walkBobT) * amp, 0)
		else
			hum.CameraOffset = hum.CameraOffset:Lerp(Vector3.zero, math.min(1, dt * 10))
		end
	end
	if cam then
		local targetFov = (wantSprint or st.HasSpeedChai.Value) and 78 or 70
		cam.FieldOfView = cam.FieldOfView + (targetFov - cam.FieldOfView) * math.min(1, dt * 8)
	end

	-- Radial Terror Vignette & Heartbeat BPM
	local warden = workspace:FindFirstChild("HostelMap") and workspace.HostelMap:FindFirstChild("Warden")
	local bpm = 72
	local radarText = ""
	if warden and warden.PrimaryPart and hrp then
		local dist = (warden.PrimaryPart.Position - hrp.Position).Magnitude
		local safe = hrp.Position.X < -49
		if dist < 34 and not safe then
			local intensity = math.clamp((34 - dist) / 34, 0, 1)
			bpm = math.floor(76 + intensity * 92)
			local pulse = 0.45 + 0.55 * math.sin(os.clock() * (6 + intensity * 12))
			local transp = 1 - (0.62 * intensity * pulse)
			vTop.BackgroundTransparency = transp
			vBot.BackgroundTransparency = transp
			vLeft.BackgroundTransparency = transp
			vRight.BackgroundTransparency = transp
		else
			vTop.BackgroundTransparency = 1
			vBot.BackgroundTransparency = 1
			vLeft.BackgroundTransparency = 1
			vRight.BackgroundTransparency = 1
		end
		if st.HasRadar.Value then
			radarText = "  •  WARDEN: " .. math.floor(dist) .. "m"
		end
	end

	-- Bars & Objective Update
	torchFill.Size = UDim2.new(st.HasInfiniteBattery.Value and 1 or (st.Battery.Value / 100), 0, 1, 0)
	stamFill.Size = UDim2.new(stamina / 100, 0, 1, 0)
	topMeta.Text = string.format("₹%d   •   KEYS %d/3   •   WINS %d", ls.Rupees.Value, st.FuseKeys.Value, ls.Escapes.Value)
	local chasing = warden and warden:GetAttribute("AIState") == "CHASE"
	bpmLabel.Text = string.format("♥ %d BPM%s%s", bpm, chasing and "  (CHASE!)" or "", radarText)
	bpmLabel.TextColor3 = bpm > 115 and Color3.fromRGB(248, 113, 113) or Color3.fromRGB(161, 161, 170)

	if st.FuseKeys.Value >= 3 then
		objLabel.Text = "OBJECTIVE: RUN TO ROOFTOP EXIT (EAST END) →"
		objLabel.TextColor3 = Color3.fromRGB(134, 239, 172)
	elseif hrp and hrp.Position.X < -49 then
		objLabel.Text = "SAFE ROOM 100 — Step East to find 3 Fuse Keys"
		objLabel.TextColor3 = Color3.fromRGB(254, 243, 199)
	else
		objLabel.Text = string.format("FIND FUSE KEYS (%d/3) — Check Rooms 101, 102 & 104", st.FuseKeys.Value)
		objLabel.TextColor3 = Color3.fromRGB(254, 243, 199)
	end
end)
