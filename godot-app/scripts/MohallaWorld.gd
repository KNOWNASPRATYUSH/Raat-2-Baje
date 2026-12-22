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
var walkers: Array = []
var clouds: Array = []
var buildings: Array = []
var auto_rickshaw: Node3D
var traffic_car: Node3D
var auto_x: float = -75.0
var car_z: float = -65.0
var accident_cd: float = 2.0
var nearby_target: Dictionary = {}

var minimap_player_dot: ColorRect

var road_tex: ImageTexture
var sidewalk_tex: ImageTexture
var brick_tex: ImageTexture

func _ready() -> void:
	road_tex = _make_asphalt_texture()
	sidewalk_tex = _make_sidewalk_texture()
	brick_tex = _make_brick_texture()
	_build_sky_and_ground()
	_build_city_grid()
	_build_street_props()
	_spawn_npcs()
	_spawn_ambient_walkers()
	_spawn_traffic()
	_build_minimap()
	$HUD/TopLeftCard.mouse_filter = Control.MOUSE_FILTER_IGNORE
	$HUD/QuestBanner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	$HUD/ControlsHint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	$HUD/InteractPrompt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	player.interact_pressed.connect(_on_interact)
	close_btn.pressed.connect(_close_dialog)
	dialog_panel.visible = false
	_refresh_hud()

func _try_load_glb(path: String) -> Node3D:
	if ResourceLoader.exists(path):
		var scene := load(path) as PackedScene
		if scene:
			return scene.instantiate() as Node3D
	return null

func _make_asphalt_texture() -> ImageTexture:
	var img := Image.create(128, 128, false, Image.FORMAT_RGB8)
	img.fill(Color(0.14, 0.14, 0.15))
	var rng := RandomNumberGenerator.new()
	rng.seed = 42
	for i in range(900):
		var x := rng.randi_range(0, 127)
		var y := rng.randi_range(0, 127)
		var v := rng.randf_range(0.10, 0.22)
		img.set_pixel(x, y, Color(v, v, v + 0.01))
	return ImageTexture.create_from_image(img)

func _make_sidewalk_texture() -> ImageTexture:
	var img := Image.create(128, 128, false, Image.FORMAT_RGB8)
	img.fill(Color(0.48, 0.45, 0.42))
	for x in range(128):
		for y in range(128):
			if x % 32 == 0 or y % 32 == 0:
				img.set_pixel(x, y, Color(0.32, 0.30, 0.28))
	return ImageTexture.create_from_image(img)

func _make_brick_texture() -> ImageTexture:
	var img := Image.create(128, 64, false, Image.FORMAT_RGB8)
	img.fill(Color(0.58, 0.22, 0.09))
	for y in range(64):
		var row: int = int(float(y) / 16.0)
		var offset := 16 if row % 2 == 1 else 0
		for x in range(128):
			if y % 16 == 0 or (x + offset) % 32 == 0:
				img.set_pixel(x, y, Color(0.82, 0.80, 0.78))
	return ImageTexture.create_from_image(img)

func _make_facade_texture(wall_col: Color, ledge_col: Color, floors: int, cols: int) -> ImageTexture:
	var img := Image.create(256, 256, false, Image.FORMAT_RGB8)
	img.fill(wall_col)
	var fh := int(256.0 / floors)
	var cw := int(256.0 / cols)
	for f in range(floors):
		var y0 := f * fh
		for x in range(256):
			for ly in range(y0 + fh - 6, y0 + fh):
				img.set_pixel(x, ly, ledge_col)
		for c in range(cols):
			var wx := c * cw + int(cw * 0.22)
			var wy := y0 + int(fh * 0.20)
			var ww := int(cw * 0.56)
			var wh := int(fh * 0.52)
			for x in range(wx, wx + ww):
				for y in range(wy, wy + wh):
					if x == wx or x == wx + ww - 1 or y == wy or y == wy + wh - 1:
						img.set_pixel(x, y, Color(0.92, 0.92, 0.90))
					else:
						img.set_pixel(x, y, Color(0.08, 0.25, 0.42))
	return ImageTexture.create_from_image(img)

