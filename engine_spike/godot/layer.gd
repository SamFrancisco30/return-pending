extends Node3D
# Shoots the people of an existing overhead timeline and nothing else: every figure follows its keyed track and plays its clips,
# the camera matches the compositor's, and each frame is written as figures on a transparent ground for the compositor to lay in.
#   godot --path engine_spike/godot res://layer.tscn -- timeline=<converted.json> out=<dir> [only=<frame,frame,...>]
# With blockout=<figure id> map=<scene.json> it writes instead what that figure's helmet camera sees in the solid set, plainly lit
# (body_NNNN.png): the grey blockout handed to the image model, so the place and everyone's position are the timeline's own.
var T: Dictionary; var actors := {}; var state := {}; var W := 1920; var H := 1080
var vp: SubViewport; var cam: Camera3D; var post: SubViewport; var post_mat: ShaderMaterial

func _sample(keys: Array, t: float, smooth: bool, angle := -1) -> Array:
	if t <= keys[0][0]: return keys[0].slice(1)
	if t >= keys[-1][0]: return keys[-1].slice(1)
	var lo := 0; var hi := keys.size() - 1
	while hi - lo > 1:
		var mid := (lo + hi) >> 1
		if keys[mid][0] <= t: lo = mid
		else: hi = mid
	var a: Array = keys[lo]; var b: Array = keys[hi]; var u: float = (t - a[0]) / (b[0] - a[0])
	if smooth: u = u * u * (3.0 - 2.0 * u)
	var out := []
	for k in range(1, a.size()):
		if k - 1 == angle: out.append(a[k] + fposmod(b[k] - a[k] + 540.0, 360.0) * u - 180.0 * u)
		else: out.append(a[k] + (b[k] - a[k]) * u)
	return out

# ---- what a hit throws off a body. Nothing is simulated: where each piece is depends only on the time since its hit, so any single
# frame can be shot on its own. fx=<style> picks the look:
#   dots    round bright bits that drop and cool on the floor (the first version)
#   shards  slivers that tumble out along the shot and lie where they fall: a dry body breaking
#   sparks  many thin streaks that are gone almost at once: the hit itself, nothing left behind
#   dust    a puff that swells and thins, with a few slivers in it: nine years of dust knocked loose
#   splat   drops that stretch as they fly and leave long stains pointing away from the gun: closest to blood
var FX := "dots"; var frag_mm: MultiMesh; var puff_mm: MultiMesh; var frags := []; var puffs := []
func _build_fragments() -> void:
	var rng := RandomNumberGenerator.new(); var k: float = T.pxPerM; var hits: Array = T.get("hits", [])
	var many: float = {"sparks": 2.2, "dust": 0.45, "shards": 0.8}.get(FX, 1.0)
	for hi in hits.size():
		var h: Dictionary = hits[hi]; rng.seed = 7919 * (hi + 1)
		var heavy: bool = h.kind == "shotgun"; var n := int((46 if heavy else (7 if String(h.kind).begins_with("pistol") else 10)) * many)
		var p0 := Vector3((h.x - T.origin[0]) / k, 1.15, (h.y - T.origin[1]) / k); var dir := Vector3(h.dx, 0, h.dy); var side := Vector3(-h.dy, 0, h.dx)
		for j in n:
			var sp := rng.randf_range(2.5, 7.5) * (1.35 if heavy else 1.0) * (1.5 if FX == "sparks" else 1.0); var spread := rng.randf_range(-1.0, 1.0) * (0.55 if heavy else 0.3)
			var v := (dir + side * spread).normalized() * sp * rng.randf_range(0.35, 1.0) + Vector3(0, rng.randf_range(0.5, 3.2), 0)
			var start := p0 + Vector3(rng.randf_range(-0.12, 0.12), rng.randf_range(-0.35, 0.3), rng.randf_range(-0.12, 0.12))
			var cool: float = rng.randf_range(1.2, 2.8) * ({"sparks": 0.05, "splat": 2.4, "shards": 1.6}.get(FX, 1.0) as float)
			frags.append([h.t, start, v, (v.y + sqrt(v.y * v.y + 19.6 * start.y)) / 9.8, cool, rng.randf_range(0.03, 0.075) * (1.25 if heavy else 1.0), rng.randf_range(0.0, TAU)])
		if FX == "dust":
			for j in (5 if heavy else 2): puffs.append([h.t, p0 + dir * rng.randf_range(0.0, 0.3), dir * rng.randf_range(0.6, 2.2) * (1.6 if heavy else 1.0) + side * rng.randf_range(-0.6, 0.6), rng.randf_range(0.7, 1.3), rng.randf_range(0.35, 0.6) * (1.3 if heavy else 1.0)])
	frag_mm = MultiMesh.new(); frag_mm.transform_format = MultiMesh.TRANSFORM_3D; frag_mm.use_colors = true
	var sm := SphereMesh.new(); sm.radius = 1.0; sm.height = 2.0; sm.radial_segments = 8; sm.rings = 4
	var mat := StandardMaterial3D.new(); mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; mat.vertex_color_use_as_albedo = true; sm.material = mat
	frag_mm.mesh = sm; frag_mm.instance_count = max(1, frags.size()); frag_mm.visible_instance_count = 0
	var mi := MultiMeshInstance3D.new(); mi.multimesh = frag_mm; mi.layers = 1; add_child(mi)
	puff_mm = MultiMesh.new(); puff_mm.transform_format = MultiMesh.TRANSFORM_3D; puff_mm.use_colors = true
	var pm := SphereMesh.new(); pm.radius = 1.0; pm.height = 2.0; pm.radial_segments = 16; pm.rings = 8
	var pmat := StandardMaterial3D.new(); pmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; pmat.vertex_color_use_as_albedo = true; pmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; pm.material = pmat
	puff_mm.mesh = pm; puff_mm.instance_count = max(1, puffs.size()); puff_mm.visible_instance_count = 0
	var pi := MultiMeshInstance3D.new(); pi.multimesh = puff_mm; pi.layers = 1; add_child(pi)

