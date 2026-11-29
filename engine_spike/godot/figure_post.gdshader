// What library/blender/colorize.py did to each sprite, done to the whole picture of the figures: a bright rim just inside every
// outline and a soft halo of the figure's own colour around it. The input is figures on nothing; so is the output (straight alpha).
shader_type canvas_item;
render_mode blend_disabled;
uniform sampler2D src : filter_linear, repeat_disable;
uniform float ppm = 110.0;          // screen pixels per metre at this moment
void fragment() {
	vec2 px = 1.0 / vec2(textureSize(src, 0));
	vec4 s = texture(src, UV); float a = s.a; vec3 fig = s.rgb / max(a, 0.001);
	vec4 halo = s * 0.16; float wsum = 0.16; float inner = a; float isum = 1.0;
	for (int i = 0; i < 12; i++) {
		vec2 d = vec2(cos(float(i) * 0.5236), sin(float(i) * 0.5236));
		halo += texture(src, UV + d * px * ppm * 0.022) * 0.11 + texture(src, UV + d.yx * px * ppm * 0.048) * 0.07 + texture(src, UV + d * px * ppm * 0.078) * 0.035; wsum += 0.215;
		inner += texture(src, UV + d * px * ppm * 0.014).a; isum += 1.0;
	}
	halo /= wsum; inner /= isum;
	vec3 hc = halo.rgb / max(halo.a, 0.001); hc = hc / max(max(hc.r, hc.g), max(hc.b, 0.001));
	float rim = clamp((1.0 - inner) * 2.2, 0.0, 1.0) * step(0.5, a);
	fig += (hc * 0.8 + 0.2) * rim * 0.6;
	vec3 glow = hc * 0.9 + 0.05;
	COLOR = vec4(a > 0.02 ? clamp(fig, 0.0, 1.0) * a + glow * (1.0 - a) : glow, clamp(a + halo.a * 0.6 * (1.0 - a), 0.0, 1.0));
}
