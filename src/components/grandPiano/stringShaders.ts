import * as THREE from 'three';

/**
 * Photorealistic metallic piano wire & resonance illumination shaders:
 *  1. 243 physical wires (burnished spiral-wound copper bass & tempered steel
 *     tenor/treble trichords) with real standing-wave vibration, strike-point
 *     flash, and incandescent core luminance.
 *  2. Crisp optical glow ribbons wrapping struck strings (warm sunlit amber-gold)
 *     and sympathetically resonating strings (clear electric cyan-turquoise).
 */

const STRING_COMMON_VERT = /* glsl */ `
  uniform sampler2D uStateTex;
  uniform float uTime;
  uniform float uResonanceVis;
  uniform float uReducedMotion;

  attribute float aNoteIndex;
  attribute float aAlong;      // 0..1 on sounding span; >1.0 on rear duplex aliquot tail
  attribute float aIsBass;     // 1.0 copper bass, 0.0 steel tenor/treble
  attribute vec3 aVibAxis;     // horizontal displacement vector perpendicular to wire
  attribute float aHalfWidth;  // cross-section offset factor

  varying float vStrike;
  varying float vSymp;
  varying float vAlong;
  varying float vIsBass;
  varying float vWaveEnv;
  varying float vHand;
  varying float vCross;
  varying vec3 vNormalDir;
  varying vec3 vViewPos;
`;

