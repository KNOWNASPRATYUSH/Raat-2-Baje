extends CharacterBody3D

signal interact_pressed
signal camera_toggled(is_pov: bool)

const WALK_SPEED := 11.5
const JUMP_VELOCITY := 5.5
const GRAVITY := 18.0
const MOUSE_SENS := 0.004

var is_pov: bool = true
var paused: bool = false
var yaw: float = -PI * 0.5
var pitch: float = -0.05
var dragging: bool = false
var walk_phase: float = 0.0

@onready var head_pivot: Node3D = $HeadPivot
@onready var pov_cam: Camera3D = $HeadPivot/PovCamera
@onready var third_cam: Camera3D = $HeadPivot/ThirdPersonCamera
@onready var body_mesh: Node3D = $BodyMesh

var left_leg: Node3D
var right_leg: Node3D
var left_arm: Node3D
var right_arm: Node3D

func _ready() -> void:
	rotation.y = yaw
	head_pivot.rotation.x = pitch
	_build_articulated_body()
	_update_camera_mode()
	_update_height_scale()

func _build_articulated_body() -> void:
	for child in body_mesh.get_children():
		child.queue_free()
	if body_mesh is MeshInstance3D:
		(body_mesh as MeshInstance3D).mesh = null

	var skin := Color(0.78, 0.55, 0.40)
	var shirt := Color(0.95, 0.95, 0.94) if GameState.age < 15 else Color(0.15, 0.39, 0.92)
	var pants := Color(0.24, 0.22, 0.20) if GameState.age < 15 else Color(0.12, 0.16, 0.23)

	# Torso
	_part(body_mesh, BoxMesh.new(), Vector3(0.46, 0.68, 0.26), Vector3(0, 1.08, 0), shirt)
	# Neck & Head
	_part(body_mesh, CylinderMesh.new(), Vector3(0.16, 0.18, 0.16), Vector3(0, 1.48, 0), skin)
	var head := _part(body_mesh, SphereMesh.new(), Vector3(0.36, 0.40, 0.38), Vector3(0, 1.70, 0), skin)
	_part(head, SphereMesh.new(), Vector3(1.06, 0.55, 1.06), Vector3(0, 0.22, -0.02), Color(0.11, 0.10, 0.09))

	# Pivoted Limbs
	left_leg = Node3D.new()
	left_leg.position = Vector3(-0.12, 0.74, 0)
	_part(left_leg, CylinderMesh.new(), Vector3(0.17, 0.70, 0.17), Vector3(0, -0.35, 0), pants)
	_part(left_leg, BoxMesh.new(), Vector3(0.18, 0.10, 0.28), Vector3(0, -0.69, -0.04), Color(0.08, 0.08, 0.09))
	body_mesh.add_child(left_leg)

	right_leg = Node3D.new()
	right_leg.position = Vector3(0.12, 0.74, 0)
	_part(right_leg, CylinderMesh.new(), Vector3(0.17, 0.70, 0.17), Vector3(0, -0.35, 0), pants)
	_part(right_leg, BoxMesh.new(), Vector3(0.18, 0.10, 0.28), Vector3(0, -0.69, -0.04), Color(0.08, 0.08, 0.09))
	body_mesh.add_child(right_leg)

	left_arm = Node3D.new()
	left_arm.position = Vector3(-0.30, 1.38, 0)
	_part(left_arm, CylinderMesh.new(), Vector3(0.13, 0.58, 0.13), Vector3(0, -0.28, 0), skin)
	body_mesh.add_child(left_arm)

	right_arm = Node3D.new()
	right_arm.position = Vector3(0.30, 1.38, 0)
	_part(right_arm, CylinderMesh.new(), Vector3(0.13, 0.58, 0.13), Vector3(0, -0.28, 0), skin)
	body_mesh.add_child(right_arm)

func _part(parent: Node3D, m: PrimitiveMesh, sz: Vector3, pos: Vector3, col: Color) -> MeshInstance3D:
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

func _update_height_scale() -> void:
	var s := GameState.get_height_scale()
	scale = Vector3(s, s, s)

func _update_camera_mode() -> void:
	pov_cam.current = is_pov
	third_cam.current = not is_pov
	body_mesh.visible = not is_pov
	emit_signal("camera_toggled", is_pov)

func _input(event: InputEvent) -> void:
	if paused:
		dragging = false
		return
	if event is InputEventMouseButton and (event.button_index == MOUSE_BUTTON_LEFT or event.button_index == MOUSE_BUTTON_RIGHT):
		dragging = event.pressed
	elif event is InputEventMouseMotion and dragging:
		yaw -= event.relative.x * MOUSE_SENS
		pitch = clampf(pitch - event.relative.y * MOUSE_SENS, -0.55, 0.55)
		rotation.y = yaw
		head_pivot.rotation.x = pitch
	elif event.is_action_pressed("toggle_camera"):
		is_pov = not is_pov
		_update_camera_mode()
	elif event.is_action_pressed("interact"):
		emit_signal("interact_pressed")

func _physics_process(delta: float) -> void:
	_update_height_scale()
	if paused:
		return

	if not is_on_floor():
		velocity.y -= GRAVITY * delta

	if Input.is_action_just_pressed("jump") and is_on_floor():
		velocity.y = JUMP_VELOCITY

	var input_dir := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()
	if direction:
		velocity.x = direction.x * WALK_SPEED
		velocity.z = direction.z * WALK_SPEED
		walk_phase += delta * 10.5
		var sw := sin(walk_phase) * 0.55
		left_leg.rotation.x = sw
		right_leg.rotation.x = -sw
		left_arm.rotation.x = -sw * 0.75
		right_arm.rotation.x = sw * 0.75
	else:
		velocity.x = move_toward(velocity.x, 0, WALK_SPEED)
		velocity.z = move_toward(velocity.z, 0, WALK_SPEED)
		left_leg.rotation.x = move_toward(left_leg.rotation.x, 0, delta * 8)
		right_leg.rotation.x = move_toward(right_leg.rotation.x, 0, delta * 8)
		left_arm.rotation.x = move_toward(left_arm.rotation.x, 0, delta * 8)
		right_arm.rotation.x = move_toward(right_arm.rotation.x, 0, delta * 8)

	move_and_slide()
