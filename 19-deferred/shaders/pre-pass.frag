#version 410

in vec3 position;
in vec3 normal;
in vec3 tangent;
in vec2 tex_coords;

out vec4 out_position;
out vec4 out_normal;
out vec4 out_albedo_refl;

uniform sampler2D albedo_texture;
uniform sampler2D reflectivity_texture;
uniform sampler2D normal_texture;

mat3 TBN() {
    vec3 N = normalize(normal);
    vec3 T = normalize(tangent);
    T = normalize(T - dot(T, N) * N); // use the gram-schmidt process to re-orthogonalize the TBN vectors
    vec3 B = cross(N, T);
    return mat3(T, B, N);
}

void main() {
    out_position = vec4(position, 1.0);

    vec3 normal = texture(normal_texture, tex_coords).rgb;
    normal = normal * 2.0 - 1.0; // [0,1] -> [-1,1]
    normal = TBN() * normal; // tangent space -> view space (TBN is in view space)
    out_normal = vec4(normalize(normal), 1.0); // interpolation can cause `normal` to not be normalized; re-normalize it

    vec3 albedo = texture(albedo_texture, tex_coords).rgb;
    float refl = texture(reflectivity_texture, tex_coords).r;
    out_albedo_refl = vec4(albedo, refl);
}
