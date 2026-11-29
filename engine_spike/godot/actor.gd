class_name Actor extends Node3D
# One performer: a rigged body, every exported action on one skeleton, and for each action the kit it is seen with
# (a rifle slung on the back in one, in the hands in another). Drawn in thermal for the overhead camera (layer 1) and,
# when asked, a second time in plain colour for the helmet camera (layer 2).
const THERMAL := preload("res://thermal.gdshader")
const HEATS := {"ember": [0.42, 0.22, 1.0], "roused": [0.88, 0.70, 0.85], "boss": [1.0, 0.80, 0.62], "hot": [1.0, 0.75, 0.85]}   # strength, rim, gamma
const LOOPS := ["walk", "idle", "run", "aim"]
# The two animation libraries use two differently named skeletons, so a performer has one body per skeleton and the body that owns
# the playing action is the one shown. base/player/skel/head/hips/kits/first always describe the body in use.
var bodies: Array[Dictionary] = []; var owner_of := {}
var base: Node3D; var player: AnimationPlayer; var skel: Skeleton3D; var head := -1; var hips := -1
var speeds := {}; var follows := {}; var kits := {}; var first := ""
var clip := ""; var then_clip := ""; var then_at := -1.0
var reals: Array[MeshInstance3D] = []
var move_to = null; var move_speed := 1.0; var after_move := "idle"; var shoved := false       # shoved = carried across the floor by a blow: no turning, no walk cycle

static func _find(n: Node, type: String) -> Node: return n.find_children("*", type, true, false)[0]

func setup(char_name: String, tint: Color, mode: String, real := true, rim := true) -> void:
	var dir := "res://chars/%s/" % char_name; var files := Array(DirAccess.get_files_at(dir)).filter(func(f): return f.ends_with(".glb")); files.sort()
	if files.has("walk.glb"): files.erase("walk.glb"); files.push_front("walk.glb")
	for f: String in files:
		var act := f.get_basename(); var meta: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(dir + act + ".json"))
		if meta.has("speed_mps"): speeds[act] = meta.speed_mps
		if meta.get("follow", 0) == 1: follows[act] = true
		var scn: Node3D = load(dir + f).instantiate(); var sk: Skeleton3D = _find(scn, "Skeleton3D"); var p: AnimationPlayer = _find(scn, "AnimationPlayer")
		var sig := "%d %s" % [sk.get_bone_count(), sk.get_bone_name(sk.get_bone_count() - 1)]; var body := {}
		for b in bodies:
			if b.sig == sig: body = b
		if body.is_empty():                                               # the first action on this skeleton brings the body
			body = {"sig": sig, "node": scn, "player": p, "skel": sk, "kits": {act: []}, "first": act, "head": -1, "hips": -1}
			body.lib = p.get_animation_library(p.get_animation_library_list()[0]); add_child(scn); scn.visible = false; bodies.append(body)
			for c in sk.get_children():
				if c is BoneAttachment3D: body.kits[act].append(c)
			for n in ["Head", "DEF-head"]:
				if sk.find_bone(n) >= 0: body.head = sk.find_bone(n)
			for n in ["pelvis", "DEF-hips"]:
				if sk.find_bone(n) >= 0: body.hips = sk.find_bone(n)
			p.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		else:                                                             # later actions lend their animation and their kit
			body.kits[act] = []
			for a in p.get_animation_list():
				if not body.lib.has_animation(a): body.lib.add_animation(a, p.get_animation(a).duplicate())
			for c in sk.get_children():
				if c is BoneAttachment3D:
					var bone: String = c.bone_name; sk.remove_child(c); c.owner = null; body.skel.add_child(c); c.bone_name = bone; c.visible = false; body.kits[act].append(c)
			scn.free()
		owner_of[act] = body
		if LOOPS.has(act): body.player.get_animation(act).loop_mode = Animation.LOOP_LINEAR
	_use(bodies[0])
	var heat: Array = HEATS.get(mode, HEATS.hot)
	for mi: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		mi.layers = 1; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var copy: MeshInstance3D = null
		if real: copy = mi.duplicate() as MeshInstance3D; mi.get_parent().add_child(copy); copy.layers = 2; reals.append(copy)
		for i in mi.mesh.get_surface_count():
			var src := mi.mesh.surface_get_material(i); var nm := String(src.resource_name) if src else "body"
			var m := ShaderMaterial.new(); m.shader = THERMAL
			m.set_shader_parameter("kind", {"gun": 1, "kit": 2, "glow": 3}.get(nm, 0))
			m.set_shader_parameter("gain", {"skin": 1.15, "cloth": 0.85, "kit": 0.85}.get(nm, 1.0))
			m.set_shader_parameter("hot", mode != "cold"); m.set_shader_parameter("idc", Vector3(tint.r, tint.g, tint.b))
			m.set_shader_parameter("hs", heat[0]); m.set_shader_parameter("gam", heat[2])
			m.set_shader_parameter("rim_k", (0.75 if mode == "cold" else heat[1]) if rim else 0.0)
			mi.set_surface_override_material(i, m)
			if copy == null: continue
			var r := StandardMaterial3D.new(); r.roughness = 0.85
			if mode == "cold": r.albedo_color = {"kit": Color(0.09, 0.10, 0.08), "gun": Color(0.04, 0.04, 0.05)}.get(nm, Color(0.13, 0.15, 0.17))
			else: r.albedo_color = {"kit": Color(0.2, 0.2, 0.2), "gun": Color(0.1, 0.1, 0.1)}.get(nm, Color(0.62, 0.30, 0.12))
			if nm == "glow":
				r.emission_enabled = true; r.emission = tint; r.emission_energy_multiplier = 0.5 if mode == "cold" else 1.6; r.albedo_color = Color(tint, 0.10 if mode == "cold" else 1.0)
				if mode == "cold": copy.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; r.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; r.cull_mode = BaseMaterial3D.CULL_DISABLED
			copy.set_surface_override_material(i, r)

