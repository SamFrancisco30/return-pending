// Real-colour overhead mode (real=1): the figures as lit, in their own clothes, with the shadow each throws on the ground.
// There is no ground in this layer, so the shadow is the figure's own outline, softened and pushed away from the sun (low, from the west).
// Input: figures on nothing (premultiplied). Output: figures plus shadow on nothing (straight alpha), like figure_post.gdshader.
shader_type canvas_item;
render_mode blend_disabled;
uniform sampler2D src : filter_linear, repeat_disable;
uniform float ppm = 110.0;              // screen pixels per metre at this moment
uniform vec2 sun_dir = vec2(0.96, 0.27);  // which way shadows fall on the map (east and a little south: the sun is low in the west)
uniform float shadow_len = 1.9;          // metres: a person's height under a sun about 38 degrees up
void fragment() {
	vec2 px = 1.0 / vec2(textureSize(src, 0));
	vec4 s = texture(src, UV);
	// a standing figure's shadow under a low sun is its outline swept away from the sun: sample back along that line and keep the strongest
	vec2 dir = normalize(sun_dir) * ppm * px; float sh = 0.0;
	for (int i = 1; i <= 64; i++) {
		float u = float(i) / 64.0; vec2 q = UV - dir * shadow_len * u; vec2 w = vec2(-dir.y, dir.x) * (0.02 + 0.07 * u);      // a little softer toward the tip
		float v = (texture(src, q).a + texture(src, q + w).a + texture(src, q - w).a) / 3.0;
		sh = max(sh, v * (1.0 - 0.45 * u));
	}
	sh *= 0.78;
	float a = s.a + sh * (1.0 - s.a);
	vec3 c = s.rgb / max(a, 0.001);          // premultiplied figure over a black shadow, made straight
	COLOR = vec4(clamp(c, 0.0, 1.0), a);
}