func _fragments_at(now: float) -> void:
	var n := 0
	for f in frags:
		var age: float = now - f[0]
		if age < 0.0 or age > f[3] + f[4]: continue
		var fly: float = min(age, f[3]); var p: Vector3 = f[1] + f[2] * fly + Vector3(0, -4.9 * fly * fly, 0); p.y = max(p.y, 0.02)
		var down: bool = age > f[3]; var rest: float = clamp((age - f[3]) / f[4], 0.0, 1.0); var s: float = f[5] * (1.0 - 0.7 * rest)
		var vel: Vector3 = f[2] + Vector3(0, -9.8 * fly, 0); var flat := Vector3(f[2].x, 0, f[2].z); var b: Basis
		if FX == "dots": b = Basis.from_scale(Vector3(s * (1.7 if down else 1.0), s * (0.3 if down else 1.0), s * (1.7 if down else 1.0)))
		elif FX == "shards":
			if down: b = Basis(Vector3.UP, f[6]) * Basis.from_scale(Vector3(s * 0.55, s * 0.2, s * 2.6))
			else: b = Basis(vel.normalized(), f[6] + age * 14.0) * Basis.looking_at(vel.normalized(), Vector3.UP) * Basis.from_scale(Vector3(s * 0.5, s * 0.5, s * 2.8))
		elif FX == "sparks": s = f[5] * 0.4; b = Basis.looking_at(vel.normalized(), Vector3.UP) * Basis.from_scale(Vector3(s, s, s * (3.0 + vel.length() * 1.3)))
		elif FX == "dust":
			if down: b = Basis(Vector3.UP, f[6]) * Basis.from_scale(Vector3(s * 0.5, s * 0.2, s * 2.0))
			else: b = Basis.looking_at(vel.normalized(), Vector3.UP) * Basis.from_scale(Vector3(s * 0.45, s * 0.45, s * 2.2))
		else:                                                                       # splat
			s = f[5] * (1.0 - 0.35 * rest)
			if down: b = Basis.looking_at(flat.normalized() if flat.length() > 0.01 else Vector3.FORWARD, Vector3.UP) * Basis.from_scale(Vector3(s * 1.25, s * 0.12, s * (2.2 + flat.length() * 0.55)))
			else: b = Basis.looking_at(vel.normalized(), Vector3.UP) * Basis.from_scale(Vector3(s * 0.75, s * 0.75, s * 2.4))
		frag_mm.set_instance_transform(n, Transform3D(b, p))
		var c := Color(1.0, 0.86, 0.5).lerp(Color(1.0, 0.3, 0.06), clamp(age / 0.35, 0.0, 1.0)).lerp(Color(0.42, 0.03, 0.02), rest)       # white-hot, then orange, then going dark on the floor
		if FX == "sparks": c = Color(1.0, 0.97, 0.8).lerp(Color(1.0, 0.5, 0.1), clamp(age / f[3], 0.0, 1.0))
		if FX == "splat": c = Color(1.0, 0.45, 0.12).lerp(Color(0.85, 0.06, 0.03), clamp(age / 0.25, 0.0, 1.0)).lerp(Color(0.34, 0.02, 0.02), rest)
		if FX == "shards" or FX == "dust": c = Color(1.0, 0.8, 0.55).lerp(Color(0.8, 0.32, 0.16), clamp(age / 0.5, 0.0, 1.0)).lerp(Color(0.3, 0.1, 0.08), rest)
		frag_mm.set_instance_color(n, Color(pow(c.r, 2.2), pow(c.g, 2.2), pow(c.b, 2.2), 1.0)); n += 1
	frag_mm.visible_instance_count = n
	n = 0
	for q in puffs:
		var age: float = now - q[0]
		if age < 0.0 or age > q[3]: continue
		var u: float = age / q[3]; var r: float = q[4] * (0.3 + 0.9 * sqrt(u)); var p: Vector3 = q[1] + q[2] * (1.0 - exp(-3.0 * age)) / 3.0
		puff_mm.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3(r, r * 0.6, r)), p)); puff_mm.set_instance_color(n, Color(0.55, 0.12, 0.05, 0.5 * (1.0 - u) * (1.0 - u))); n += 1
	puff_mm.visible_instance_count = n

