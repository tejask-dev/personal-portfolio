import { ShaderMount, liquidMetalFragmentShader, getShaderColorFromString, ShaderFitOptions } from '@paper-design/shaders';

// Paper Shaders, Apache-2.0; our UV displacement makes the silhouette flow too.
const fragment = liquidMetalFragmentShader.replace('uniform float u_time;', 'uniform float u_time; uniform float u_textDepth;').replace('vec2 uv = v_imageUV;', `
  vec2 uv = gl_FragCoord.xy / u_resolution;
  uv.y = 1. - uv.y;
  uv += vec2(sin(uv.y * 7.0 + t * .73) + .4 * sin(uv.y * 13.0 - t * .51),
             cos(uv.x * 6.0 - t * .61) + .35 * sin(uv.x * 11.0 + t * .47)) * .012;
`).replace('getImgFrame(v_imageUV, 0.)', 'getImgFrame(uv, 0.)').replace('fragColor = vec4(color, opacity);', `
  color *= mix(1., .25, smoothstep(u_textDepth - .15, u_textDepth, gl_FragCoord.y / u_resolution.y));
  fragColor = vec4(color, opacity);
`);

export async function mountEntryLiquid(host: HTMLElement, signal: AbortSignal) {
  let mount: ShaderMount | undefined;
  const image = new Image();
  image.src = `${import.meta.env.BASE_URL}portfolio/entry-liquid-mask.png`;
  const dispose = () => { mount?.dispose(); mount = undefined; host.replaceChildren(); host.dataset.state = 'still'; };
  signal.addEventListener('abort', dispose, { once: true });
  try {
    await image.decode();
    if (signal.aborted || !host.isConnected) return;
    mount = new ShaderMount(host, fragment, {
      u_image: image, u_isImage: true, u_shape: 0, u_textDepth: .35,
      u_colorBack: getShaderColorFromString('#00000000'),
      u_colorTint: getShaderColorFromString('#b2d6cd'),
      u_repetition: 1.4, u_softness: .85, u_distortion: .05,
      u_contour: .6, u_shiftRed: .24, u_shiftBlue: .28, u_angle: 70,
      u_fit: ShaderFitOptions.contain, u_scale: 1, u_rotation: 0,
      u_originX: .5, u_originY: .5, u_offsetX: 0, u_offsetY: 0,
      u_worldWidth: 0, u_worldHeight: 0,
    }, undefined, .65, 2400, 1, 900000);
    host.querySelector('canvas')?.addEventListener('webglcontextlost', () => {
      dispose();
    }, { once: true, signal });
    const flare = () => {
      mount?.setSpeed(1.6);
      mount?.setUniforms({
        u_colorTint: getShaderColorFromString('#d8e5d7'), u_distortion: .1,
        u_textDepth: host.clientWidth < 340 || host.clientHeight < 340 ? .18 : .35,
      });
    };
    host.addEventListener('entry:run', flare, { signal });
    window.addEventListener('resize', () => { if (host.closest('.is-booting')) flare(); }, { signal });
    if (host.closest('.is-booting')) flare();
    host.dataset.state = 'running';
  } catch { dispose(); }
}
