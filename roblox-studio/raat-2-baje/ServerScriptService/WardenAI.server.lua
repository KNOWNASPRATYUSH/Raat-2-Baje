-- Place in: ServerScriptService/WardenAI (Script)
local Players = game:GetService("Players")
local PathfindingService = game:GetService("PathfindingService")
local RunService = game:GetService("RunService")

local CollectionService = game:GetService("CollectionService")
local TweenService = game:GetService("TweenService")

local map = workspace:WaitForChild("HostelMap")
local warden = map:WaitForChild("Warden")
local root = warden:WaitForChild("HumanoidRootPart")

local legLW = root:FindFirstChild("LeftLeg_Weld")
local legRW = root:FindFirstChild("RightLeg_Weld")
local bootLW = root:FindFirstChild("BootL_Weld")
local bootRW = root:FindFirstChild("BootR_Weld")
local armLW = root:FindFirstChild("LeftArm_Weld")
local lanTopW = root:FindFirstChild("LanternTop_Weld")
local lanCoreW = root:FindFirstChild("LanternCore_Weld")
local lanBotW = root:FindFirstChild("LanternBot_Weld")
local lanLight = warden:FindFirstChild("LanternCore") and warden.LanternCore:FindFirstChildOfClass("PointLight")
local doors = CollectionService:GetTagged("HostelDoor")

local PATROL_SPEED = 7.5
local CHASE_SPEED = 12.8 -- Fair vs Player Walk (14.5) & Sprint (22)!
local DETECT_RANGE = 30
local CATCH_RANGE = 3.6
local LOSE_AGGRO_TIME = 3.8

local patrolPoints = {
	Vector3.new(50, 3.6, 0),
	Vector3.new(-32, 3.6, 0),
	Vector3.new(-22, 3.6, -20),
	Vector3.new(28, 3.6, -20),
	Vector3.new(28, 3.6, 20),
	Vector3.new(-22, 3.6, 20),
}

local rayParams = RaycastParams.new()
rayParams.FilterType = Enum.RaycastFilterType.Exclude
rayParams.FilterDescendantsInstances = { warden }

local function hasLineOfSight(fromPos, targetPos, targetChar)
	local dir = targetPos - fromPos
	local res = workspace:Raycast(fromPos, dir, rayParams)
	if not res then return true end
	return res.Instance:IsDescendantOf(targetChar)
end

local function findTargetPlayer()
	local bestHrp, bestDist = nil, DETECT_RANGE
	for _, plr in ipairs(Players:GetPlayers()) do
		local char = plr.Character
		local hrp = char and char:FindFirstChild("HumanoidRootPart")
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		local st = plr:FindFirstChild("HostelState")
		local safe = hrp and hrp.Position.X < -49
		local hidden = st and st.IsHidden.Value
		local shielded = st and st.HasSpawnShield.Value
		if hrp and hum and hum.Health > 0 and not safe and not hidden and not shielded then
			local d = (hrp.Position - root.Position).Magnitude
			if d < bestDist and (d < 12 or hasLineOfSight(root.Position + Vector3.new(0, 2, 0), hrp.Position, char)) then
				bestDist = d
				bestHrp = hrp
			end
		end
	end
	return bestHrp, bestDist
end

local path = PathfindingService:CreatePath({
	AgentRadius = 2.0,
	AgentHeight = 6.8,
	AgentCanJump = false,
	WaypointSpacing = 3.5,
})

local pIdx = 1
local waypoints = {}
local wpIdx = 1
local aggroTimer = 0
local walkPhase = 0
local lastTarget = nil
local currentGoal = patrolPoints[1]
local isChasing = false
local doorCooldown = 0

local function computePath(goalPos)
	local ok = pcall(function()
		path:ComputeAsync(root.Position, Vector3.new(goalPos.X, 3.6, goalPos.Z))
	end)
	if ok and path.Status == Enum.PathStatus.Success then
		waypoints = path:GetWaypoints()
		wpIdx = 2
	else
		waypoints = { { Position = Vector3.new(goalPos.X, 3.6, goalPos.Z) } }
		wpIdx = 1
	end
end

-- Safe async pathfinding loop (never blocks/overlaps Heartbeat!)
task.spawn(function()
	while warden and warden.Parent do
		computePath(currentGoal)
		task.wait(isChasing and 0.45 or 1.0)
	end
end)