func set_size(k: float) -> void:                    # drawn larger than life on the overhead feed; heat is still read from true height
	scale = Vector3.ONE * k
	for mi: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		if mi.layers == 1:
			for i in mi.mesh.get_surface_count(): (mi.get_surface_override_material(i) as ShaderMaterial).set_shader_parameter("size", k)

var _cool := 1.0
func set_cool(v: float) -> void:                    # how much heat is left in the figure (1 alive .. towards 0 as a body cools)
	if abs(v - _cool) < 0.01: return
	_cool = v
	for mi: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		if mi.layers == 1:
			for i in mi.mesh.get_surface_count(): (mi.get_surface_override_material(i) as ShaderMaterial).set_shader_parameter("cool", v)

func wears_camera() -> void:                       # the wearer's own body must not shadow the torch on their helmet
	for r in reals: r.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _use(body: Dictionary) -> void:
	for b in bodies: b.node.visible = b == body
	base = body.node; player = body.player; skel = body.skel; kits = body.kits; first = body.first; head = body.head; hips = body.hips

func has_action(name: String) -> bool: return owner_of.has(name)

func play(name: String, blend := 0.18, loop := -1) -> void:
	if not owner_of.has(name): return
	var body: Dictionary = owner_of[name]
	if loop >= 0: body.player.get_animation(name).loop_mode = Animation.LOOP_LINEAR if loop == 1 else Animation.LOOP_NONE
	if name == clip: return
	if body.node != base: _use(body); blend = 0.0                  # another skeleton: a cut, there is nothing to blend from
	var shown: Array = kits[name] if kits.has(name) else kits[first]
	for k in kits:
		for n in kits[k]: n.visible = false
	for n in shown: n.visible = true
	player.play(name, blend); clip = name

func face(point: Vector3) -> void:
	var d := point - global_position; d.y = 0
	if d.length() > 0.01: rotation.y = atan2(d.x, d.z)          # the models face +Z

func settle() -> void:                              # some actions carry the body away from where it stands (a fall, a slide): keep the hips over the mark, the timeline does the travelling
	if not follows.has(clip) or hips < 0: base.position = Vector3.ZERO; return
	var p := to_local(skel.global_transform * skel.get_bone_global_pose(hips).origin)
	base.position -= Vector3(p.x, 0, p.z)

func step(dt: float, now: float) -> void:
	if move_to != null:
		var d: Vector3 = move_to - global_position; d.y = 0; var s := move_speed * dt
		if not shoved: face(move_to)
		if s >= d.length():
			global_position = move_to; move_to = null
			if not shoved: play(after_move)
			shoved = false
		else: global_position += d.normalized() * s
	if then_at >= 0 and now >= then_at: then_at = -1.0; play(then_clip)
	player.advance(dt); settle()

func head_point() -> Vector3:
	return skel.global_transform * skel.get_bone_global_pose(head).origin

func forward() -> Vector3:
	return global_transform.basis.z.normalized()
