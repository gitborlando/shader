import { MeshPhysicalMaterial, Vector2, type Texture } from 'three'

export const shellPath = import.meta.env.BASE_URL + 'textures/silver-shell/'

export const createCardMaterial = (
  albedo: Texture,
  normal: Texture,
  foil: Texture,
) => {
  const material = new MeshPhysicalMaterial({
    normalMap: normal,
    normalScale: new Vector2(1.2, 1.2),
  })
  const uniforms = {
    shellMap: { value: albedo },
    foilMap: { value: foil },
    userMap: { value: albedo },
    inkMap: { value: foil },
    hasUserMap: { value: false },
    hasInkMap: { value: false },
    inkUseAlpha: { value: false },
    useInk: { value: true },
    invertInk: { value: false },
    cardBase: { value: 0 },
    foilRepeat: { value: 1 },
    cardAspect: { value: 54 / 86 },
    rainbowStrength: { value: 0.35 },
    rainbowThreshold: { value: 0.65 },
    lenticularMapB: { value: albedo },
    hasLenticularMapB: { value: false },
    lenticularLines: { value: 140 },
    lenticularSensitivity: { value: 2.4 },
    lenticularAxis: { value: 0 },
    lenticularBump: { value: 0.45 },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'varying vec2 vCardUv;\nvarying vec3 vLocalViewDir;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvCardUv = uv;\nvLocalViewDir = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position;',
      )
    shader.fragmentShader =
      `
      varying vec2 vCardUv;
      varying vec3 vLocalViewDir;
      uniform sampler2D lenticularMapB;
      uniform bool hasLenticularMapB;
      uniform int lenticularAxis;
      uniform float lenticularLines, lenticularSensitivity, lenticularBump;
      uniform sampler2D shellMap, foilMap, userMap, inkMap;
      uniform bool hasUserMap, hasInkMap, inkUseAlpha, useInk, invertInk;
      uniform int cardBase;
      uniform float foilRepeat, cardAspect, rainbowStrength, rainbowThreshold;
    ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec2 foilUv = fract(vec2(vCardUv.x * cardAspect, vCardUv.y) * foilRepeat);
        vec4 artwork = hasUserMap ? texture2D(userMap, vCardUv) : vec4(1.0, 1.0, 1.0, 0.0);
        float phase = 0.0;
        float lensSlope = 0.0;
        float ink = 0.0;
        if (cardBase == 3) {
          vec3 viewDirection = normalize(vLocalViewDir);
          float tilt = lenticularAxis == 0 ? viewDirection.x : viewDirection.y;
          float coord = lenticularAxis == 0 ? vCardUv.x : vCardUv.y;
          float lensCoord = coord * lenticularLines;
          phase = fract(lensCoord);
          float ridge = 1.0 - smoothstep(0.25, 1.0, fwidth(lensCoord));
          float wave = (phase - 0.5) * 0.22 * ridge;
          float blend = smoothstep(-0.32, 0.32, tilt * lenticularSensitivity + wave);
          vec3 imgA = hasUserMap ? artwork.rgb : vec3(0.24, 0.46, 0.92);
          vec3 imgB = hasLenticularMapB ? texture2D(lenticularMapB, vCardUv).rgb : vec3(0.95, 0.36, 0.52);
          diffuseColor.rgb = mix(imgA, imgB, blend);
          lensSlope = cos(phase * 6.2831853) * lenticularBump * ridge;
        } else {
        if (hasInkMap && useInk) {
          vec4 mask = texture2D(inkMap, vCardUv);
          ink = inkUseAlpha ? mask.a : dot(mask.rgb, vec3(0.2126, 0.7152, 0.0722));
          if (invertInk) ink = 1.0 - ink;
        }
        vec3 substrate = vec3(1.0);
        if (cardBase == 0) {
          substrate = texture2D(shellMap, foilUv).rgb;
        }
        vec3 printed = mix(vec3(1.0), artwork.rgb, artwork.a);
        diffuseColor.rgb = mix(substrate * printed, printed, ink);
        if (cardBase == 2) diffuseColor.a = mix(mix(0.22, 0.48, artwork.a), 1.0, ink);
        }
      `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        metalnessFactor = cardBase == 0 ? metalnessFactor * (1.0 - ink) : 0.0;
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        if (cardBase == 0) {
          float shellRough = mix(0.06, 0.55, texture2D(foilMap, foilUv).r);
          roughnessFactor = mix(clamp(roughnessFactor * 0.4 + shellRough * 0.8, 0.05, 0.85), 0.72, ink);
        } else if (cardBase == 3) {
          roughnessFactor = min(roughnessFactor, 0.18);
        } else {
          roughnessFactor = mix(roughnessFactor, 0.72, ink);
        }
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        if (cardBase == 0 && rainbowStrength > 0.001) {
          vec3 spec = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
          float specLum = dot(spec, vec3(0.2126, 0.7152, 0.0722));
          float glint = smoothstep(rainbowThreshold, rainbowThreshold + 0.85, specLum) * (1.0 - ink);
          vec3 lv = normalize(vLocalViewDir);
          float hue = lv.x * 0.55 + lv.y * 0.35 + vCardUv.x * 0.45 + vCardUv.y * 0.35;
          vec3 rainbow = 0.55 + 0.45 * cos(6.2831853 * (hue + vec3(0.0, 0.33, 0.67)));
          outgoingLight = mix(outgoingLight, outgoingLight * mix(vec3(1.0), rainbow * 1.45, rainbowStrength), glint);
        }
        #include <opaque_fragment>
      `,
        )
        .replace(
          '#include <lights_physical_fragment>',
          `
        #include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat *= 1.0 - ink;
        #endif
      `,
        )
        .replace(
          '#include <clearcoat_normal_fragment_maps>',
          `
        #include <clearcoat_normal_fragment_maps>
        #if defined(USE_CLEARCOAT) && defined(USE_NORMALMAP_TANGENTSPACE)
          if (cardBase == 3) clearcoatNormal = normal;
        #endif
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 mapN = texture2D(normalMap, foilUv).xyz * 2.0 - 1.0;
          mapN.xy *= normalScale * (cardBase == 0 ? 1.0 - ink : 0.0);
          if (cardBase == 3) {
            mapN = lenticularAxis == 0 ? vec3(lensSlope, 0.0, 1.0) : vec3(0.0, lensSlope, 1.0);
          }
          normal = normalize(tbn * mapN);
        #endif
      `,
        )
  }
  return { material, uniforms }
}
