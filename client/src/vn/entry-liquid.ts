import { ShaderMount, liquidMetalFragmentShader, getShaderColorFromString, ShaderFitOptions } from '@paper-design/shaders';

// Paper Shaders, Apache-2.0; our UV displacement makes the silhouette flow too.
const fragment = liquidMetalFragmentShader.replace('uniform float u_time;', 'uniform float u_time; uniform float u_textDepth;').replace('vec2 uv = v_imageUV;', `
  vec2 uv = gl_FragCoord.xy / u_resolution;
  uv.y = 1. - uv.y;
  uv += vec2(sin(uv.y * 7.0 + t * .73) + .4 * sin(uv.y * 13.0 - t * .51),
             cos(uv.x * 6.0 - t * .61) + .35 * sin(uv.x * 11.0 + t * .47)) * .012;
`).replace('getImgFrame(v_imageUV, 0.)', 'getImgFrame(uv, 0.)').replace('fragColor = vec4(color, opacity);', `
  // Retain the fluid rim and tint the highlights with the two colours of the shore.
  vec2 rimUV = abs(uv - .5) * 2.;
  float rim = smoothstep(.72, .93, max(rimUV.x, rimUV.y));
  float ink = smoothstep(u_textDepth - .14, u_textDepth, 1. - uv.y);
  vec3 cool = vec3(.43, .78, 1.);
  vec3 gold = vec3(1., .64, .32);
  vec3 reflection = mix(cool, gold, smoothstep(.0, 1., uv.x + uv.y * .42));
  color = mix(color, dot(color, vec3(.25, .6, .15)) * reflection, .76);
  color *= mix(mix(.45, .13, ink), .96, rim);
  color += vec3(.015, .055, .113) * opacity;
  fragColor = vec4(color, opacity * .91);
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
      u_colorTint: getShaderColorFromString('#dce9ff'),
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