# ---- the pack FUSE leaves on a door: one of the packs off his satchel, drawn like the rest of his kit, with a light on it that quickens
var packs := []
func _build_packs() -> void:
	var k: float = T.pxPerM; var sh := preload("res://thermal.gdshader")
	for q in T.get("packs", []):
		var n := Node3D.new(); n.position = Vector3((q.x - T.origin[0]) / k, 1.0, (q.y - T.origin[1]) / k); n.visible = false; add_child(n)
		for part in [[Vector3(0.40, 0.20, 0.24), Vector3.ZERO, 2], [Vector3(0.30, 0.03, 0.05), Vector3(0, 0.115, 0), 3], [Vector3(0.05, 0.22, 0.26), Vector3(-0.12, 0, 0), 1], [Vector3(0.05, 0.22, 0.26), Vector3(0.12, 0, 0), 1]]:
			var mi := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = part[0]; mi.mesh = bm; mi.position = part[1]; mi.layers = 1
			var m := ShaderMaterial.new(); m.shader = sh; m.set_shader_parameter("kind", part[2]); m.set_shader_parameter("idc", Vector3(1.0, 0.82, 0.25)); m.set_shader_parameter("rim_k", 0.0); m.set_shader_parameter("gain", 1.1)
			mi.material_override = m; n.add_child(mi)
		var lamp := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.035; sm.height = 0.07; lamp.mesh = sm; lamp.position = Vector3(0, 0.14, 0); lamp.layers = 1
		var lm := StandardMaterial3D.new(); lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; lm.albedo_color = Color(1.0, 0.12, 0.06); lamp.material_override = lm; n.add_child(lamp)
		packs.append([q, n, lamp])
