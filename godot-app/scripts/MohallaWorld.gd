extends Node3D

@onready var player: CharacterBody3D = $Player
@onready var hud_stats_label: Label = $HUD/TopLeftCard/StatsLabel
@onready var hud_quest_label: Label = $HUD/QuestBanner/QuestLabel
@onready var hud_prompt_label: Label = $HUD/InteractPrompt
@onready var dialog_panel: PanelContainer = $HUD/DialogPanel
@onready var dialog_title: Label = $HUD/DialogPanel/Margin/VBox/Title
@onready var dialog_body: Label = $HUD/DialogPanel/Margin/VBox/Body
@onready var choices_box: VBoxContainer = $HUD/DialogPanel/Margin/VBox/ChoicesBox
@onready var close_btn: Button = $HUD/DialogPanel/Margin/VBox/CloseBtn

var npcs: Array = []
var buildings: Array = []
var auto_rickshaw: Node3D
var traffic_car: Node3D
var auto_x: float = -75.0
var car_z: float = -65.0
var accident_cd: float = 2.0
var nearby_target: Dictionary = {}

func _ready() -> void:
	_build_sky_and_ground()
	_build_city_grid()
	_spawn_npcs()
	_spawn_traffic()
	player.interact_pressed.connect(_on_interact)
	close_btn.pressed.connect(_close_dialog)
	dialog_panel.visible = false
	_refresh_hud()

func _build_sky_and_ground() -> void:
	var env := WorldEnvironment.new()
	var e := Environment.new()
	var sky := Sky.new()
	var mat := ProceduralSkyMaterial.new()
	mat.sky_top_color = Color(0.15, 0.42, 0.85)
	mat.sky_horizon_color = Color(0.72, 0.88, 0.98)
	sky.sky_material = mat
	e.sky = sky
	e.background_mode = Environment.BG_SKY
	e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.environment = e
	add_child(env)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -32, 0)
	sun.light_energy = 1.2
	add_child(sun)

	# Terrain base
	_add_box(Vector3(200, 0.4, 170), Vector3(0, -0.2, 0), Color(0.25, 0.38, 0.08), true)
	# Asphalt Avenues (Main, North, South, Cross)
	_add_box(Vector3(180, 0.05, 11), Vector3(0, 0.02, 4.5), Color(0.14, 0.14, 0.15), false)
	_add_box(Vector3(180, 0.05, 10), Vector3(0, 0.02, -30), Color(0.14, 0.14, 0.15), false)
	_add_box(Vector3(180, 0.05, 10), Vector3(0, 0.02, 34), Color(0.14, 0.14, 0.15), false)
	_add_box(Vector3(11, 0.05, 150), Vector3(43, 0.02, 0), Color(0.14, 0.14, 0.15), false)
	_add_box(Vector3(9, 0.05, 150), Vector3(-38, 0.02, 0), Color(0.14, 0.14, 0.15), false)

	# Sidewalks
	_add_box(Vector3(180, 0.2, 5.5), Vector3(0, 0.1, -3.5), Color(0.48, 0.45, 0.42), true)
	_add_box(Vector3(180, 0.2, 5.5), Vector3(0, 0.1, -37.5), Color(0.48, 0.45, 0.42), true)
	_add_box(Vector3(180, 0.2, 5.5), Vector3(0, 0.1, 26.5), Color(0.48, 0.45, 0.42), true)