func _build_sky_and_ground() -> void:
	var env := WorldEnvironment.new()
	var e := Environment.new()
	var sky := Sky.new()
	var mat := ProceduralSkyMaterial.new()
	mat.sky_top_color = Color(0.12, 0.38, 0.82)
	mat.sky_horizon_color = Color(0.76, 0.88, 0.98)
	sky.sky_material = mat
	e.sky = sky
	e.background_mode = Environment.BG_SKY
	e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	e.fog_enabled = true
	e.fog_light_color = Color(0.76, 0.88, 0.98)
	e.fog_density = 0.0035
	env.environment = e
	add_child(env)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -32, 0)
	sun.light_energy = 1.25
	add_child(sun)

	# Drifting 3D Clouds
	for c in range(8):
		var cg := Node3D.new()
		for p in range(3):
			var puff := MeshInstance3D.new()
			var sm := SphereMesh.new()
			sm.radius = 3.2
			sm.height = 2.0
			var cmat := StandardMaterial3D.new()
			cmat.albedo_color = Color(1, 1, 1, 0.85)
			cmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			sm.material = cmat
			puff.mesh = sm
			puff.position = Vector3((p - 1) * 3.5, (p % 2) * 0.5, 0)
			puff.scale = Vector3(1.6, 0.6, 1.1)
			cg.add_child(puff)
		cg.position = Vector3(-70 + c * 22, 34 + (c % 3) * 4, -36 + (c % 4) * 22)
		add_child(cg)
		clouds.append(cg)

	# Terrain & Road Grid
	_add_box(Vector3(200, 0.4, 170), Vector3(0, -0.2, 0), Color(0.24, 0.38, 0.08), true)
	_add_box(Vector3(180, 0.05, 11), Vector3(0, 0.02, 4.5), Color(1, 1, 1), false, road_tex)
	_add_box(Vector3(180, 0.05, 10), Vector3(0, 0.02, -30), Color(1, 1, 1), false, road_tex)
	_add_box(Vector3(180, 0.05, 10), Vector3(0, 0.02, 34), Color(1, 1, 1), false, road_tex)
	_add_box(Vector3(11, 0.05, 150), Vector3(43, 0.02, 0), Color(1, 1, 1), false, road_tex)
	_add_box(Vector3(9, 0.05, 150), Vector3(-38, 0.02, 0), Color(1, 1, 1), false, road_tex)

	# Road Dashes & Yellow-Black Speed Breakers
	for dx in range(-80, 81, 6):
		for rz in [4.5, -30.0, 34.0]:
			_add_box(Vector3(2.4, 0.02, 0.18), Vector3(dx, 0.05, rz), Color(0.92, 0.92, 0.90), false)
	for bx in [-22.0, 16.0]:
		for s in range(-4, 5):
			var col := Color(0.98, 0.80, 0.08) if s % 2 == 0 else Color(0.1, 0.1, 0.12)
			_add_box(Vector3(0.55, 0.08, 1.1), Vector3(bx, 0.06, 4.5 + s * 1.1), col, false)

	# Sidewalks
	_add_box(Vector3(180, 0.2, 5.5), Vector3(0, 0.1, -3.5), Color(1, 1, 1), true, sidewalk_tex)
	_add_box(Vector3(180, 0.2, 5.5), Vector3(0, 0.1, -37.5), Color(1, 1, 1), true, sidewalk_tex)
	_add_box(Vector3(180, 0.2, 5.5), Vector3(0, 0.1, 26.5), Color(1, 1, 1), true, sidewalk_tex)

