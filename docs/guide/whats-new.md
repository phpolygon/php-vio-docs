# What's New

This documentation describes **php-vio v2.53.0** (2026-12-22). The full commit-level history is in
[`CHANGELOG.md`](https://github.com/phpolygon/php-vio/blob/main/CHANGELOG.md). Releases ship binaries for
Linux x86_64/arm64, macOS arm64 and Windows x64 (ts + nts) on the
[Releases](https://github.com/phpolygon/php-vio/releases) page.

## Intel Macs: deprecated, binaries removed

Intel Macs (macOS x86_64) are deprecated. v2.50.4 is the last release with a binary for them; later
releases have none, and CI no longer builds or tests them. Building from source is untested and unsupported.

## 2.53.0

**A warm shader cache now skips the shader translation too.** With `vio_create(['shader_cache' => $dir])`,
vio already reused the compiled shaders, but every start still translated the GLSL again. The results of
GLSL → SPIR-V, SPIR-V → HLSL and the shader reflection are now stored in the cache directory as well. In a
game on D3D12, 65 `vio_shader()` calls on a warm start went from about 7 s to about 0.2 s. The first,
cold start takes as long as before. SPIR-V → GLSL (OpenGL), SPIR-V → MSL (Metal) and tessellation HLSL
are still translated on every start. [`vio_shader_cache_stats()`](/api/backend#vio-shader-cache-stats)
has a new `translations` counter.

## 2.52.3

**Rounded-rect outlines with a small radius are closed.** With a radius below half the line width (radius `0`
included), [`vio_rounded_rect()`](/api/2d#vio-rounded-rect) with `'outline' => true` drew only parts of the
frame: two edges at radius `0`. All four edges now have the full line width on every backend, and radius `0`
gives a rectangle with square corners. Outlines with a larger radius are unchanged.

## 2.52.2

- **win32:** ignore vio windows of other processes in the message pump lookup

## 2.52.1

**Stuck keys are fixed.** A held Ctrl or Cmd makes many apps treat every typed character as a shortcut, so
typing seemed to stop.

- Windows: after characters typed with AltGr (`[ ] { }` on many layouts), left Control no longer stays
  pressed.
- Win32, Cocoa, X11 and Wayland: when a window loses keyboard focus, every held key and mouse button is now
  released (the key and mouse callbacks fire), as GLFW already did. Cocoa, X11 and Wayland have no behaviour
  test for this yet.

## 2.52.0

**Behaviour change**

- Windows: [`vio_message_box()`](/api/desktop#vio-message-box) now shows the current, themed controls,
  also when the PHP executable does not ask for them (`php.exe` does not). A static build keeps what its
  executable asks for.

**File dialogs**

- [`vio_file_dialog()`](/api/desktop#vio-file-dialog) takes `'button_label'` for the text of the accept
  button (Windows, macOS, Linux FileChooser portal). Without it the system's own, localized text stays.
  The macOS and Linux paths are built but not confirmed by a test run.
- [`vio_platform_info()`](/api/desktop#vio-platform-info) reports it as `file_dialog_button_label`, so code
  that also runs on an older php-vio can ask first.

## 2.51.1

- Static runtimes (vio linked into one binary with other extensions): `vio_texture_load_async()` no longer
  crashes when another extension brings its own `stb_image`, as php-glfw does.
- Windows: the DLL is built with whole-program optimisation (`/GL`, `/LTCG`). Draws that change uniforms
  take 3-8 % less CPU on D3D11 and 2-5 % less on Vulkan (RTX 2080).

## 2.51.0

**Behaviour change**

- **One context per GPU backend** – while a D3D11, D3D12, Vulkan, Metal or OpenGL context is alive,
  another `vio_create()` for that backend returns `false` with a warning (before, it hung, crashed or drew
  into the other context). Call `vio_destroy()` first, or use `vio_window()` for a further window.

**Faster draw submission**

- **Packed draw lists** – [`vio_submit_packed()`](/api/draw-submission#vio-submit-packed) draws a whole
  list built with `pack()` in one call, with uniform values prepared once by
  [`vio_uniform_set()`](/api/draw-submission#vio-uniform-set). Flag: `VIO_FEATURE_PACKED_SUBMIT`.
- **Persistent instance buffers** – [`vio_instance_buffer()`](/api/draw-submission#instance-buffers) keeps
  instance matrices on the GPU, so they are not sent again every frame (native on D3D11 and D3D12, a CPU
  copy elsewhere).
- `vio_submit_batch()` records honour `instance_count`, `instances` and `first_instance`; before, such a
  record drew one instance.
- D3D12 spends less CPU per draw: an unchanged constant block is reused, and a pipeline state that is
  already set is not set again.

**Fixes**

- OpenGL: a draw after `vio_compute_dispatch()` uses the bound shader again instead of the built-in one, and
  a vertex storage buffer stays bound.
- D3D11: a storage buffer bound for the vertex stage reaches every following draw, not only the first.

## 2.50.4

- `vio_audio_play()` accepts `null` for its options.
- Vulkan: `vio_adapters()` lists MoltenVK devices on macOS.

## 2.50.3

- **Stub documentation** – every public function has a complete docblock (parameters, option keys with
  types and defaults, return values, failures), checked against the implementation.

## 2.50.2

- D3D12: a frame with very many draws no longer overwrites the constants of the frame still in flight.

## 2.50.1

- Win32 webview: an answer that changes the cookies no longer stalls for ten seconds.

## 2.50.0

- **Answer webview requests later** – a scheme callback may return `null` and finish the request with
  `vio_webview_respond()`, for example from a worker thread that wakes the event loop with `vio_wake()`.

## 2.49.0

- **System webview on Windows** (WebView2), so the webview now exists on Windows, macOS and Linux. On
  Windows an answer reaches the page only when PHP has finished it, so endless streams are not possible there.

## 2.48.2

- D3D11 / D3D12: freed textures, buffers and shaders release their GPU objects.

## 2.48.1

- Vulkan: a freed `VioMesh` releases its buffers.

## 2.48.0

- **Raw mesh data** – [`vio_mesh()`](/api/meshes) takes packed strings for `vertices` and `indices`.
- **sRGB textures** – `'srgb' => true` creates a native sRGB texture that samples linear values
  (`VIO_FEATURE_TEXTURE_SRGB`), see [Textures](/api/textures). Untested on Metal.

## 2.47.1

- D3D11 / D3D12: a freed `VioMesh` releases its GPU buffers (streamed worlds no longer grow VRAM).

## 2.47.0

- **Depth storage targets** (`VIO_FEATURE_DEPTH_STORAGE`, D3D12) – `'depth_only' => true, 'storage' => true`
  lets a compute kernel read and write the depth buffer.
- **Agility SDK 1.621 and Shader Model 6.10** on D3D12; Shader Model 6.10 is reported as `610`.

## 2.46.0

- **Per-em glyph raster** – [`vio_font(…, ['em_size' => true])`](/api/fonts) draws shaped text at the size
  HarfBuzz lays it out with, so letters are no longer spaced apart and Arabic joins. The default is unchanged.

## 2.45.1 – 2.45.4

- Builds against PHP 8.6.
- D3D12: shaders reading more than 16 texture registers no longer exhaust the sampler heap.
- `vio_font()` refuses files that are not TrueType or OpenType fonts instead of crashing.
- Metal: render target views no longer use up the texture slots.

## 2.45.0

- **System webview** on macOS and Linux (WPE WebKit or WebKitGTK) – `vio_webview()` shows a web view inside a
  vio window; custom URL schemes are answered by a PHP callback in the same process, with a JavaScript bridge,
  streamed answers, cookies and redirects.

## 2.44.2

- OpenGL: shaders whose stages happen to share an internal id link again.
- macOS: holding a key repeats it again instead of opening the accent picker.

## 2.44.1

- **Tessellation fixes** – on D3D12 with Shader Model 6, hull shaders generated from GLSL keep their
  state local (a driver for Intel UHD 630 aborted on tessellation levels computed from control-point
  data); on Metal, an evaluation stage that does not read `gl_in[].gl_Position` draws again.

## 2.44.0

- **Adapter choice on Metal** – [`vio_create(['adapter' => 'AMD'])`](/api/context) or the environment
  variable `VIO_METAL_ADAPTER` picks the device on Macs with two GPUs.
- **Intel Macs and virtual machines** – Metal runs on GPUs of the Mac1 family only (the paravirtual
  device of macOS VMs) and works around driver faults on Intel Mac hardware.
- OpenGL: per-program caches no longer outlive their context.

## 2.43.1

- Shader cache keys include the php-vio version, so a cache written by another version is not reused.
- D3D12: a freed SRV slot returns to the heap it came from.

## 2.43.0

- **Adapter choice** – [`vio_create(['adapter' => …])`](/api/context) opens the adapter at a position
  in [`vio_adapters()`](/api/backend#vio-adapters) or with a name part, on D3D11, D3D12 and Vulkan.
- **SDF fonts** – [`vio_font(…, ['sdf' => true])`](/api/fonts#vio-font) builds a signed-distance-field
  atlas: glyph edges stay sharp at any magnification.
- **Anisotropic bindless samplers** – `vio_sampler_aniso` and `vio_sampler_aniso_clamp` at set 1,
  bindings 7 and 8 ([Bindless](/api/bindless)).
- D3D12 and Metal: the bindless table and storage buffers work in mesh-shader pipelines; D3D12 has
  four storage buffers for vertex, mesh and task stages; indirect and storage-instanced draws bind
  their texture table.

## 2.42.1

- Uniform tables and constant buffers are sized by the shader's reflection – blocks with more than
  256 entries or 4096 bytes keep their last uniforms. OpenGL finds any element of a uniform struct array.

## 2.42.0

- **Texture units from the backend** – sampler tables are sized by what the backend offers and any
  unit may be a comparison sampler; [`vio_texture_units()`](/api/backend#vio-texture-units) reports
  the units without the cost of `vio_backend_info()`.

## 2.41.1

- OpenGL: creating a render target keeps the bound target bound. D3D11: instanced draws keep their
  instance buffer per device, so a second context draws.

## 2.41.0

Desktop applications ([guide](/guide/desktop-apps)):

- **Event loop** – [`vio_wait_events()`](/api/context#vio-wait-events) blocks until something
  happens, [`vio_wake()`](/api/context#vio-wake) ends the wait; window events
  [`vio_on_close()`](/api/window#vio-on-close) (with veto), `vio_on_focus()`, `vio_on_minimize()`,
  `vio_on_scale()`, `vio_on_refresh()`.
- **Several windows** – [`vio_window()`](/api/window#vio-window) opens further windows on the
  context's device on every backend, also as child and modal windows.
- **Window details** – cursor shapes and images, window icon, size limits, aspect ratio,
  always-on-top, opacity ([Window](/api/window#vio-set-cursor)).
- **Dialogs and menus** – [`vio_file_dialog()`](/api/desktop#vio-file-dialog),
  [`vio_message_box()`](/api/desktop#vio-message-box), [`vio_menu_bar()`](/api/desktop#vio-menu-bar),
  [`vio_popup_menu()`](/api/desktop#vio-popup-menu).
- **Shell** – [`vio_notify()`](/api/desktop#vio-notify), [`vio_set_progress()`](/api/desktop#vio-set-progress),
  [`vio_tray()`](/api/desktop#vio-tray), [`vio_on_drop()`](/api/desktop#vio-on-drop),
  [`vio_open_url()`](/api/desktop#vio-open-url), [`vio_reveal_file()`](/api/desktop#vio-reveal-file).
- **IME composition** – [`vio_on_preedit()`](/api/keyboard#vio-on-preedit), `vio_ime_rect()`,
  `vio_ime_enable()` on Windows, macOS, X11 and Wayland.
- **Accessibility** – [`vio_a11y_update()`](/api/desktop#vio-a11y-update) describes the window to
  screen readers through AccessKit (UI Automation, NSAccessibility, AT-SPI).
- [`vio_platform_info()`](/api/desktop#vio-platform-info) reports what the window system offers.

## 2.40.x

- **Explicit present** – [`vio_begin($ctx, ['present' => bool])`](/api/context#vio-begin) decides
  whether a frame reaches the screen, on every backend.
- **Clip z on Metal** as on D3D and Vulkan: the depth buffer holds `(ndc_z + 1) / 2` on every
  backend; `vio_backend_info()['conventions']` reports the conventions.
- Every sampler reads the texture on its own unit, as on OpenGL (2.40.3); `vio_bind_cubemap()` on
  Vulkan resolves the unit to the shader's sampler (2.40.2); a `vio_clear()` inside a frame no longer
  becomes the next frame's screen clear (2.40.1).

## 2.39.0

- **Upscaler preparation** – [`vio_upscaler_prepare()`](/api/upscaling#vio-upscaler-prepare) runs a
  provider's first-use work (DLSS: seconds of NGX initialisation) on a worker thread;
  `vio_upscaler_info()['state']` and `['timings']` report it. Library paths are UTF-8.
## 2.38.1

- **Objects released inside a frame** – a render target, texture, cubemap, buffer or compute pipeline that
  loses its last PHP reference while the frame still uses it no longer takes the device down on D3D12. A
  texture or cubemap from [`vio_render_target_texture()`](/api/render-targets#vio-render-target-texture)
  now keeps its target alive, on every backend. Vulkan returns to the swapchain when the bound target
  is destroyed.

## 2.38.0

- **Opacity micromap baker** – [`vio_opacity_micromap_bake()`](/api/ray-tracing#vio-opacity-micromap-bake)
  turns an alpha texture and uvs into a map for `'opacity_micromap'`, without a GPU. At subdivision 6
  rays through 40 stacked leaf cards skip 90 % of the any-hit calls on an RTX 2080.
- **Agility SDK 1.620** – php-vio builds against its headers and uses them only where the runtime has
  them. [`vio_backend_info()`](/api/backend#vio-backend-info) reports the caps `async_commands`,
  `fence_barriers` and `dump_file`; the device-removed report names the driver's error code; feature
  queries go through `CheckFeatureSupport1`. Ray queries below Shader Model 6.9 opt into micromaps.

## 2.37.0

- **HDR composite** – [`vio_create(['hdr_composite' => true])`](/api/context) on D3D12: with an active
  HDR10 swapchain, draws to the screen blend in an SDR layer and `vio_end()` PQ-encodes once, so 50 %
  white over black no longer blends on PQ values.

## 2.36.1

- **Faster `vio_update_buffer()` on D3D12** – buffer updates go through an upload ring and one batch per
  frame instead of a committed buffer and a command list per call: 8 × 4 KiB per frame fell from
  2.9–3.9 ms to 0.02 ms on an RTX 2080.

## 2.36.0

- **Live spatial audio** – pitch and pan while a sound plays, 2D/3D switch, attenuation models, Doppler,
  cones, a listener up vector and an offline render ([Audio](/api/audio)).

## 2.35.0

- **Keypad constants** – `VIO_KEY_KP_0` – `VIO_KEY_KP_9` and `VIO_KEY_KP_DECIMAL` –
  `VIO_KEY_KP_EQUAL` (320–336) are registered as PHP constants ([Numpad Keys](/api/constants#numpad-keys));
  the codes themselves were already reported on every platform.
- **Stub** – `vio.stub.php` now declares [`vio_gpu_flush()`](/api/context#vio-gpu-flush), so IDEs and
  static analysers see it; stub and registered functions match one to one (test 247).
- `VIO_UINT1` – `VIO_UINT4` and `VIO_SHADER_HLSL` stay internal on purpose – the reasons are under
  [Vertex Formats](/api/constants#vertex-formats) and [Shader Formats](/api/constants#shader-formats).

## 2.34.1

- **Audio symbols** – php-vio's bundled miniaudio now uses its own symbol names (`vio_ma_*`). Static
  builds that link another extension's miniaudio into the same binary used to bind php-vio's calls to
  that other (older) implementation; both now stay apart.

## 2.34.0

- **Ogg Opus and Ogg Vorbis** – playback ([`vio_audio_load()`](/api/audio#vio-audio-load),
  [`vio_audio_load_data()`](/api/audio#vio-audio-load-data)), decoding and encoding without an audio
  device ([`vio_audio_info()`](/api/audio#vio-audio-info), [`vio_audio_decode()`](/api/audio#vio-audio-decode),
  [`vio_audio_encode()`](/api/audio#vio-audio-encode)), explicit engine start with a backend list
  ([`vio_audio_init()`](/api/audio#vio-audio-init), `VIO_AUDIO_BACKEND`, the `null` device for
  headless servers and CI) and [`vio_audio_formats()`](/api/audio#vio-audio-formats). See the
  [Audio guide](/guide/audio).

## 2.33.0

- **System clipboard** – [`vio_clipboard_get()` / `vio_clipboard_set()`](/api/platform#vio-clipboard-get)
  on Win32, Cocoa, X11 and GLFW, process-local where the platform has none.
- **Layout key names** – [`vio_key_name()`](/api/keyboard#vio-key-name) maps a physical
  `VIO_KEY_*` position to the character it types in the current keyboard layout.

## 2.32.1 / 2.32.2

- **D3D12** – compute and mip-generation descriptor blocks are no longer reused while the GPU
  still needs them (many dispatches or `vio_generate_mipmaps()` calls per frame).

## API reference catch-up

The API reference now covers every function of the extension. Pages added for functions that
shipped in earlier releases: [Touch](/api/touch), [Input Recording & Replay](/api/input-recording),
[Platform & Clipboard](/api/platform), [GPU Profiling](/api/profiling),
[Batches, Bundles & Indirect Draws](/api/draw-submission), [Portable Upscaling](/api/upscale),
[Ray Tracing](/api/ray-tracing), [Mesh Shaders & Work Graphs](/api/mesh-shaders),
[Variable Rate Shading](/api/shading-rate) and [Bindless & Sampler Feedback](/api/bindless); backend
selection and adapters ([`vio_rank_backends()`](/api/backend#vio-rank-backends),
[`vio_adapters()`](/api/backend#vio-adapters), [`vio_feature_info()`](/api/backend#vio-feature-info)),
monitors and video modes ([`vio_monitors()`](/api/window#vio-monitors)), virtual gamepads, KTX2
textures, font faces and CPU text bitmaps, and the [constants](/api/constants) were completed.
Later corrections: [`vio_gpu_flush()`](/api/context#vio-gpu-flush) (registered by the extension;
in `vio.stub.php` since 2.35.0) is documented, the keypad keys `VIO_KEY_KP_*` (PHP constants since
2.35.0) are listed, and the [start-up warnings without a
display](/api/platform#start-up-without-a-display) are explained.
## 2.32.0

- **8 colour attachments** – `VIO_MAX_COLOR_ATTACHMENTS` = 8 (was 4) on every backend, enough for a
  temporal G-buffer (colour planes, motion vectors, reactive mask).
- **Depth of a colour target** – [`vio_render_target_texture($rt, VIO_RT_DEPTH)`](/api/render-targets#vio-render-target-texture)
  samples the depth of plain and MRT targets (`VIO_FEATURE_RENDER_TARGET_DEPTH_SAMPLE`).
- **Raw readback** – [`vio_read_render_target(…, ['raw' => true])`](/api/render-targets#vio-read-render-target)
  returns float / half / packed texels bit-exact instead of clamped RGBA8.
- **Render targets as storage images** – `'storage' => true` lets a compute kernel read and write
  the attachments ([details](/api/render-targets#render-targets-as-storage-images);
  `VIO_FEATURE_RENDER_TARGET_STORAGE`, D3D12 and Vulkan).
- **FSR 3.1** – [`vio_upscaler_create()` / `vio_upscaler_dispatch()`](/api/upscaling) run AMD FidelityFX FSR 3.1 on
  D3D12 and Vulkan through the FidelityFX runtime, loaded at run time (`vio.ffx_path`, next to the PHP
  executable or php_vio); without it `vio_upscaler_supported()` is `false` with a reason and no warning.
  One provider interface for FSR, DLSS and XeSS: jitter and motion vectors in render pixels.
  `--with-ffx` (on by default on Windows), `VIO_FEATURE_UPSCALER_NATIVE`, `VIO_UPSCALER_*`, `VIO_UPSCALE_*`.
- **DLSS Super Resolution / DLAA** – `VIO_UPSCALER_DLSS` through NVIDIA NGX on D3D12 and Vulkan, served by a
  plugin (`vio_dlss.dll`) behind the new versioned [upscaler plugin ABI](/api/upscaling#upscaler-plugins) –
  php-vio itself contains no NVIDIA code (the SDK is NVIDIA-licensed). Same
  inputs and conventions as FSR; quality modes use NGX's optimal render size, `VIO_UPSCALE_NATIVE_AA` is DLAA.
  Plugin via `vio.dlss_plugin_path`, runtime `nvngx_dlss.dll` via `vio.dlss_path`, NGX project id via
  `vio.dlss_project_id`; `vio_upscaler_info()['plugin']` names the plugin loaded.
- **Provider render sizes** – [`vio_upscaler_render_size()`](/api/upscaling#vio-upscaler-render-size) tells
  the render size of a quality mode before creating an upscaler; `vio_upscaler_info()` gains `driver`.

## 2.10.0

- **Honest capability flags** – `vio_supports_feature()` now reports exactly what a backend can do:
  Vulkan no longer claims a 3D pipeline, instancing, depth bias, tessellation or geometry shaders;
  D3D11/D3D12 drop tessellation/geometry; D3D12 reports no render-target MSAA. `'auto'` skips
  backends without a 3D pipeline when a later candidate has one (Linux: OpenGL before Vulkan).
- **Anisotropic filtering** – `vio_texture()` / `vio_texture_3d()` option `'anisotropy' => 1..16`
  on OpenGL, D3D11, D3D12 and Vulkan.
- **D3D12** – real sampler states (`filter` × `wrap` × `anisotropy`, previously always
  linear/repeat), an asynchronous upload queue, static meshes in GPU-local memory, mip chains for
  `mipmaps => true`, cube render targets + `vio_generate_mipmaps()`, `vio_texture_update()`,
  cube-face readback.
- **D3D11** – cube render targets with per-face mips, `vio_generate_mipmaps()`, cube-face readback,
  **MSAA render targets** (`samples`), mip chains for cubemaps.
- **OpenGL** – MSAA render targets are now implemented (they were advertised but ignored).
- **Vulkan** – `vsync => false` selects IMMEDIATE (fallback MAILBOX → FIFO), `samplerAnisotropy`,
  persistent upload command pool.
- **Headless** – every backend renders exactly `width × height` (a Win32 minimum-width quirk made
  small headless D3D surfaces 348 px wide); headless mouse injection ignores display scaling.
- **Fixes** – the 2D batch keeps its textures/fonts alive until flushed; `mat4` vertex inputs work
  on D3D; `vio_draw_instanced_from_buffer()` binds uniforms like `vio_draw()`; a second OpenGL
  context in one process no longer renders black when objects of the first are freed late.
- **Feature Gallery** – [`examples/gallery.php`](/guide/gallery) renders every feature path headless.

## 2.9.0

- **Metal 3D pipeline** with D3D11/D3D12 parity (meshes, uniforms, textures, instancing,
  render-target sampling, cubemaps, MSAA, depth-only passes).
- **Multiple render targets** (`attachments`, up to 4 colour attachments, 8 pixel formats) and
  **cube render targets** with per-face binds and `vio_generate_mipmaps()`.
- `vio_read_render_target()`, `vio_texture_update()`, eager `vio_clear()` inside a frame, defined
  initial render-target contents, pipeline destructor, 1:1 headless metrics.
- **Compute:** storage images (`image2D`/`image3D`), dispatch geometry from the shader's
  `local_size`, `['async' => true]` dispatch inside the frame + `vio_compute_wait()`.
- **Pipeline state:** `depth_write`, `color_mask`, blend modes premultiplied / multiply / screen /
  min / max.
- D3D: textures resolved at draw time, D3D12 cubemap upload and render-target readback.

## 2.8.0

- **Vertex-stage storage buffers** – `vio_bind_storage_buffer()` +
  `vio_draw_instanced_from_buffer()`: a compute-written buffer feeds the vertex shader directly
  (`gl_InstanceIndex`), no readback. Gate: `VIO_FEATURE_VERTEX_STORAGE`.

## Earlier

2.7.x: headless 1:1 on Metal, fullscreen windows no longer auto-minimise on focus loss,
`vio_get_auto_iconify()`. See the changelog for the complete list.