func _build_city_grid() -> void:
	# 1. Apna Ghar
	_add_building("home", "Apna Ghar", Vector3(-56, 3.2, -10.5), Vector3(11, 6.4, 6.5), Color(0.99, 0.95, 0.78))
	# 2. Sharma Villa
	_add_building("sharma", "Sharma Villa", Vector3(-28, 3.5, -10.5), Vector3(10, 7.0, 6.5), Color(0.88, 0.95, 0.99))
	# 3. Cricket Pitch
	_add_building("cricket", "Gali Cricket Pitch", Vector3(0, 1.75, -9), Vector3(10, 3.5, 0.6), Color(0.82, 0.80, 0.78))
	# 4. Raju Chai Tapri
	_add_building("chai", "Raju Chai Tapri", Vector3(24, 1.75, -9), Vector3(6.5, 3.5, 3.0), Color(0.75, 0.42, 0.08))
	# 5. Gupta Kirana
	_add_building("kirana", "Gupta Kirana & Cyber Cafe", Vector3(62, 2.8, -10.5), Vector3(9.5, 5.6, 6), Color(0.99, 0.92, 0.54))
	# 6. Vidyalaya / Metro Gate
	_add_building("gate", "Vidyalaya / Metro Gate", Vector3(-18, 3.4, -44.5), Vector3(12, 6.8, 6), Color(0.6, 0.12, 0.12))
	# 7. City Civil Hospital
	_add_building("hospital", "City Civil Hospital (+)", Vector3(64, 4.1, -44.5), Vector3(14, 8.2, 7.5), Color(0.97, 0.98, 0.99))
	_add_box(Vector3(2.4, 0.65, 0.4), Vector3(64, 9.2, -41.0), Color(0.88, 0.15, 0.15), false)
	_add_box(Vector3(0.65, 2.4, 0.4), Vector3(64, 9.2, -41.0), Color(0.88, 0.15, 0.15), false)

	# Perimeter Apartment Blocks
	var colors := [Color(0.84, 0.82, 0.80), Color(0.98, 0.90, 0.55), Color(0.73, 0.90, 0.99), Color(0.99, 0.80, 0.83)]
	for i in range(-3, 4):
		var bx: float = i * 26.0
		_add_box(Vector3(12, 14, 10), Vector3(bx, 7, -62), colors[abs(i) % 4], true)
		_add_box(Vector3(11, 12, 9), Vector3(bx + 8, 6, 48), colors[(abs(i) + 1) % 4], true)

func _add_building(id: String, label: String, pos: Vector3, size: Vector3, color: Color) -> void:
	_add_box(size, pos, color, true)
	var lbl := Label3D.new()
	lbl.text = label
	lbl.position = Vector3(pos.x, pos.y + size.y * 0.5 + 1.1, pos.z + size.z * 0.5)
	lbl.font_size = 42
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	add_child(lbl)
	buildings.append({"id": id, "label": label, "pos": Vector3(pos.x, 0, pos.z + size.z * 0.5 + 2.0)})

func _add_box(size: Vector3, pos: Vector3, color: Color, solid: bool) -> void:
	var body := StaticBody3D.new()
	body.position = pos
	var mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	box.material = mat
	mesh.mesh = box
	body.add_child(mesh)
	if solid:
		var col := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = size
		col.shape = shape
		body.add_child(col)
	add_child(body)

func _spawn_npcs() -> void:
	var defs := [
		{"id": "maa", "name": "Maa", "pos": Vector3(-58, 0.2, -4.2), "color": Color(0.88, 0.11, 0.28)},
		{"id": "papa", "name": "Papa", "pos": Vector3(-51, 0.2, -3.5), "color": Color(0.28, 0.33, 0.41)},
		{"id": "rival", "name": "Rishabh Verma", "pos": Vector3(-26, 0.2, -4.0), "color": Color(0.01, 0.52, 0.78)},
		{"id": "friend", "name": "Rohan", "pos": Vector3(4, 0.2, -3.6), "color": Color(0.85, 0.47, 0.02)},
		{"id": "chaiwala", "name": "Raju Bhaiya", "pos": Vector3(24, 0.2, -4.2), "color": Color(0.7, 0.32, 0.04)},
	]
	for d in defs:
		var root := Node3D.new()
		root.position = d["pos"]
		var body := MeshInstance3D.new()
		var cap := CapsuleMesh.new()
		cap.radius = 0.32
		cap.height = 1.65
		var mat := StandardMaterial3D.new()
		mat.albedo_color = d["color"]
		cap.material = mat
		body.mesh = cap
		body.position = Vector3(0, 0.85, 0)
		root.add_child(body)

		var lbl := Label3D.new()
		lbl.text = d["name"]
		lbl.position = Vector3(0, 2.05, 0)
		lbl.font_size = 36
		lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		root.add_child(lbl)

		var q_lbl := Label3D.new()
		q_lbl.text = "!"
		q_lbl.modulate = Color(1, 0.78, 0.1)
		q_lbl.position = Vector3(0, 2.45, 0)
		q_lbl.font_size = 64
		q_lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		root.add_child(q_lbl)

		add_child(root)
		npcs.append({"id": d["id"], "name": d["name"], "node": root, "q_lbl": q_lbl})