func _build_city_grid() -> void:
	var home_tex := _make_facade_texture(Color(0.99, 0.94, 0.78), Color(0.70, 0.35, 0.06), 2, 3)
	var sharma_tex := _make_facade_texture(Color(0.88, 0.95, 0.99), Color(0.02, 0.41, 0.63), 2, 3)
	var hosp_tex := _make_facade_texture(Color(0.97, 0.98, 0.99), Color(0.01, 0.52, 0.78), 3, 4)

	_add_building("home", "Apna Ghar", Vector3(-56, 3.2, -10.5), Vector3(11, 6.4, 6.5), Color(1, 1, 1), home_tex)
	_add_building("sharma", "Sharma Villa", Vector3(-28, 3.5, -10.5), Vector3(10, 7.0, 6.5), Color(1, 1, 1), sharma_tex)
	_add_building("cricket", "Gali Cricket Pitch", Vector3(0, 1.75, -9), Vector3(10, 3.5, 0.6), Color(1, 1, 1), brick_tex)
	_add_building("chai", "Raju Chai Tapri", Vector3(24, 1.75, -9), Vector3(6.5, 3.5, 3.0), Color(0.75, 0.42, 0.08))
	_add_building("kirana", "Gupta Kirana & Cyber Cafe", Vector3(62, 2.8, -10.5), Vector3(9.5, 5.6, 6), Color(1, 1, 1), home_tex)
	_add_building("gate", "Vidyalaya / Metro Gate", Vector3(-18, 3.4, -44.5), Vector3(12, 6.8, 6), Color(1, 1, 1), brick_tex)
	_add_building("hospital", "City Civil Hospital (+)", Vector3(64, 4.1, -44.5), Vector3(14, 8.2, 7.5), Color(1, 1, 1), hosp_tex)
	_add_box(Vector3(2.4, 0.65, 0.4), Vector3(64, 9.2, -41.0), Color(0.88, 0.15, 0.15), false)
	_add_box(Vector3(0.65, 2.4, 0.4), Vector3(64, 9.2, -41.0), Color(0.88, 0.15, 0.15), false)

	var apt_t1 := _make_facade_texture(Color(0.88, 0.86, 0.84), Color(0.45, 0.42, 0.40), 4, 3)
	var apt_t2 := _make_facade_texture(Color(0.98, 0.90, 0.60), Color(0.70, 0.35, 0.06), 4, 3)
	for i in range(-3, 4):
		var bx: float = i * 26.0
		var tex := apt_t1 if abs(i) % 2 == 0 else apt_t2
		_add_box(Vector3(12, 14, 10), Vector3(bx, 7, -62), Color(1, 1, 1), true, tex)
		_add_box(Vector3(1.4, 1.5, 1.4), Vector3(bx - 3, 14.75, -62), Color(0.1, 0.1, 0.12), false)
		_add_box(Vector3(11, 12, 9), Vector3(bx + 8, 6, 48), Color(1, 1, 1), true, tex)

func _build_street_props() -> void:
	# Scooter outside Apna Ghar & Red Postbox
	_add_box(Vector3(1.4, 0.5, 0.55), Vector3(-52.5, 0.65, -6.2), Color(0.02, 0.47, 0.34), true)
	_add_box(Vector3(0.55, 1.4, 0.55), Vector3(-61.5, 0.8, -5.8), Color(0.86, 0.15, 0.15), true)

	# Parked Sedan outside Sharma Villa & Ambulance outside Hospital
	var sc := _create_detailed_car(Color(0.11, 0.31, 0.85))
	sc.position = Vector3(-28, 0.02, -5.5)
	sc.rotation_degrees = Vector3(0, 90, 0)
	add_child(sc)
	var amb := _create_detailed_car(Color(0.96, 0.96, 0.98))
	amb.position = Vector3(54, 0.02, -39)
	amb.rotation_degrees = Vector3(0, 90, 0)
	add_child(amb)

	# Plastic stools at Raju Chai Tapri
	_add_box(Vector3(0.55, 0.45, 0.55), Vector3(22.4, 0.42, -6.5), Color(0.94, 0.26, 0.26), false)
	_add_box(Vector3(0.55, 0.45, 0.55), Vector3(25.6, 0.42, -6.5), Color(0.23, 0.51, 0.96), false)

	# Streetlamps & Overhead Electric Wires
	for lx in range(-72, 73, 24):
		for lz in [-0.6, -34.5]:
			_add_box(Vector3(0.22, 5.6, 0.22), Vector3(lx, 2.8, lz), Color(0.26, 0.25, 0.24), false)
			_add_box(Vector3(0.42, 0.35, 0.42), Vector3(lx + 0.5, 5.4, lz), Color(0.99, 0.88, 0.28), false)

	# Neem / Peepal Trees
	for tx in range(-75, 76, 25):
		for tz in [-17.0, 18.0, 39.0]:
			_add_box(Vector3(0.5, 2.8, 0.5), Vector3(tx, 1.4, tz), Color(0.34, 0.23, 0.15), false)
			var crown := MeshInstance3D.new()
			var sm := SphereMesh.new()
			sm.radius = 2.3
			sm.height = 3.2
			var mat := StandardMaterial3D.new()
			mat.albedo_color = Color(0.08, 0.50, 0.24)
			sm.material = mat
			crown.mesh = sm
			crown.position = Vector3(tx, 3.8, tz)
			add_child(crown)

