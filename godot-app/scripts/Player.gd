extends CharacterBody3D

signal interact_pressed
signal camera_toggled(is_pov: bool)

const WALK_SPEED := 11.0
const JUMP_VELOCITY := 5.5
const GRAVITY := 18.0
const MOUSE_SENS := 0.004

var is_pov: bool = true
var paused: bool = false
var yaw: float = -PI * 0.5
var pitch: float = -0.05
var dragging: bool = false

@onready var head_pivot: Node3D = $HeadPivot
@onready var pov_cam: Camera3D = $HeadPivot/PovCamera
@onready var third_cam: Camera3D = $HeadPivot/ThirdPersonCamera
@onready var body_mesh: Node3D = $BodyMesh

func _ready() -> void:
	_update_camera_mode()
	_update_height_scale()

func _update_height_scale() -> void:
	var s := GameState.get_height_scale()
	scale = Vector3(s, s, s)

func _update_camera_mode() -> void:
	pov_cam.current = is_pov
	third_cam.current = not is_pov
	body_mesh.visible = not is_pov
	emit_signal("camera_toggled", is_pov)

func _unhandled_input(event: InputEvent) -> void:
	if paused:
		return
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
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
	else:
		velocity.x = move_toward(velocity.x, 0, WALK_SPEED)
		velocity.z = move_toward(velocity.z, 0, WALK_SPEED)

	move_and_slide()
