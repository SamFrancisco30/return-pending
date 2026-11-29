class_name StageSet
# The solid set, built from a map JSON, for cameras that stand inside it (layer 2): floor, ceiling, walls with their door
# openings, bars or steel in the openings, pillars and low props. The overhead camera never sees it.
const WALL_H := 3.2

static func _mat(col: Color, rough := 0.9, metal := 0.0) -> StandardMaterial3D:
	var s := StandardMaterial3D.new(); s.albedo_color = col; s.roughness = rough; s.metallic = metal; return s

static func build(parent: Node3D, S: Dictionary) -> void:
	var k: float = 1.0 / S.origin.pxPerM; var ox: float = S.origin.x; var oy: float = S.origin.y
	var w := func(px: float, py: float) -> Vector3: return Vector3((px - ox) * k, 0, (py - oy) * k)
	var box := func(a: Vector3, b: Vector3, y0: float, y1: float, mat: Material) -> void:
		var mi := MeshInstance3D.new(); var bm := BoxMesh.new()
		bm.size = Vector3(max(abs(b.x - a.x), 0.02), y1 - y0, max(abs(b.z - a.z), 0.02)); mi.mesh = bm; mi.material_override = mat
		mi.position = Vector3((a.x + b.x) / 2, (y0 + y1) / 2, (a.z + b.z) / 2); mi.layers = 2; parent.add_child(mi)
	var wall := _mat(Color(0.46, 0.49, 0.47)); var floor_m := _mat(Color(0.30, 0.31, 0.30), 0.7); var steel := _mat(Color(0.22, 0.23, 0.25), 0.45, 0.6)
	var c: Dictionary = S.canvas
	box.call(w.call(0, 0), w.call(c.w, c.h), -0.1, 0.0, floor_m); box.call(w.call(0, 0), w.call(c.w, c.h), WALL_H, WALL_H + 0.1, wall)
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
			if vert: box.call(w.call(seg[0] - hw, a0), w.call(seg[0] + hw, a1), y0, y1, mt)
			else: box.call(w.call(a0, seg[1] - hw), w.call(a1, seg[1] + hw), y0, y1, mt)
		var at := lo
		for cut in cuts:
			var a0: float = max(cut[0], lo); var a1: float = min(cut[1], hi)
			if a1 <= a0: continue
			piece.call(at, a0, 0.0, WALL_H, wall); piece.call(a0, a1, 2.3, WALL_H, wall)
			if cut[2].get("heavy", false): piece.call(a0, a1, 0.0, 2.3, steel)
			else:
				var n: int = max(2, int((a1 - a0) * k / 0.14))
				for i in n + 1:
					var q: float = a0 + (a1 - a0) * i / n; var bar := MeshInstance3D.new(); var cy := CylinderMesh.new()
					cy.top_radius = 0.022; cy.bottom_radius = 0.022; cy.height = 2.3; bar.mesh = cy; bar.material_override = steel; bar.layers = 2
					bar.position = (w.call(seg[0], q) if vert else w.call(q, seg[1])) + Vector3(0, 1.15, 0); parent.add_child(bar)
			at = a1
		piece.call(at, hi, 0.0, WALL_H, wall)
	for pr in S.get("props", []):
		var a: Vector3 = w.call(pr.x - pr.w / 2.0, pr.y - pr.h / 2.0); var b: Vector3 = w.call(pr.x + pr.w / 2.0, pr.y + pr.h / 2.0)
		box.call(a, b, 0.0, WALL_H if pr.type == "pillar" else 0.5, wall if pr.type == "pillar" else steel)
