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
local headW = root:FindFirstChild("Head_Weld")
local neckW = root:FindFirstChild("Neck_Weld")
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
local WALL_CLEARANCE = 1.9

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
rayParams.IgnoreWater = true

local function isDoorPanel(inst)
	return inst and CollectionService:HasTag(inst, "HostelDoor")
end

local function hasLineOfSight(fromPos, targetPos, targetChar)
	local dir = targetPos - fromPos
	local res = workspace:Raycast(fromPos, dir, rayParams)
	if not res then return true end
	return res.Instance:IsDescendantOf(targetChar)
end

-- Real-life collision check: blocks Warden from EVER walking through solid walls or closed doors!
local function canMoveTo(fromPos, moveDir, stepDist)
	if moveDir.Magnitude < 0.001 then return false, nil end
	local unit = Vector3.new(moveDir.X, 0, moveDir.Z).Unit
	local probeLen = stepDist + WALL_CLEARANCE

	-- Check at chest & hip heights + slight left/right shoulders
	local right = Vector3.new(-unit.Z, 0, unit.X)
	local offsets = {
		Vector3.new(0, 0.2, 0),
		Vector3.new(0, 1.8, 0),
		right * 0.75 + Vector3.new(0, 0.6, 0),
		-right * 0.75 + Vector3.new(0, 0.6, 0),
	}
	for _, off in ipairs(offsets) do
		local hit = workspace:Raycast(fromPos + off, unit * probeLen, rayParams)
		if hit and hit.Instance and hit.Instance.CanCollide then
			return false, hit.Instance
		end
	end
	return true, nil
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
local doorWaitTimer = 0
local openingDoor = nil
local stuckTimer = 0
local forceRepath = false
local lastPos = root.Position

local function computePath(goalPos)
	local ok = pcall(function()
		path:ComputeAsync(root.Position, Vector3.new(goalPos.X, 3.6, goalPos.Z))
	end)
	if ok and path.Status == Enum.PathStatus.Success then
		waypoints = path:GetWaypoints()
		wpIdx = 2
	else
		-- Do NOT blindly walk straight through walls if path fails! Wait for next valid path.
		waypoints = {}
		wpIdx = 1
	end
end

local function openDoorPanel(panel)
	if not panel or not panel.Parent or panel:GetAttribute("IsOpen") then return end
	local baseY = panel:GetAttribute("BaseY") or 0
	panel:SetAttribute("IsOpen", true)
	TweenService:Create(panel.Parent, TweenInfo.new(0.45, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
		CFrame = CFrame.new(panel.Parent.Position) * CFrame.Angles(0, baseY + math.rad(88), 0),
	}):Play()
end