export function createStringCoreMaterial(stateTex: THREE.DataTexture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uStateTex: { value: stateTex },
      uTime: { value: 0 },
      uResonanceVis: { value: 1 },
      uReducedMotion: { value: 0 },
      uCopperColor: { value: new THREE.Color('#8f4c24') },
      uSteelColor: { value: new THREE.Color('#666f7c') },
      uStrikeColorRH: { value: new THREE.Color('#ff9d28') },
      uStrikeColorLH: { value: new THREE.Color('#ff6e1c') },
      uStrikeColorManual: { value: new THREE.Color('#ffc448') },
      uSympColor: { value: new THREE.Color('#8ad8f0') },
    },
    vertexShader: /* glsl */ `
      ${STRING_COMMON_VERT}
      void main() {
        vec4 st = texture2D(uStateTex, vec2((aNoteIndex + 0.5) / 88.0, 0.5));
        float strike = st.r;
        float symp = st.g * uResonanceVis;
        float packed = floor(st.b * 255.0 + 0.5);
        float mode = max(1.0, mod(packed, 16.0));
        float hand = floor(packed / 16.0);

        float inSounding = step(aAlong, 1.001);
        float t = clamp(aAlong, 0.0, 1.0);
        float fundEnv = sin(3.14159265 * t) * inSounding;
        float sympEnv = sin(mode * 3.14159265 * t) * inSounding;

        float pitchNorm = aNoteIndex / 87.0;
        float visFreq = mix(28.0, 70.0, pitchNorm);
        float phase = uTime * visFreq + aNoteIndex * 1.73;

        float motionScale = mix(1.0, 0.08, uReducedMotion);
        // Authentic high-tension concert grand displacement (~2.6 mm max on 2 m bass down to ~0.55 mm treble)
        float maxAmp = mix(0.0026, 0.00055, pitchNorm);
        float dispStrike = strike * fundEnv * (sin(phase) + 0.22 * sin(phase * 2.0 + 0.6)) * maxAmp;
        float dispSymp = symp * sympEnv * sin(phase * 1.18 + 1.1) * maxAmp * 0.38;
        float disp = (dispStrike + dispSymp) * motionScale;

        // Subtle photographic fast-shutter spindle motion blur hugging the physical wire
        float blurWiden = (strike * abs(fundEnv) * 0.00115 + symp * abs(sympEnv) * 0.00052) * mix(1.0, 0.35, uReducedMotion);
        vec3 pos = position + aVibAxis * (disp + aHalfWidth * blurWiden);

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPos;

        vStrike = strike;
        vSymp = symp;
        vAlong = aAlong;
        vIsBass = aIsBass;
        vWaveEnv = max(abs(fundEnv) * strike, abs(sympEnv) * symp);
        vHand = hand;
        vCross = aHalfWidth;
        vNormalDir = normalize(normalMatrix * normal);
        vViewPos = -mvPos.xyz;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCopperColor;
      uniform vec3 uSteelColor;
      uniform vec3 uStrikeColorRH;
      uniform vec3 uStrikeColorLH;
      uniform vec3 uStrikeColorManual;
      uniform vec3 uSympColor;

      varying float vStrike;
      varying float vSymp;
      varying float vAlong;
      varying float vIsBass;
      varying float vWaveEnv;
      varying float vHand;
      varying float vCross;
      varying vec3 vNormalDir;
      varying vec3 vViewPos;

      void main() {
        // Fine burnished copper-wound spiral glints on bass strings & sleek German Roslau steel
        float winding = 1.0 + vIsBass * 0.14 * sin(vAlong * 520.0);
        vec3 baseCol = mix(uSteelColor, uCopperColor * winding, vIsBass);

        vec3 N = normalize(vNormalDir);
        vec3 V = normalize(vViewPos);
        vec3 L1 = normalize(vec3(0.28, 0.92, 0.26));
        vec3 L2 = normalize(vec3(-0.48, 0.78, -0.32));
        float diff = 0.34 + 0.44 * max(dot(N, L1), 0.0) + 0.22 * max(dot(N, L2), 0.0);
        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        float spec = pow(max(dot(N, H1), 0.0), 86.0) * 1.15 + pow(max(dot(N, H2), 0.0), 42.0) * 0.45 + fres * 0.24;

        float isDuplex = step(1.001, vAlong);
        vec3 metal = baseCol * diff + mix(vec3(0.95, 0.97, 1.0), vec3(1.0, 0.80, 0.52), vIsBass) * spec;
        metal *= mix(1.0, 0.80, isDuplex);

        vec3 strikeCol = uStrikeColorRH;
        if (vHand > 2.5) strikeCol = uStrikeColorManual;
        else if (vHand > 1.5) strikeCol = uStrikeColorLH;

        float t = clamp(vAlong, 0.0, 1.0);
        float spanProfile = mix(0.42 + 0.58 * sin(3.14159265 * t), 0.52, isDuplex);

        float strikePow = pow(clamp(vStrike, 0.0, 1.0), 0.70);
        float sympPow = pow(clamp(vSymp, 0.0, 1.0), 0.88);
        float strikeGlow = smoothstep(0.03, 0.78, strikePow) * spanProfile;
        float sympGlow = smoothstep(0.08, 0.88, sympPow) * spanProfile;

        float strikeFlash = exp(-pow((t - 0.12) / 0.075, 2.0)) * pow(vStrike, 1.5) * (1.0 - isDuplex);

        vec3 col = metal;
        // Sympathetic overtone: whisper-delicate translucent ice-blue tint over metallic wire
        vec3 sympSoft = mix(uSympColor * 0.96, vec3(0.84, 0.95, 1.0), sympPow * 0.42);
        // Struck string: warm sunlit amber-gold core (clear & refined without neon bloom glare)
        vec3 strikeHot = mix(strikeCol * 1.48, vec3(1.18, 1.05, 0.78), strikePow * 0.52);

        col = mix(col, sympSoft, clamp(sympGlow * 0.48, 0.0, 0.52));
        col = mix(col, strikeHot, clamp(strikeGlow * 0.92, 0.0, 0.96));
        col += vec3(1.15, 0.92, 0.58) * strikeFlash * 0.72;
        col += strikeCol * (isDuplex * strikePow * 0.30) + uSympColor * (isDuplex * sympPow * 0.11);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Luminous optical halo ribbon wrapping struck & sympathetically resonating strings.
 */
export function createStringHaloMaterial(stateTex: THREE.DataTexture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uStateTex: { value: stateTex },
      uTime: { value: 0 },
      uResonanceVis: { value: 1 },
      uReducedMotion: { value: 0 },
      uStrikeGlowRH: { value: new THREE.Color('#ff8424') },
      uStrikeGlowLH: { value: new THREE.Color('#e65814') },
      uStrikeGlowManual: { value: new THREE.Color('#ffa230') },
      uSympGlow: { value: new THREE.Color('#8cd6ec') },
      uSympCore: { value: new THREE.Color('#dcf5fc') },
    },
    vertexShader: /* glsl */ `
      ${STRING_COMMON_VERT}
      void main() {
        vec4 st = texture2D(uStateTex, vec2((aNoteIndex + 0.5) / 88.0, 0.5));
        float strike = st.r;
        float symp = st.g * uResonanceVis;
        float packed = floor(st.b * 255.0 + 0.5);
        float mode = max(1.0, mod(packed, 16.0));
        float hand = floor(packed / 16.0);

        float inSounding = step(aAlong, 1.001);
        float t = clamp(aAlong, 0.0, 1.0);
        float fundEnv = sin(3.14159265 * t) * inSounding;
        float sympEnv = sin(mode * 3.14159265 * t) * inSounding;

        float pitchNorm = aNoteIndex / 87.0;
        float visFreq = mix(28.0, 70.0, pitchNorm);
        float phase = uTime * visFreq + aNoteIndex * 1.73;

        float act = max(strike, symp);
        float actCurve = pow(act, 0.65);
        float envelope = max(abs(fundEnv) * strike, abs(sympEnv) * symp);

        // Slimmer optical aura tightly hugging the real vibrating wire (even finer on sympathetic strings)
        float isSympOnly = step(strike, symp * 0.95);
        float baseWidth = mix(0.0145, 0.0085, pitchNorm) * mix(1.0, 0.68, isSympOnly);
        float ribbonHalf = baseWidth * (0.34 + 0.72 * actCurve) * (0.40 + 0.60 * max(abs(fundEnv), abs(sympEnv)));
        float motionScale = mix(1.0, 0.08, uReducedMotion);
        float sway = (strike * fundEnv * sin(phase) + symp * sympEnv * sin(phase * 1.18 + 1.1) * 0.38)
          * mix(0.0024, 0.0005, pitchNorm) * motionScale;

        ribbonHalf *= step(0.025, act);

        vec3 pos = position + aVibAxis * (sway + aHalfWidth * ribbonHalf);
        pos.y += 0.0018;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);

        vStrike = strike;
        vSymp = symp;
        vAlong = aAlong;
        vIsBass = aIsBass;
        vWaveEnv = envelope;
        vHand = hand;
        vCross = aHalfWidth;
        vNormalDir = vec3(0.0, 1.0, 0.0);
        vViewPos = vec3(0.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uStrikeGlowRH;
      uniform vec3 uStrikeGlowLH;
      uniform vec3 uStrikeGlowManual;
      uniform vec3 uSympGlow;
      uniform vec3 uSympCore;

      varying float vStrike;
      varying float vSymp;
      varying float vAlong;
      varying float vIsBass;
      varying float vWaveEnv;
      varying float vHand;
      varying float vCross;

      void main() {
        float act = max(vStrike, vSymp);
        if (act < 0.016) discard;

        float dist = abs(vCross);
        float core = exp(-dist * dist * 16.0);
        float midHalo = exp(-dist * dist * 4.2) * 0.72;
        float outerHalo = exp(-dist * dist * 1.8) * 0.34;
        float profile = clamp(core + midHalo + outerHalo, 0.0, 1.35);

        float t = clamp(vAlong, 0.0, 1.0);
        float endFade = smoothstep(0.0, 0.045, t) * smoothstep(1.0, 0.955, t);
        float duplexFade = step(1.001, vAlong) * 0.26;
        float axial = max(endFade * (0.48 + 0.52 * pow(clamp(vWaveEnv, 0.0, 1.0), 0.7)), duplexFade);

        float strikeBurst = exp(-pow((t - 0.12) / 0.075, 2.0)) * pow(vStrike, 1.3) * exp(-dist * dist * 5.0);

        vec3 strikeCol = uStrikeGlowRH;
        if (vHand > 2.5) strikeCol = uStrikeGlowManual;
        else if (vHand > 1.5) strikeCol = uStrikeGlowLH;

        float sCurve = pow(vStrike, 0.68);
        float rCurve = pow(vSymp, 0.90);
        float strikeDom = sCurve / max(0.0001, sCurve + rCurve * 0.55);

        vec3 sympTint = mix(uSympGlow * 0.92, uSympCore, clamp(core * 0.80 + midHalo * 0.20, 0.0, 1.0));
        vec3 strikeTint = mix(strikeCol * 1.12, vec3(1.15, 1.04, 0.78), clamp(core * 0.85 + strikeBurst * 0.5, 0.0, 1.0));
        vec3 col = mix(sympTint, strikeTint, strikeDom);

        // Whisper-delicate pale blue resonance veil (~0.28 max) vs crisp warm amber direct strike (~0.64)
        float alpha = clamp((sCurve * 0.62 + rCurve * 0.28) * profile * axial + strikeBurst * 0.38, 0.0, 0.72);
        if (alpha < 0.005) discard;

        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
