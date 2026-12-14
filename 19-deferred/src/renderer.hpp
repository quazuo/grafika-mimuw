#ifndef RENDERER_H
#define RENDERER_H

#include <array>
#include <memory>

#include "GL/glew.h"
#include "GLFW/glfw3.h"

#include "imgui.h"
#include "imgui_impl_glfw.h"
#include "imgui_impl_opengl3.h"

#include "utilities/gl-shader.hpp"
#include "utilities/camera.hpp"
#include "vertex.hpp"

struct Mesh {
    GLuint vbo = 0;
    GLuint vao = 0;
    GLuint ebo = 0;
};

class OpenGLRenderer {
    glm::ivec2 windowSize;
    GLFWwindow *window;

    std::unique_ptr<GLGraphicsShaders> mainShaders;
    std::unique_ptr<GLGraphicsShaders> basicColorShaders;
    std::unique_ptr<GLGraphicsShaders> hdrQuadShaders;
    std::unique_ptr<GLGraphicsShaders> skyboxShaders;
    std::unique_ptr<GLGraphicsShaders> prepassShaders;
    std::unique_ptr<GLGraphicsShaders> ssaoShaders;
    std::unique_ptr<GLComputeShader> oneDimBlurShader;

    std::vector<MeshVertex> loadedMeshVertices;
    std::vector<GLuint> loadedMeshIndices;

    Mesh loadedMesh;
    Mesh cubeMesh;
    Mesh texturedQuadMesh;

    enum TexSlots {
        BASE_COLOR          = 0,
        NORMAL              = 1,
        REFLECTIVITY        = 2,
        CUBEMAP             = 3,
        BLUR_TEMP           = 4,
        HDR_COLOR           = 5,
        HDR_DEPTH           = 6,
        PREPASS_POS         = 7,
        PREPASS_NORMAL        = 8,
        PREPASS_ALBEDO_REFL = 9,
        PREPASS_DEPTH       = 10,
        SSAO                = 11,
        SSAO_NOISE          = 12,
        NONE                = 13,
    };

    GLuint colorTextureID;
    GLuint normalTextureID;
    GLuint reflectivityTextureID;
    GLuint cubemapTextureID;

    GLuint prepassPositionTextureID;
    GLuint prepassNormalTextureID;
    GLuint prepassAlbedoReflTextureID;
    GLuint prepassDepthTextureID;

    GLuint blurTemporaryTextureID;

    GLuint ssaoTextureID;
    GLuint ssaoSampleNoiseTextureID;

    GLuint hdrColorTextureID;
    GLuint hdrDepthTextureID;

    GLuint prepassFramebuffer;
    GLuint hdrFramebuffer;
    GLuint ssaoFramebuffer;

    static constexpr size_t SSAO_SAMPLE_COUNT = 64;
    std::array<glm::vec3, SSAO_SAMPLE_COUNT> ssaoSamples;

    // camera stuff won't change too much; we're moving it to a separate class to avoid clutter
    std::unique_ptr<Camera> camera;

    bool needRecreateShaders = false;

public:
    OpenGLRenderer(int windowWidth, int windowHeight);

    ~OpenGLRenderer();

    GLFWwindow *getWindow() const { return window; }

    /**
     * Processes all pending input events, e.g. to move and rotate the camera.
     */
    void tickInputEvents();

    /**
     * Starts the rendering process.
     * Should be called at the start of every frame, before any rendering is done.
     */
    void startRendering();

    /**
     * * Renders the current frame.
     */
    void render();

    /**
     * Wraps up the rendering process.
     * Should be called at the end of every frame, after all rendering functions have been called.
     */
    void finishRendering() const;

private:
    void prepareBuffers();

    void loadTextures();

    void createTempBlurTexture();

    void createSsaoResources();

    void loadMesh();

    void calculateTbnVectors();

    void initPrepassFramebuffer();

    void initSsaoFramebuffer();

    void initHdrFramebuffer();

    static void windowRefreshCallback(GLFWwindow *window);

    static void framebufferSizeCallback(GLFWwindow *window, int width, int height);
};

#endif //RENDERER_H