func _packs_at(now: float) -> void:
	for p in packs:
		var on: bool = now >= p[0].from and now < p[0].to; p[1].visible = on
		if on: p[2].visible = int((now - p[0].from) * (10.0 if p[0].to - now < 1.0 else 3.0)) % 2 == 0

func _ready() -> void:
	var args := {}
	for a in OS.get_cmdline_user_args():
		var kv := a.split("=", true, 1)
		if kv.size() == 2: args[kv[0]] = kv[1]
	T = JSON.parse_string(FileAccess.get_file_as_string(args.timeline)); var out_dir: String = args.out; DirAccess.make_dir_recursive_absolute(out_dir)
	var only := {}
	for f in args.get("only", "").split(",", false): only[int(f)] = true
	vp = SubViewport.new(); vp.size = Vector2i(W, H); vp.transparent_bg = true; vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS; vp.msaa_3d = Viewport.MSAA_4X; add_child(vp)
	cam = Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; cam.cull_mask = 1; cam.far = 60; cam.rotation_degrees = Vector3(-90, 0, 0)
	var env := Environment.new(); env.background_mode = Environment.BG_CLEAR_COLOR; cam.environment = env; vp.add_child(cam); cam.current = true
	post = SubViewport.new(); post.size = Vector2i(W, H); post.transparent_bg = true; post.disable_3d = true; post.render_target_update_mode = SubViewport.UPDATE_ALWAYS; add_child(post)
	var rect := ColorRect.new(); rect.size = Vector2(W, H); post_mat = ShaderMaterial.new(); post_mat.shader = preload("res://figure_post.gdshader")
	var REAL: bool = args.get("real", "") == "1"         # real=1: the figures in their own colours under a low sun, for the colour feed
	if REAL:
		cam.far = 25.02                                  # the ground is at height 0 and the camera at 25: whatever is below the mud surface is not drawn
		post_mat.shader = preload("res://real_post.gdshader"); cam.cull_mask = 2
		env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = Color(0.62, 0.66, 0.74); env.tonemap_mode = Environment.TONE_MAPPER_FILMIC; env.ssao_enabled = true; env.ssao_radius = 0.6; env.ssao_intensity = 2.5
		var sun := DirectionalLight3D.new(); sun.light_color = Color(1.0, 0.86, 0.68); sun.light_energy = 2.7; sun.layers = 2; add_child(sun); sun.rotation = Basis.looking_at(Vector3(1.0, -0.75, 0.28).normalized(), Vector3.UP).get_euler(); env.ambient_light_energy = 0.45
	post_mat.set_shader_parameter("src", vp.get_texture()); rect.material = post_mat; post.add_child(rect)
	var wearer: String = args.get("blockout", ""); var eye: Camera3D = null; var bvp: SubViewport = null
	if wearer != "":
		StageSet.build(self, JSON.parse_string(FileAccess.get_file_as_string(args.map)))
		bvp = SubViewport.new(); bvp.size = Vector2i(2048, 1152); bvp.render_target_update_mode = SubViewport.UPDATE_ALWAYS; bvp.msaa_3d = Viewport.MSAA_4X; add_child(bvp)
		eye = Camera3D.new(); eye.fov = float(args.get("fov", 80)); eye.near = 0.08; eye.far = 80; eye.cull_mask = 2
		var e2 := Environment.new(); e2.background_mode = Environment.BG_COLOR; e2.background_color = Color(0.02, 0.02, 0.025)
		e2.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e2.ambient_light_color = Color(0.8, 0.85, 0.9); e2.ambient_light_energy = 0.45; e2.tonemap_mode = Environment.TONE_MAPPER_FILMIC
		eye.environment = e2; bvp.add_child(eye); eye.current = true
		var lamp := SpotLight3D.new(); lamp.spot_range = 30; lamp.spot_angle = 42; lamp.light_energy = 6.0; lamp.shadow_enabled = true; lamp.light_cull_mask = 2; lamp.layers = 2; lamp.position = Vector3(0.15, 0.1, 0); eye.add_child(lamp)
	for id in T.actors:                                             # a figure may be drawn from more than one character (the same man cold and roused): one Actor each, one shown
		var d: Dictionary = T.actors[id]; actors[id] = {}; state[id] = -2
		for ch in d.chars:
			var a := Actor.new(); add_child(a); a.name = "%s_%s" % [id, ch]
			a.setup(ch, Color(d.chars[ch].tint), d.chars[ch].mode, wearer != "" or args.get("real", "") == "1", false)
			if wearer == "": a.set_size(d.scale)                   # larger than life is for the overhead feed only
			a.visible = false; actors[id][ch] = a
		for c in d.clips:
			if not actors[id][c.char].has_action(c.action): print("TIMELINE ERROR ", id, " has no action '", c.action, "'"); get_tree().quit(1); return
	FX = args.get("fx", "dots"); _build_fragments()
	_build_packs()
	var fps: float = T.fps; var dt := 1.0 / fps; var n := int(round(T.duration * fps)); var t0 := Time.get_ticks_msec(); var k: float = T.pxPerM
	await get_tree().process_frame
	for i in n:
		var now := i * dt
		for id in actors:
			var d: Dictionary = T.actors[id]; var ci := 0
			for j in d.clips.size():
				if d.clips[j].from <= now: ci = j
			var c: Dictionary = d.clips[ci]; var a: Actor = actors[id][c.char]
			var p := _sample(d.keys, now, d.smooth, 2); var h := deg_to_rad(p[2])
			for ch in actors[id]: actors[id][ch].visible = false
			a.position = Vector3((p[0] - T.origin[0]) / k, 0, (p[1] - T.origin[1]) / k); a.rotation.y = atan2(cos(h), sin(h))
			a.visible = p.size() < 4 or p[3] > 0.05
			if p.size() >= 4: a.set_cool(clamp(p[3], 0.0, 1.0))
			if p.size() >= 4 and args.get("real", "") == "1": a.position.y = -1.15 * (1.0 - clamp(p[3], 0.0, 1.0))     # the colour feed: no heat to lose, so it is really under the mud (the camera sees nothing below the ground)
			if ci != state[id]:
				a.clip = "" if state[id] >= 0 and d.clips[state[id]].char != c.char else a.clip      # coming back to a character: its action starts again
				a.play(c.action, 0.0 if state[id] == -2 or a.clip == "" else 0.12, 1 if c.get("loop", false) else 0); state[id] = ci
				a.player.speed_scale = c.get("rate", 1.0) if c.from <= now else 0.0
				if c.get("loop", false) and d.get("phase", 0.0) > 0: a.player.seek(d.phase * a.player.get_animation(c.action).length, true)
			a.player.advance(dt if i > 0 else 0.0); a.settle()
		_fragments_at(now)
		_packs_at(now)
		var cs := _sample(T.camera, now, true)
		cam.size = T.canvas[1] / cs[2] / k; cam.position = Vector3((cs[0] - T.origin[0]) / k, 25, (cs[1] - T.origin[1]) / k); post_mat.set_shader_parameter("ppm", cs[2] * k * H / T.canvas[1])
		if only.size() > 0 and not only.has(i): continue
		if eye != null:
			var me: Actor = actors[wearer].values()[0]; var f := me.forward()
			if args.has("look"): var la := deg_to_rad(float(args.look)); f = Vector3(cos(la), 0, sin(la))      # look=<map heading>: the way the camera faces, when it is not the way the body does
			for r in me.reals: r.visible = false                     # the wearer does not see their own body
			eye.global_transform = Transform3D(Basis.looking_at(f + Vector3(0, float(args.get("tilt", -0.12)), 0), Vector3.UP), me.head_point() + f * 0.12 + Vector3(0, 0.05, 0))
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			bvp.get_texture().get_image().save_png("%s/body_%04d.png" % [out_dir, i]); continue
		await RenderingServer.frame_post_draw
		await RenderingServer.frame_post_draw
		post.get_texture().get_image().save_png("%s/top_%04d.png" % [out_dir, i])
	print("SHOT %d frames in %.1f s" % [n, (Time.get_ticks_msec() - t0) / 1000.0])
	get_tree().quit()
