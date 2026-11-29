extends Node3D
# Reads a timeline file, builds the set from the map JSON, steps the scene at a fixed frame rate and writes two image
# sequences from the same performance: the overhead thermal view and one performer's helmet camera.
#   godot --path engine_spike/godot -- timeline=<file.json> out=<dir> [w=1280] [h=720] [still=<seconds>]
var T: Dictionary; var S: Dictionary; var K := 1.0 / 64.0; var OX := 400.0; var OY := 576.0
var actors := {}; var out_dir := ""; var W := 1280; var H := 720
var vp_top: SubViewport; var vp_body: SubViewport; var vp_post: SubViewport
var cam_body: Camera3D; var post_mat: ShaderMaterial; var stamp: Label; var flash: OmniLight3D; var flash_until := -1.0
const WALL_H := 3.2

func w(px: float, py: float) -> Vector3: return Vector3((px - OX) * K, 0, (py - OY) * K)      # map pixels -> metres (map y is down = +Z)
func m(a: Array) -> Vector3: return Vector3(a[0], 0, a[1])                                   # the map's own metres ("places")

func _ready() -> void:
	var args := {}
	for a in OS.get_cmdline_user_args():
		var kv := a.split("=", true, 1)
		if kv.size() == 2: args[kv[0]] = kv[1]
	T = JSON.parse_string(FileAccess.get_file_as_string(args.get("timeline", "res://timeline.json")))
	S = JSON.parse_string(FileAccess.get_file_as_string(T.map))
	K = 1.0 / S.origin.pxPerM; OX = S.origin.x; OY = S.origin.y
	out_dir = args.get("out", "user://out"); W = int(args.get("w", 1280)); H = int(args.get("h", 720))
	DirAccess.make_dir_recursive_absolute(out_dir)
	_build_set(); _build_cameras()
	for id in T.actors:
		var d: Dictionary = T.actors[id]; var a := Actor.new(); add_child(a); a.name = id
		a.setup(d.char, Color(d.get("tint", "#70dcff")), d.get("mode", "cold"))
		a.position = m(d.at); a.face(m(d.look)); a.play(d.get("clip", "idle"), 0.0); a.after_move = d.get("clip", "idle"); actors[id] = a
	var bad := []                                                       # a cue that names someone or something that does not exist stops the shoot
	for cue in T.cues:
		var id: String = cue.get("who", cue.get("flash", ""))
		if not actors.has(id): bad.append("t=%s: no performer '%s'" % [cue.t, id]); continue
		for k in ["anim", "clip", "then"]:
			if cue.has(k) and not actors[id].has_action(cue[k]): bad.append("t=%s: %s has no action '%s'" % [cue.t, id, cue[k]])
		if cue.has("push") and not actors.has(cue.push.from): bad.append("t=%s: no performer '%s'" % [cue.t, cue.push.from])
	if not actors.has(T.bodycam): bad.append("bodycam: no performer '%s'" % T.bodycam)
	if bad.size() > 0:
		for b in bad: print("TIMELINE ERROR ", b)
		get_tree().quit(1); return
	actors[T.bodycam].wears_camera()
	_run(float(args.get("still", -1)))

# ---- the set: floor plate for the overhead view (layer 1); walls, bars, doors, pillars and lights for the helmet view (layer 2)
func _mat(col: Color, rough := 0.9, metal := 0.0) -> StandardMaterial3D:
	var s := StandardMaterial3D.new(); s.albedo_color = col; s.roughness = rough; s.metallic = metal; return s
func _box(a: Vector3, b: Vector3, y0: float, y1: float, mat: Material) -> void:
	var mi := MeshInstance3D.new(); var bm := BoxMesh.new()
	bm.size = Vector3(max(abs(b.x - a.x), 0.02), y1 - y0, max(abs(b.z - a.z), 0.02)); mi.mesh = bm; mi.material_override = mat
	mi.position = Vector3((a.x + b.x) / 2, (y0 + y1) / 2, (a.z + b.z) / 2); mi.layers = 2; add_child(mi)
