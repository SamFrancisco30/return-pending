// Helmet camera: wide-angle barrel distortion, colour fringing at the edges, dark corners, sensor noise.
shader_type canvas_item;
uniform sampler2D src : filter_linear, repeat_disable;
uniform float t = 0.0;
uniform float k = 0.28;
float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 bend(vec2 uv, float kk) { vec2 p = uv * 2.0 - 1.0; p *= (1.0 + kk * dot(p, p)) / (1.0 + kk * 1.0); return p * 0.5 + 0.5; }
void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	vec3 c = vec3(texture(src, bend(UV, k * 1.04)).r, texture(src, bend(UV, k)).g, texture(src, bend(UV, k * 0.96)).b);
	float l = dot(c, vec3(0.299, 0.587, 0.114));
	c = mix(vec3(l), c, 0.72) * vec3(0.95, 1.0, 0.97);
	c *= 1.0 - 0.55 * smoothstep(0.55, 1.45, length(p * vec2(1.0, 0.8)));
	c += (rnd(UV * 613.0 + t) - 0.5) * 0.06;
	COLOR = vec4(c, 1.0);
}