func _add_building(id: String, label: String, pos: Vector3, size: Vector3, color: Color, tex: Texture2D = null) -> void:
	_add_box(size, pos, color, true, tex)
	var lbl := Label3D.new()
	lbl.text = label
	lbl.position = Vector3(pos.x, pos.y + size.y * 0.5 + 1.1, pos.z + size.z * 0.5)
	lbl.font_size = 42
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	add_child(lbl)
	buildings.append({"id": id, "label": label, "pos": Vector3(pos.x, 0, pos.z + size.z * 0.5 + 2.0)})

func _add_box(size: Vector3, pos: Vector3, color: Color, solid: bool, tex: Texture2D = null) -> void:
	var body := StaticBody3D.new()
	body.position = pos
	var mesh := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	if tex:
		mat.albedo_texture = tex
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

func _create_human_rig(shirt: Color, skin: Color, is_female: bool, has_beard: bool) -> Dictionary:
	var root := Node3D.new()
	var pants := shirt if is_female else Color(0.12, 0.16, 0.23)

	var make_part := func(parent: Node3D, m: PrimitiveMesh, sz: Vector3, pos: Vector3, col: Color):
		var mi := MeshInstance3D.new()
		if m is BoxMesh:
			(m as BoxMesh).size = sz
		elif m is CylinderMesh:
			(m as CylinderMesh).top_radius = sz.x * 0.5
			(m as CylinderMesh).bottom_radius = sz.x * 0.45
			(m as CylinderMesh).height = sz.y
		elif m is SphereMesh:
			(m as SphereMesh).radius = 0.5
			(m as SphereMesh).height = 1.0
			mi.scale = sz
		var mat := StandardMaterial3D.new()
		mat.albedo_color = col
		m.material = mat
		mi.mesh = m
		mi.position = pos
		parent.add_child(mi)
		return mi

	make_part.call(root, BoxMesh.new(), Vector3(0.44, 0.66, 0.24), Vector3(0, 1.08, 0), shirt)
	if is_female:
		make_part.call(root, BoxMesh.new(), Vector3(0.16, 0.68, 0.26), Vector3(0.12, 1.08, 0), Color(0.98, 0.75, 0.14))
	make_part.call(root, CylinderMesh.new(), Vector3(0.15, 0.16, 0.15), Vector3(0, 1.48, 0), skin)
	var head: MeshInstance3D = make_part.call(root, SphereMesh.new(), Vector3(0.35, 0.38, 0.36), Vector3(0, 1.70, 0), skin)
	make_part.call(head, SphereMesh.new(), Vector3(1.06, 0.55, 1.06), Vector3(0, 0.22, -0.02), Color(0.10, 0.09, 0.08))
	if has_beard:
		make_part.call(head, BoxMesh.new(), Vector3(0.45, 0.14, 0.22), Vector3(0, -0.22, 0.36), Color(0.10, 0.09, 0.08))

	var l_leg := Node3D.new()
	l_leg.position = Vector3(-0.11, 0.74, 0)
	make_part.call(l_leg, CylinderMesh.new(), Vector3(0.16, 0.70, 0.16), Vector3(0, -0.35, 0), pants)
	root.add_child(l_leg)

	var r_leg := Node3D.new()
	r_leg.position = Vector3(0.11, 0.74, 0)
	make_part.call(r_leg, CylinderMesh.new(), Vector3(0.16, 0.70, 0.16), Vector3(0, -0.35, 0), pants)
	root.add_child(r_leg)

	var l_arm := Node3D.new()
	l_arm.position = Vector3(-0.28, 1.38, 0)
	make_part.call(l_arm, CylinderMesh.new(), Vector3(0.12, 0.56, 0.12), Vector3(0, -0.28, 0), skin)
	root.add_child(l_arm)

	var r_arm := Node3D.new()
	r_arm.position = Vector3(0.28, 1.38, 0)
	make_part.call(r_arm, CylinderMesh.new(), Vector3(0.12, 0.56, 0.12), Vector3(0, -0.28, 0), skin)
	root.add_child(r_arm)

	return {"root": root, "l_leg": l_leg, "r_leg": r_leg, "l_arm": l_arm, "r_arm": r_arm}