func _build_set() -> void:
	var c: Dictionary = S.canvas; var p: Dictionary = T.plate; var f: Dictionary = p.fit
	var plate := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(c.w * f.sx * K, c.h * f.sy * K); plate.mesh = pm
	plate.position = w(f.dx + c.w * f.sx / 2, f.dy + c.h * f.sy / 2); plate.layers = 1
	var sm := StandardMaterial3D.new(); sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sm.albedo_texture = ImageTexture.create_from_image(Image.load_from_file(p.xray)); sm.albedo_color = Color(0.72, 0.72, 0.72); plate.material_override = sm; add_child(plate)
	var wall := _mat(Color(0.42, 0.45, 0.43)); var floor_m := _mat(Color(0.25, 0.26, 0.25), 0.7); var steel := _mat(Color(0.20, 0.21, 0.22), 0.45, 0.6)
	_box(w(0, 0), w(c.w, c.h), -0.1, 0.0, floor_m); _box(w(0, 0), w(c.w, c.h), WALL_H, WALL_H + 0.1, wall)
	var hw: float = S.wall / 2.0
	for seg in S.walls:
		var vert: bool = seg[0] == seg[2]; var lo: float = min(seg[1], seg[3]) if vert else min(seg[0], seg[2]); var hi: float = max(seg[1], seg[3]) if vert else max(seg[0], seg[2])
		var cuts := []
		for d in S.doors:
			if d.axis == "v" and vert and abs(d.hx - seg[0]) < 2: cuts.append([d.hy, d.hy + d.width, d])
			if d.axis == "h" and not vert and abs(d.hy - seg[1]) < 2: cuts.append([d.hx, d.hx + d.width, d])
		cuts.sort_custom(func(x, y): return x[0] < y[0])
		var piece := func(a0: float, a1: float, y0: float, y1: float, mt: Material) -> void:
			if a1 - a0 < 1: return
			if vert: _box(w(seg[0] - hw, a0), w(seg[0] + hw, a1), y0, y1, mt)
			else: _box(w(a0, seg[1] - hw), w(a1, seg[1] + hw), y0, y1, mt)
		var at := lo
		for cut in cuts:
			var a0: float = max(cut[0], lo); var a1: float = min(cut[1], hi)
			if a1 <= a0: continue
			piece.call(at, a0, 0.0, WALL_H, wall); piece.call(a0, a1, 2.3, WALL_H, wall)
			if cut[2].get("heavy", false): piece.call(a0, a1, 0.0, 2.3, steel)
			else:
				var n: int = max(2, int((a1 - a0) * K / 0.14))
				for i in n + 1:
					var q: float = a0 + (a1 - a0) * i / n; var bar := MeshInstance3D.new(); var cy := CylinderMesh.new()
					cy.top_radius = 0.022; cy.bottom_radius = 0.022; cy.height = 2.3; bar.mesh = cy; bar.material_override = steel; bar.layers = 2
					bar.position = (w(seg[0], q) if vert else w(q, seg[1])) + Vector3(0, 1.15, 0); add_child(bar)
			at = a1
		piece.call(at, hi, 0.0, WALL_H, wall)
	for pr in S.props:
		var a := w(pr.x - pr.w / 2.0, pr.y - pr.h / 2.0); var b := w(pr.x + pr.w / 2.0, pr.y + pr.h / 2.0)
		_box(a, b, 0.0, WALL_H if pr.type == "pillar" else 0.5, wall if pr.type == "pillar" else steel)
	for lx in T.get("lamps", []):
		var l := OmniLight3D.new(); l.position = m(lx) + Vector3(0, 2.9, 0); l.light_energy = 0.6; l.omni_range = 9; l.light_color = Color(0.85, 0.92, 1.0); l.light_cull_mask = 2; l.layers = 2; add_child(l)

func _build_cameras() -> void:
	vp_top = SubViewport.new(); vp_top.size = Vector2i(W, H); vp_top.render_target_update_mode = SubViewport.UPDATE_ALWAYS; vp_top.msaa_3d = Viewport.MSAA_4X; add_child(vp_top)
	var top := Camera3D.new(); top.projection = Camera3D.PROJECTION_ORTHOGONAL; top.size = T.top.width * H / W; top.cull_mask = 1; top.far = 60
	var e1 := Environment.new(); e1.background_mode = Environment.BG_COLOR; e1.background_color = Color.BLACK
	e1.glow_enabled = true; e1.glow_intensity = 1.5; e1.glow_bloom = 0.0; e1.glow_hdr_threshold = 0.25; e1.glow_strength = 1.15; e1.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	top.environment = e1; vp_top.add_child(top); top.position = m(T.top.center) + Vector3(0, 25, 0); top.rotation_degrees = Vector3(-90, 0, 0); top.current = true

	vp_body = SubViewport.new(); vp_body.size = Vector2i(W, H); vp_body.render_target_update_mode = SubViewport.UPDATE_ALWAYS; vp_body.msaa_3d = Viewport.MSAA_4X; add_child(vp_body)
	cam_body = Camera3D.new(); cam_body.fov = 92; cam_body.near = 0.08; cam_body.far = 80; cam_body.cull_mask = 2
	var e2 := Environment.new(); e2.background_mode = Environment.BG_COLOR; e2.background_color = Color(0.005, 0.006, 0.008)
	e2.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e2.ambient_light_color = Color(0.55, 0.65, 0.8); e2.ambient_light_energy = 0.10
	e2.tonemap_mode = Environment.TONE_MAPPER_FILMIC; e2.glow_enabled = true; e2.glow_intensity = 0.5
	e2.fog_enabled = true; e2.fog_light_color = Color(0.02, 0.025, 0.03); e2.fog_density = 0.02
	cam_body.environment = e2; vp_body.add_child(cam_body); cam_body.current = true
	var torch := SpotLight3D.new(); torch.spot_range = 22; torch.spot_angle = 30; torch.light_energy = 5.0; torch.light_color = Color(1.0, 0.96, 0.88); torch.shadow_enabled = true; torch.light_cull_mask = 2; torch.layers = 2
	torch.position = Vector3(0.12, -0.05, 0); cam_body.add_child(torch)
	flash = OmniLight3D.new(); flash.omni_range = 9; flash.light_color = Color(1.0, 0.8, 0.5); flash.light_energy = 0; flash.light_cull_mask = 2; flash.layers = 2; add_child(flash)

	vp_post = SubViewport.new(); vp_post.size = Vector2i(W, H); vp_post.render_target_update_mode = SubViewport.UPDATE_ALWAYS; vp_post.disable_3d = true; add_child(vp_post)
	var rect := ColorRect.new(); rect.size = Vector2(W, H); post_mat = ShaderMaterial.new(); post_mat.shader = preload("res://bodycam.gdshader")
	post_mat.set_shader_parameter("src", vp_body.get_texture()); rect.material = post_mat; vp_post.add_child(rect)
	stamp = Label.new(); stamp.position = Vector2(W * 0.035, H * 0.045); stamp.add_theme_font_size_override("font_size", int(H * 0.032)); stamp.add_theme_color_override("font_color", Color(1, 1, 1, 0.85)); vp_post.add_child(stamp)