func _spawn_traffic() -> void:
	auto_rickshaw = Node3D.new()
	var ab := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(2.8, 1.5, 1.4)
	var amat := StandardMaterial3D.new()
	amat.albedo_color = Color(0.95, 0.78, 0.1)
	bm.material = amat
	ab.mesh = bm
	ab.position = Vector3(0, 0.85, 0)
	auto_rickshaw.add_child(ab)
	auto_rickshaw.position = Vector3(auto_x, 0.02, 6.2)
	add_child(auto_rickshaw)

	traffic_car = Node3D.new()
	var cb := MeshInstance3D.new()
	var cm := BoxMesh.new()
	cm.size = Vector3(1.8, 1.35, 3.9)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color(0.86, 0.15, 0.15)
	cm.material = cmat
	cb.mesh = cm
	cb.position = Vector3(0, 0.75, 0)
	traffic_car.add_child(cb)
	traffic_car.position = Vector3(45.5, 0.02, car_z)
	add_child(traffic_car)

func _process(delta: float) -> void:
	if accident_cd > 0:
		accident_cd -= delta

	var quest_npc: String = str(GameState.get_current_chapter()["npc"])
	for n in npcs:
		n["q_lbl"].visible = (not GameState.quest_completed) and (n["id"] == quest_npc)

	if not player.paused:
		auto_x += delta * 9.0
		if auto_x > 88.0:
			auto_x = -88.0
		auto_rickshaw.position.x = auto_x

		car_z += delta * 12.0
		if car_z > 75.0:
			car_z = -75.0
		traffic_car.position.z = car_z

		if accident_cd <= 0:
			var ppos: Vector3 = player.global_position
			var hit_auto := Vector2(ppos.x - auto_x, ppos.z - 6.2).length() < 1.9
			var hit_car := Vector2(ppos.x - 45.5, ppos.z - car_z).length() < 2.2
			if hit_auto or hit_car:
				accident_cd = 5.0
				_open_hospital_dialog(1500, "Traffic Accident! You got hit and rushed to City Civil Hospital.")

	_update_nearby()

func _update_nearby() -> void:
	var ppos: Vector3 = player.global_position
	nearby_target = {}
	for n in npcs:
		var d: float = ppos.distance_to(n["node"].global_position)
		if d < 4.2:
			nearby_target = {"type": "npc", "id": n["id"], "name": n["name"]}
			hud_prompt_label.text = "[E] Talk to %s" % n["name"]
			hud_prompt_label.visible = true
			return

	for b in buildings:
		var d: float = ppos.distance_to(b["pos"])
		if d < 5.5:
			nearby_target = {"type": "building", "id": b["id"], "label": b["label"]}
			hud_prompt_label.text = "[E] Enter %s" % b["label"]
			hud_prompt_label.visible = true
			return

	hud_prompt_label.visible = false