func _spawn_npcs() -> void:
	var defs := [
		{"id": "maa", "name": "Maa", "pos": Vector3(-58, 0.2, -4.2), "color": Color(0.88, 0.11, 0.28), "female": true, "beard": false},
		{"id": "papa", "name": "Papa", "pos": Vector3(-51, 0.2, -3.5), "color": Color(0.28, 0.33, 0.41), "female": false, "beard": true},
		{"id": "rival", "name": "Rishabh Verma", "pos": Vector3(-26, 0.2, -4.0), "color": Color(0.01, 0.52, 0.78), "female": false, "beard": false},
		{"id": "friend", "name": "Rohan", "pos": Vector3(4, 0.2, -3.6), "color": Color(0.85, 0.47, 0.02), "female": false, "beard": false},
		{"id": "chaiwala", "name": "Raju Bhaiya", "pos": Vector3(24, 0.2, -4.2), "color": Color(0.7, 0.32, 0.04), "female": false, "beard": true},
	]
	for d in defs:
		var rig := _create_human_rig(d["color"], Color(0.78, 0.55, 0.40), d["female"], d["beard"])
		var root: Node3D = rig["root"]
		root.position = d["pos"]

		var lbl := Label3D.new()
		lbl.text = d["name"]
		lbl.position = Vector3(0, 2.15, 0)
		lbl.font_size = 36
		lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		root.add_child(lbl)

		var q_lbl := Label3D.new()
		q_lbl.text = "!"
		q_lbl.modulate = Color(1, 0.78, 0.1)
		q_lbl.position = Vector3(0, 2.55, 0)
		q_lbl.font_size = 64
		q_lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		root.add_child(q_lbl)

		add_child(root)
		npcs.append({"id": d["id"], "name": d["name"], "node": root, "q_lbl": q_lbl})

func _spawn_ambient_walkers() -> void:
	var specs := [
		{"x": -35.0, "z": -2.2, "dir": 1.0, "col": Color(0.86, 0.15, 0.47), "fem": true},
		{"x": 12.0, "z": -3.4, "dir": -1.0, "col": Color(0.01, 0.52, 0.78), "fem": false},
		{"x": 28.0, "z": -36.5, "dir": 1.0, "col": Color(0.92, 0.70, 0.03), "fem": false},
		{"x": -12.0, "z": 26.5, "dir": 1.0, "col": Color(0.09, 0.64, 0.29), "fem": true},
	]
	for sp in specs:
		var rig := _create_human_rig(sp["col"], Color(0.75, 0.52, 0.38), sp["fem"], not sp["fem"])
		var root: Node3D = rig["root"]
		root.position = Vector3(sp["x"], 0.2, sp["z"])
		add_child(root)
		walkers.append({"rig": rig, "x": sp["x"], "z": sp["z"], "dir": sp["dir"], "phase": randf() * 6.0})

func _create_detailed_car(col: Color) -> Node3D:
	var glb := _try_load_glb("res://assets/models/car.glb")
	if glb:
		return glb
	var car := Node3D.new()
	var body := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(1.85, 0.72, 4.1)
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = col
	bm.material = bmat
	body.mesh = bm
	body.position = Vector3(0, 0.62, 0)
	car.add_child(body)

	var cabin := MeshInstance3D.new()
	var cm := BoxMesh.new()
	cm.size = Vector3(1.56, 0.56, 2.1)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color(0.08, 0.12, 0.2)
	cm.material = cmat
	cabin.mesh = cm
	cabin.position = Vector3(0, 1.24, -0.1)
	car.add_child(cabin)

	for wx in [-0.9, 0.9]:
		for wz in [-1.25, 1.25]:
			var w := MeshInstance3D.new()
			var wm := CylinderMesh.new()
			wm.top_radius = 0.34
			wm.bottom_radius = 0.34
			wm.height = 0.24
			var wmat := StandardMaterial3D.new()
			wmat.albedo_color = Color(0.1, 0.1, 0.1)
			wm.material = wmat
			w.mesh = wm
			w.rotation_degrees = Vector3(0, 0, 90)
			w.position = Vector3(wx, 0.34, wz)
			car.add_child(w)
	return car