-- Safe async pathfinding loop (never blocks/overlaps Heartbeat!)
task.spawn(function()
	while warden and warden.Parent do
		computePath(currentGoal)
		forceRepath = false
		local waited = 0
		local interval = isChasing and 0.45 or 1.0
		while waited < interval and not forceRepath do
			task.wait(0.1)
			waited += 0.1
		end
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
		if targetDist < CATCH_RANGE and hasLineOfSight(root.Position + Vector3.new(0, 1.5, 0), targetHrp.Position, targetHrp.Parent) then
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
			forceRepath = true
		end
		goalPos = patrolPoints[pIdx]
	end

	isChasing = chasing
	currentGoal = goalPos
	warden:SetAttribute("AIState", chasing and "CHASE" or "PATROL")

	-- If Warden is pushing open a closed door, pause realistically until it swings clear!
	local moving = false
	if doorWaitTimer > 0 then
		doorWaitTimer -= dt
		if doorWaitTimer <= 0 and openingDoor then
			openingDoor = nil
			forceRepath = true
		end
	else
		local nextWp = waypoints[wpIdx]
		if nextWp then
			local flatGoal = Vector3.new(nextWp.Position.X, 3.6, nextWp.Position.Z)
			local diff = flatGoal - root.Position
			if diff.Magnitude < 1.8 and wpIdx < #waypoints then
				wpIdx += 1
			elseif diff.Magnitude > 0.2 then
				local stepDist = math.min(diff.Magnitude, moveSpeed * dt)
				local canStep, hitInst = canMoveTo(root.Position, diff, stepDist)
				if canStep then
					local newPos = root.Position + diff.Unit * stepDist
					-- Keep Warden out of Safe Lobby Room 100!
					if newPos.X < -47.0 then
						newPos = Vector3.new(-47.0, 3.6, newPos.Z)
						forceRepath = true
					end
					local desiredCF = CFrame.lookAt(newPos, Vector3.new(flatGoal.X, 3.6, flatGoal.Z))
					root.CFrame = root.CFrame:Lerp(desiredCF, 0.22)
					moving = true
				elseif isDoorPanel(hitInst) and not hitInst:GetAttribute("IsOpen") then
					-- Real-life logic: stop at closed door, push it open, wait 0.55s before entering!
					openingDoor = hitInst
					doorWaitTimer = 0.55
					openDoorPanel(hitInst)
					local lookPt = Vector3.new(hitInst.Position.X, 3.6, hitInst.Position.Z)
					root.CFrame = root.CFrame:Lerp(CFrame.lookAt(root.Position, lookPt), 0.35)
				else
					-- Blocked by a real solid wall or prop! Do NOT clip through—re-route!
					forceRepath = true
					stuckTimer += dt
					if stuckTimer > 1.8 then
						stuckTimer = 0
						pIdx = (pIdx % #patrolPoints) + 1
						waypoints = {}
					end
				end
			end
		end
	end

	-- Detect if stuck against geometry while patrolling
	if (root.Position - lastPos).Magnitude < 0.02 and not openingDoor then
		stuckTimer += dt
		if stuckTimer > 3.5 then
			stuckTimer = 0
			pIdx = (pIdx % #patrolPoints) + 1
			forceRepath = true
		end
	else
		stuckTimer = 0
		lastPos = root.Position
	end

	-- Procedural creepy limping stride, twitchy head tilt & flickering lantern
	local t = os.clock()
	local speedMult = moving and (chasing and 9.5 or 5.2) or 1.8
	walkPhase += dt * speedMult
	local amp = moving and (chasing and 0.44 or 0.26) or 0.04
	local limp = math.sin(walkPhase) * amp
	if legLW then legLW.C0 = CFrame.new(-0.48, -2.05, 0) * CFrame.Angles(limp * 1.2, 0, 0) end
	if legRW then legRW.C0 = CFrame.new(0.48, -2.05, 0) * CFrame.Angles(-limp * 0.7, 0, 0) end
	if bootLW then bootLW.C0 = CFrame.new(-0.48, -3.35, -0.15 + math.sin(walkPhase) * (moving and 0.32 or 0.02)) end
	if bootRW then bootRW.C0 = CFrame.new(0.48, -3.35, -0.15 - math.sin(walkPhase) * (moving and 0.20 or 0.02)) end
	if armLW then armLW.C0 = CFrame.new(-1.18, 0.45, -0.10) * CFrame.Angles(math.rad(12) - limp * 0.9, 0, math.rad(12)) end

	-- Unsettling occasional head twitch
	local twitch = (math.sin(t * 17) > 0.94) and math.rad(11) or 0
	if headW then
		headW.C0 = CFrame.new(0, 2.95, -0.38) * CFrame.Angles(math.rad(8) + math.sin(walkPhase * 0.5) * 0.05, 0, math.rad(-9) + twitch)
	end
	if neckW then
		neckW.C0 = CFrame.new(0, 2.22, -0.22) * CFrame.Angles(math.rad(18), 0, math.rad(-6) + twitch * 0.4)
	end

	local sway = math.sin(walkPhase * 0.8) * (moving and 0.14 or 0.06)
	if lanTopW then lanTopW.C0 = CFrame.new(1.22 + sway * 0.20, 0.35, -1.38) * CFrame.Angles(0, 0, sway) end
	if lanCoreW then lanCoreW.C0 = CFrame.new(1.22 + sway * 0.28, -0.18, -1.38) * CFrame.Angles(0, 0, sway) end
	if lanBotW then lanBotW.C0 = CFrame.new(1.22 + sway * 0.34, -0.68, -1.38) * CFrame.Angles(0, 0, sway) end
	if lanLight then
		local baseB = chasing and 3.5 or 2.7
		lanLight.Brightness = baseB + math.sin(t * (chasing and 20 or 7)) * 0.5
	end
end)