RunService.Heartbeat:Connect(function(dt)
	dt = math.min(dt, 0.05)
	local targetHrp, targetDist = findTargetPlayer()

	local chasing = false
	local goalPos = patrolPoints[pIdx]
	local moveSpeed = PATROL_SPEED

	if targetHrp then
		chasing = true
		aggroTimer = LOSE_AGGRO_TIME
		lastTarget = targetHrp.Position
		goalPos = targetHrp.Position
		moveSpeed = CHASE_SPEED
		if targetDist < CATCH_RANGE then
			local hum = targetHrp.Parent:FindFirstChildOfClass("Humanoid")
			if hum and hum.Health > 0 then
				hum.Health = 0
				aggroTimer = 0
				lastTarget = nil
			end
		end
	elseif aggroTimer > 0 and lastTarget then
		chasing = true
		aggroTimer -= dt
		goalPos = lastTarget
		moveSpeed = CHASE_SPEED * 0.9
	else
		if (root.Position - patrolPoints[pIdx]).Magnitude < 4.5 then
			pIdx = (pIdx % #patrolPoints) + 1
		end
		goalPos = patrolPoints[pIdx]
	end

	isChasing = chasing
	currentGoal = goalPos
	warden:SetAttribute("AIState", chasing and "CHASE" or "PATROL")

	-- Auto-push open closed hostel doors if Warden walks up to them!
	doorCooldown -= dt
	if doorCooldown <= 0 then
		doorCooldown = 0.25
		for _, panel in ipairs(doors) do
			if panel.Parent and not panel:GetAttribute("IsOpen") then
				if (panel.Position - root.Position).Magnitude < 6.0 then
					local baseY = panel:GetAttribute("BaseY") or 0
					panel:SetAttribute("IsOpen", true)
					TweenService:Create(panel.Parent, TweenInfo.new(0.28, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
						CFrame = CFrame.new(panel.Parent.Position) * CFrame.Angles(0, baseY + math.rad(88), 0),
					}):Play()
				end
			end
		end
	end

	local nextWp = waypoints[wpIdx]
	if nextWp then
		local flatGoal = Vector3.new(nextWp.Position.X, 3.6, nextWp.Position.Z)
		local diff = flatGoal - root.Position
		if diff.Magnitude < 1.8 and wpIdx < #waypoints then
			wpIdx += 1
		elseif diff.Magnitude > 0.2 then
			local step = diff.Unit * math.min(diff.Magnitude, moveSpeed * dt)
			local newPos = root.Position + step
			-- Keep Warden out of Safe Lobby Room 100!
			if newPos.X < -47.0 then newPos = Vector3.new(-47.0, 3.6, newPos.Z) end
			local desiredCF = CFrame.lookAt(newPos, Vector3.new(flatGoal.X, 3.6, flatGoal.Z))
			root.CFrame = root.CFrame:Lerp(desiredCF, 0.22)
		end
	end

	-- Procedural Stride, Swinging Hurricane Lantern & Chase Flicker
	walkPhase += dt * (chasing and 9.5 or 5.5)
	local sw = math.sin(walkPhase) * (chasing and 0.42 or 0.25)
	if legLW then legLW.C0 = CFrame.new(-0.55, -2.0, 0) * CFrame.Angles(sw, 0, 0) end
	if legRW then legRW.C0 = CFrame.new(0.55, -2.0, 0) * CFrame.Angles(-sw, 0, 0) end
	if bootLW then bootLW.C0 = CFrame.new(-0.55, -3.3, -0.15 + math.sin(walkPhase) * 0.35) end
	if bootRW then bootRW.C0 = CFrame.new(0.55, -3.3, -0.15 - math.sin(walkPhase) * 0.35) end
	if armLW then armLW.C0 = CFrame.new(-1.48, 0.6, 0) * CFrame.Angles(-sw * 0.8 + 0.1, 0, 0.08) end
	local sway = math.sin(walkPhase * 0.8) * 0.14
	if lanTopW then lanTopW.C0 = CFrame.new(1.22 + sway * 0.22, 0.35, -1.40) * CFrame.Angles(0, 0, sway) end
	if lanCoreW then lanCoreW.C0 = CFrame.new(1.22 + sway * 0.30, -0.18, -1.40) * CFrame.Angles(0, 0, sway) end
	if lanBotW then lanBotW.C0 = CFrame.new(1.22 + sway * 0.35, -0.68, -1.40) * CFrame.Angles(0, 0, sway) end
	if lanLight then
		local baseB = chasing and 3.4 or 2.6
		lanLight.Brightness = baseB + math.sin(os.clock() * (chasing and 18 or 6)) * 0.45
	end
end)