func _spawn_traffic() -> void:
	var glb_auto := _try_load_glb("res://assets/models/auto.glb")
	if glb_auto:
		auto_rickshaw = glb_auto
	else:
		auto_rickshaw = Node3D.new()
		var ab := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(2.8, 0.85, 1.4)
		var amat := StandardMaterial3D.new()
		amat.albedo_color = Color(0.08, 0.5, 0.24)
		bm.material = amat
		ab.mesh = bm
		ab.position = Vector3(0, 0.65, 0)
		auto_rickshaw.add_child(ab)

		var hood := MeshInstance3D.new()
		var hm := BoxMesh.new()
		hm.size = Vector3(2.2, 0.9, 1.35)
		var hmat := StandardMaterial3D.new()
		hmat.albedo_color = Color(0.95, 0.78, 0.1)
		hm.material = hmat
		hood.mesh = hm
		hood.position = Vector3(-0.1, 1.45, 0)
		auto_rickshaw.add_child(hood)
	auto_rickshaw.position = Vector3(auto_x, 0.02, 6.2)
	add_child(auto_rickshaw)

	traffic_car = _create_detailed_car(Color(0.86, 0.15, 0.15))
	traffic_car.position = Vector3(45.5, 0.02, car_z)
	add_child(traffic_car)

func _build_minimap() -> void:
	var hud := $HUD
	var panel := Panel.new()
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	panel.offset_left = -155
	panel.offset_top = -135
	panel.offset_right = -15
	panel.offset_bottom = -15
	hud.add_child(panel)

	minimap_player_dot = ColorRect.new()
	minimap_player_dot.size = Vector2(8, 8)
	minimap_player_dot.color = Color(0.2, 0.95, 0.45)
	panel.add_child(minimap_player_dot)

func _process(delta: float) -> void:
	if accident_cd > 0:
		accident_cd -= delta

	for cl in clouds:
		cl.position.x += delta * 1.2
		if cl.position.x > 100.0:
			cl.position.x = -100.0

	var quest_npc: String = str(GameState.get_current_chapter()["npc"])
	for n in npcs:
		n["q_lbl"].visible = (not GameState.quest_completed) and (n["id"] == quest_npc)
		n["node"].look_at(Vector3(player.global_position.x, 0.2, player.global_position.z), Vector3.UP, true)

	for w in walkers:
		var wx: float = float(w["x"]) + float(w["dir"]) * delta * 1.6
		if wx > 70.0:
			wx = 70.0
			w["dir"] = -1.0
		elif wx < -70.0:
			wx = -70.0
			w["dir"] = 1.0
		w["x"] = wx
		var ph: float = float(w["phase"]) + delta * 8.0
		w["phase"] = ph
		var sw: float = sin(ph) * 0.5
		var rig: Dictionary = w["rig"]
		rig["root"].position = Vector3(wx, 0.2, float(w["z"]))
		rig["root"].rotation.y = PI * 0.5 if float(w["dir"]) > 0.0 else -PI * 0.5
		rig["l_leg"].rotation.x = sw
		rig["r_leg"].rotation.x = -sw
		rig["l_arm"].rotation.x = -sw * 0.7
		rig["r_arm"].rotation.x = sw * 0.7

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

	if minimap_player_dot:
		var mx: float = clampf((player.global_position.x + 85.0) / 170.0, 0.0, 1.0) * 132.0
		var mz: float = clampf((player.global_position.z + 70.0) / 140.0, 0.0, 1.0) * 112.0
		minimap_player_dot.position = Vector2(mx, mz)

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