func _aim_body_camera(now: float) -> void:
	var a: Actor = actors[T.bodycam]; var f := a.forward()
	var pos := a.head_point() + f * 0.19 + Vector3(0, 0.07, 0)
	var sway := Vector3(sin(now * 1.7) * 0.012 + sin(now * 5.3) * 0.005, sin(now * 2.3) * 0.010, sin(now * 1.1) * 0.012)      # a head is never still
	cam_body.global_transform = Transform3D(Basis.looking_at(f + Vector3(0, -0.07, 0), Vector3.UP), pos) * Transform3D(Basis.from_euler(sway), Vector3.ZERO)
	stamp.text = "%s  CAM-01   REC  00:00:%05.2f" % [T.bodycam, now]; post_mat.set_shader_parameter("t", now)

func _fire(cue: Dictionary) -> void:
	if cue.has("flash"):
		var a: Actor = actors[cue.flash]; flash.global_position = a.global_position + a.forward() * 0.8 + Vector3(0, 1.3, 0); flash.light_energy = 14.0; flash_until = cue.t + 0.07; return
	var a: Actor = actors[cue.who]
	if cue.has("move"):
		a.then_at = -1.0; a.shoved = false; a.move_to = m(cue.move); a.move_speed = cue.get("speed", a.speeds.get(cue.get("clip", "walk"), 1.2)); a.after_move = cue.get("then", "idle"); a.play(cue.get("clip", "walk"))
	elif cue.has("anim"):
		a.move_to = null; a.then_at = -1.0; a.play(cue.anim, cue.get("blend", 0.12))
		var length: float = a.player.get_animation(cue.anim).length
		if cue.has("then"): a.then_clip = cue.then; a.then_at = cue.t + length
		if cue.has("push"):                                             # thrown straight back from whoever struck: {"from": id, "dist": metres}
			var away: Vector3 = a.global_position - actors[cue.push.from].global_position; away.y = 0
			var q: Vector3 = a.global_position + away.normalized() * cue.push.dist; cue["to"] = [q.x, q.z]
		if cue.has("to"): a.move_to = m(cue.to); a.shoved = true; a.move_speed = (a.move_to - a.global_position).length() / (length * cue.get("over", 0.7))      # thrown back while the clip plays
	if cue.has("look"): a.face(m(cue.look))

func _run(still: float) -> void:
	var fps: float = T.fps; var dt := 1.0 / fps; var cues: Array = T.cues.duplicate(); cues.sort_custom(func(x, y): return x.t < y.t)
	var n := int(T.duration * fps); var ci := 0; var t0 := Time.get_ticks_msec()
	await get_tree().process_frame
	for i in n:
		var now := i * dt
		while ci < cues.size() and cues[ci].t <= now + 0.0001: _fire(cues[ci]); ci += 1
		if flash_until >= 0 and now > flash_until: flash.light_energy = 0; flash_until = -1.0
		for id in actors: actors[id].step(dt if i > 0 else 0.0, now)
		_aim_body_camera(now)
		if still >= 0 and abs(now - still) > dt * 0.5: continue        # a still: act everything out, draw only the one frame
		await RenderingServer.frame_post_draw
		await RenderingServer.frame_post_draw                           # the helmet picture goes through a second pass, drawn a frame later
		vp_top.get_texture().get_image().save_jpg("%s/top_%04d.jpg" % [out_dir, i], 0.93)
		vp_post.get_texture().get_image().save_jpg("%s/body_%04d.jpg" % [out_dir, i], 0.93)
	print("SHOT %d frames in %.1f s" % [n, (Time.get_ticks_msec() - t0) / 1000.0])
	get_tree().quit()
