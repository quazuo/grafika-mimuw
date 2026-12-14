#version 410

in vec2 tex_coords;

out vec4 out_color;

uniform sampler2D g_position_texture;
uniform sampler2D g_albedo_refl_texture;
uniform sampler2D g_normal_texture;
uniform sampler2D g_depth_texture;

uniform sampler2D ssao_texture;
uniform samplerCube skybox_texture;

uniform vec3 camera_position;
uniform ivec2 window_size;
uniform int use_ssao;
uniform mat4 view_to_world;

struct DirectionalLight {
    vec3 direction;
    vec3 color;
};

struct PointLight {
    vec3 position;
    vec3 color;

    // attenuation knobs
    float att_constant;
    float att_linear;
    float att_quadratic;
};

#define POINT_LIGHT_COUNT 50

uniform DirectionalLight directional_light;
uniform PointLight point_lights[POINT_LIGHT_COUNT];

vec2 calc_directional_light() {
    vec3 position = texture(g_position_texture, tex_coords).rgb;
    vec3 normal = texture(g_normal_texture, tex_coords).rgb;

    vec3 light_direction = normalize(-directional_light.direction);
    vec3 view_direction = normalize(-position); // in viewspace, the camera is at the origin
    vec3 halfway_direction = normalize(light_direction + view_direction);

    float diffuse_factor = max(dot(normal, light_direction), 0.0f);
    float specular_factor = pow(max(dot(normal, halfway_direction), 0.0f), 64.0f);

    return vec2(diffuse_factor, specular_factor);
}

vec2 calc_point_light(uint index) {
    vec3 position = texture(g_position_texture, tex_coords).rgb;
    vec3 normal = texture(g_normal_texture, tex_coords).rgb;

    vec3 light_direction = normalize(point_lights[index].position - position);
    vec3 view_direction = normalize(-position); // in viewspace, the camera is at the origin
    vec3 halfway_direction = normalize(light_direction + view_direction);

    float distance = length(point_lights[index].position - position);
    float attenuation = 1.0f / (point_lights[index].att_constant
    + point_lights[index].att_linear * distance
    + point_lights[index].att_quadratic * distance * distance);

    float diffuse_factor = max(dot(normal, light_direction), 0.0f);
    float specular_factor = pow(max(dot(normal, halfway_direction), 0.0f), 64.0f);

    return attenuation * vec2(diffuse_factor, specular_factor);
}

vec3 calc_reflected_color() {
    vec3 position = texture(g_position_texture, tex_coords).rgb;
    vec3 normal = texture(g_normal_texture, tex_coords).rgb;

    vec3 view_direction = normalize(-position); // in viewspace, the camera is at the origin
    vec3 reflected = -reflect(view_direction, normal);

    vec3 reflected_color = texture(skybox_texture, mat3(view_to_world) * reflected).rgb;
    return reflected_color;
}

void main() {
    if (texture(g_normal_texture, tex_coords).a == 0.0) discard;

    vec4 albedo_refl = texture(g_albedo_refl_texture, tex_coords);
    vec3 albedo = albedo_refl.rgb;

    float reflectivity = albedo_refl.a;

    vec2 ao_tex_coords = gl_FragCoord.xy / window_size;
    float ambient_occlusion = (use_ssao == 1) ? texture(ssao_texture, ao_tex_coords).r : 1.0;

    const float ambient_factor = 0.3f;

    vec2 directional_light_factors = calc_directional_light();

    // try raising `ambient_occlusion` to a power (say, 2) to make it stand out more
    vec3 ambient  = ambient_factor * ambient_occlusion * albedo;
    vec3 diffuse  = directional_light_factors.x * directional_light.color;
    vec3 specular = directional_light_factors.y * directional_light.color;

    for (uint point_light_index = 0; point_light_index < POINT_LIGHT_COUNT; point_light_index++) {
        vec2 point_light_factors = calc_point_light(point_light_index);
        diffuse  += point_light_factors.x * point_lights[point_light_index].color;
        specular += point_light_factors.y * point_lights[point_light_index].color;
    }

    diffuse *= albedo;

    vec3 reflected_color = calc_reflected_color();

    vec3 color = ambient + mix(diffuse, reflected_color, reflectivity) + specular;
    out_color = vec4(color, 1.0);

    gl_FragDepth = texture(g_depth_texture, tex_coords).r;
}
