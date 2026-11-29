// The top-down thermal look, ported from library/blender/render_sprites.py (heat) and colorize.py (palette).
// Heat comes from how high a surface is and how much it faces up; the palette depends on what the surface is.
shader_type spatial;
render_mode unshaded;
uniform int kind = 0;            // 0 body, 1 weapon steel, 2 armour and kit, 3 the part that glows in the wearer's colour
uniform bool hot = false;        // false = squad (cold, tinted per person), true = anomaly (hot)
uniform vec3 idc = vec3(0.44, 0.86, 1.0);
uniform float gain = 1.0;
uniform float hs = 1.0;
uniform float cool = 1.0;        // 1 = alive; lower = a body going cold where it fell
uniform float gam = 0.85;
uniform float rim_k = 0.75;
uniform float size = 1.0;        // how much larger than life the figure is drawn
varying vec3 wpos;
varying vec3 wn;

vec3 r3(float v, float x1, vec3 c0, vec3 c1, vec3 c2) { return v < x1 ? mix(c0, c1, v / x1) : mix(c1, c2, (v - x1) / (1.0 - x1)); }
vec3 r4(float v, float x1, float x2, vec3 c0, vec3 c1, vec3 c2, vec3 c3) {
	if (v < x1) return mix(c0, c1, v / x1);
	if (v < x2) return mix(c1, c2, (v - x1) / (x2 - x1));
	return mix(c2, c3, (v - x2) / (1.0 - x2));
}
void vertex() { wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = mat3(MODEL_MATRIX) * NORMAL; }
void fragment() {
	vec3 n = normalize(wn);
	float h = clamp(mix(0.10, 1.0, clamp(wpos.y / size / 1.75, 0.0, 1.0)) * mix(0.22, 1.0, clamp(n.y, 0.0, 1.0)) * gain, 0.0, 1.0);
	vec3 c;
	if (!hot) {
		h = pow(h, 0.85);
		vec3 base = r4(h, 0.35, 0.7, vec3(0.03, 0.09, 0.12), vec3(0.16, 0.36, 0.42), vec3(0.55, 0.80, 0.86), vec3(0.93, 0.99, 1.0));
		vec3 tint = idc / max(max(idc.r, idc.g), max(idc.b, 0.000001));
		c = (base.r + base.g + base.b) / 3.0 * (0.30 + 0.70 * tint) * 1.12 + 0.10 * base;
		if (kind == 1) c = r4(h, 0.4, 0.8, vec3(0.03, 0.10, 0.13), vec3(0.14, 0.33, 0.40), vec3(0.36, 0.62, 0.70), vec3(0.62, 0.86, 0.92));
		if (kind == 2) c = r3(h, 0.5, vec3(0.02, 0.06, 0.08), vec3(0.10, 0.22, 0.27), vec3(0.30, 0.50, 0.56));
		if (kind == 3) c = (0.25 + 0.75 * h) * idc * 0.9 + 0.1;
		c += (idc * 0.8 + 0.2) * pow(1.0 - clamp(n.y, 0.0, 1.0), 4.0) * rim_k * 0.35;
	} else {
		h = pow(h, gam) * hs * cool;
		c = r4(h, 0.45, 0.8, vec3(0.22, 0.0, 0.01), vec3(0.70, 0.04, 0.02), vec3(1.0, 0.24, 0.05), vec3(1.0, 0.72, 0.36));
		if (kind == 1) c = r4(h, 0.45, 0.8, vec3(0.16, 0.0, 0.01), vec3(0.52, 0.03, 0.02), vec3(0.86, 0.14, 0.04), vec3(1.0, 0.42, 0.16));
		if (kind == 2) c = r3(h, 0.5, vec3(0.10, 0.01, 0.02), vec3(0.28, 0.05, 0.05), vec3(0.50, 0.16, 0.12));
		if (kind == 3) c = idc * 0.85 + 0.15;
		c += vec3(1.0, 0.55, 0.25) * pow(1.0 - clamp(n.y, 0.0, 1.0), 4.0) * rim_k * 0.35;
	}
	ALBEDO = pow(clamp(c * 1.12, 0.0, 1.0), vec3(2.2));
}