func _on_interact() -> void:
	if nearby_target.is_empty() or player.paused:
		return
	if nearby_target["type"] == "npc":
		var ch: Dictionary = GameState.get_current_chapter()
		if (not GameState.quest_completed) and nearby_target["id"] == ch["npc"]:
			_open_chapter_dialog(ch)
		else:
			_open_simple_dialog(nearby_target["name"], "Aajkal duniya bahut tez chal rahi hai, sambhal ke chalna.")
	elif nearby_target["type"] == "building":
		var bid: String = nearby_target["id"]
		if bid == "home":
			if GameState.quest_completed:
				GameState.advance_age()
				_refresh_hud()
				_open_simple_dialog("Apna Ghar", "You slept well and grew older! Now Age %d." % GameState.age)
			else:
				GameState.energy = 100
				_refresh_hud()
				_open_simple_dialog("Apna Ghar", "Rested at home! Energy 100%. Complete the (!) Life Moment on the street.")
		elif bid == "hospital":
			_open_hospital_dialog(600, "Routine Checkup at City Civil Hospital.")
		elif bid == "kirana":
			GameState.money += 500
			GameState.street_smarts = clampi(GameState.street_smarts + 3, 0, 100)
			GameState.save_game()
			_refresh_hud()
			_open_simple_dialog("Gupta Kirana", "Helped with evening hisaab! Earned ₹500 & +3 Duniya-daari.")
		elif bid == "chai":
			GameState.money -= 10
			GameState.mental_peace = clampi(GameState.mental_peace + 6, 0, 100)
			GameState.save_game()
			_refresh_hud()
			_open_simple_dialog("Raju Chai Tapri", "Hot adrak chai! -₹10, +6 Sukoon.")

func _open_chapter_dialog(ch: Dictionary) -> void:
	player.paused = true
	dialog_panel.visible = true
	close_btn.visible = false
	dialog_title.text = "Age %d — %s" % [GameState.age, ch["title"]]
	dialog_body.text = ch["prompt"]
	_clear_choices()
	for c in ch["choices"]:
		var btn := Button.new()
		btn.text = c["label"]
		btn.pressed.connect(func():
			var msg := GameState.apply_choice(c)
			_refresh_hud()
			_open_simple_dialog(ch["title"], msg)
		)
		choices_box.add_child(btn)

func _open_hospital_dialog(bill: int, reason: String) -> void:
	player.paused = true
	dialog_panel.visible = true
	close_btn.visible = false
	dialog_title.text = "City Civil Hospital (Bill: ₹%d)" % bill
	dialog_body.text = "%s\nCurrent Balance: ₹%d" % [reason, GameState.money]
	_clear_choices()

	var b1 := Button.new()
	b1.text = "Pay Yourself (goes negative -₹ if not enough cash)"
	b1.pressed.connect(func():
		var msg := GameState.resolve_hospital(bill, false)
		player.global_position = Vector3(58, 0.5, -35)
		_refresh_hud()
		_open_simple_dialog("Discharged", msg)
	)
	choices_box.add_child(b1)

	var b2 := Button.new()
	b2.text = "Call Papa for Help (Agrees only if Papa Bond >= 65)"
	b2.pressed.connect(func():
		var msg := GameState.resolve_hospital(bill, true)
		player.global_position = Vector3(58, 0.5, -35)
		_refresh_hud()
		_open_simple_dialog("Hospital", msg)
	)
	choices_box.add_child(b2)

func _open_simple_dialog(title: String, body: String) -> void:
	player.paused = true
	dialog_panel.visible = true
	close_btn.visible = true
	dialog_title.text = title
	dialog_body.text = body
	_clear_choices()

func _clear_choices() -> void:
	for child in choices_box.get_children():
		child.queue_free()

func _close_dialog() -> void:
	dialog_panel.visible = false
	player.paused = false

func _refresh_hud() -> void:
	hud_stats_label.text = "%s %s | Age %d\nHP: %d | Sukoon: %d | Skill: %d\nDuniya-daari: %d | Izzat: %d\nBalance: ₹%d" % [
		GameState.first_name, GameState.last_name, GameState.age,
		GameState.health, GameState.mental_peace, GameState.academics,
		GameState.street_smarts, GameState.izzat, GameState.money
	]
	if GameState.quest_completed:
		hud_quest_label.text = "Chapter done! Walk to Apna Ghar and press [E] to grow older."
	else:
		var ch := GameState.get_current_chapter()
		hud_quest_label.text = "(!) Life Moment: Walk to %s and press [E]" % str(ch["npc"]).capitalize()
