import * as THREE from 'three';

/**
 * Measured facial landmark UV coordinates for:
 * /assets/aistudio/Cyberpunk_Holographic_AI_Avatar_46afc40a.png (1086 x 1448)
 * Three.js UV origin (0,0) is bottom-left.
 */
export const PORTRAIT_LANDMARKS = {
  leftEye: new THREE.Vector2(0.39, 0.641),
  rightEye: new THREE.Vector2(0.58, 0.639),
  mouthCenter: new THREE.Vector2(0.485, 0.489),
  faceCenter: new THREE.Vector2(0.485, 0.61),
};

const SHARED_VERTEX_HELPERS = /* glsl */ `
  varying vec2 vUv;
  varying float vDome;
  varying float vFaceMask;

  float gaussian2d(vec2 p, vec2 center, vec2 radii) {
    vec2 d = (p - center) / radii;
    return exp(-dot(d, d));
  }

  /**
   * Smooth, uniform bust curvature that preserves exact facial proportions,
   * nose, eyes, lips, jawline, and hairstyle under subtle head movement.
   */
  vec3 computeGentleBustMesh(vec2 uv, vec3 pos, out float outDome, out float outFaceMask) {
    float headDome = gaussian2d(uv, vec2(0.485, 0.60), vec2(0.28, 0.34));
    float torsoCurve = gaussian2d(uv, vec2(0.50, 0.16), vec2(0.42, 0.26));

    float zDepth = headDome * 0.13 + torsoCurve * 0.09;

    vec3 displaced = pos;
    displaced.z += zDepth;

    outDome = zDepth;
    outFaceMask = headDome;
    return displaced;
  }
`;

export function createPortraitShaderMaterial(texture: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uBlink: { value: 0 },
      uDissolve: { value: 0 },
      uTransitionEnergy: { value: 0 },
      uEyeLook: { value: new THREE.Vector2(0, 0) },
      uLeftEye: { value: PORTRAIT_LANDMARKS.leftEye.clone() },
      uRightEye: { value: PORTRAIT_LANDMARKS.rightEye.clone() },
    },
    vertexShader: /* glsl */ `
      ${SHARED_VERTEX_HELPERS}

      uniform float uDissolve;
      uniform float uTransitionEnergy;

      void main() {
        vUv = uv;
        float dome;
        float faceMask;
        vec3 displaced = computeGentleBustMesh(uv, position, dome, faceMask);

        // Subtle outward holographic lift strictly as particles disperse
        float disperseLift = smoothstep(0.05, 0.95, uDissolve) * uTransitionEnergy * 0.08;
        displaced.z += disperseLift * (0.4 + faceMask * 0.6);

        vDome = dome;
        vFaceMask = faceMask;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uHover;
      uniform float uBlink;
      uniform float uDissolve;
      uniform float uTransitionEnergy;
      uniform vec2 uEyeLook;
      uniform vec2 uLeftEye;
      uniform vec2 uRightEye;

      varying vec2 vUv;
      varying float vDome;
      varying float vFaceMask;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float ellipseDist(vec2 p, vec2 c, vec2 r) {
        return length((p - c) / r);
      }

      void main() {
        float energy = clamp(uTransitionEnergy, 0.0, 1.0);
        float dissolve = clamp(uDissolve, 0.0, 1.0);

        // Controlled horizontal digital glitch slices (active ONLY mid-transition)
        vec2 sampleUv = vUv;
        float glitchShift = 0.0;
        if (energy > 0.01) {
          float sliceIdx = floor(vUv.y * 84.0);
          float timeBucket = floor(uTime * 16.0);
          float sliceRand = hash21(vec2(sliceIdx, timeBucket));
          float activeSlice = step(0.74, sliceRand);
          glitchShift = (sliceRand - 0.84) * 0.042 * activeSlice * energy;
          sampleUv.x += glitchShift;
        }

        // Subtle, natural iris gaze tracking (keeps eyelids & eye shape unchanged)
        vec2 eyeRadii = vec2(0.042, 0.021);
        float leftEyeD = ellipseDist(vUv, uLeftEye, eyeRadii);
        float rightEyeD = ellipseDist(vUv, uRightEye, eyeRadii);
        float leftEyeMask = 1.0 - smoothstep(0.68, 1.0, leftEyeD);
        float rightEyeMask = 1.0 - smoothstep(0.68, 1.0, rightEyeD);
        float eyeMask = clamp(leftEyeMask + rightEyeMask, 0.0, 1.0);

        vec2 pupilShift = -uEyeLook * vec2(0.0038, 0.0025);
        float irisCoreL = 1.0 - smoothstep(0.0, 0.40, leftEyeD);
        float irisCoreR = 1.0 - smoothstep(0.0, 0.40, rightEyeD);
        sampleUv += pupilShift * clamp(irisCoreL + irisCoreR, 0.0, 1.0);

        // Sample portrait color faithfully (with subtle chromatic fringe only on glitch bands)
        vec3 baseColor = texture2D(uMap, clamp(sampleUv, 0.001, 0.999)).rgb;
        if (abs(glitchShift) > 0.0005) {
          float rCh = texture2D(uMap, clamp(sampleUv + vec2(0.005 * energy, 0.0), 0.001, 0.999)).r;
          float bCh = texture2D(uMap, clamp(sampleUv - vec2(0.005 * energy, 0.0), 0.001, 0.999)).b;
          baseColor = mix(baseColor, vec3(rCh, baseColor.g, bCh), 0.65 * energy);
        }

        // Natural Eyelid Blinking using actual upper-eyelid portrait texture
        float blinkClosure = clamp(uBlink, 0.0, 1.0);
        if (blinkClosure > 0.01 && eyeMask > 0.01) {
          vec2 activeEye = leftEyeMask > rightEyeMask ? uLeftEye : uRightEye;
          float ex = (vUv.x - activeEye.x) / eyeRadii.x;
          float ey = (vUv.y - activeEye.y) / eyeRadii.y;
          float archEye = max(0.0, 1.0 - ex * ex);
          float upperLidY = mix(archEye * 0.92, -0.06, blinkClosure);
          float lowerLidY = mix(-archEye * 0.85, -0.06, blinkClosure * 0.22);

          if (ey >= upperLidY && ey < archEye * 1.02) {
            float lidBlend = smoothstep(upperLidY - 0.14, upperLidY + 0.16, ey) * eyeMask;
            vec3 lidSample = texture2D(uMap, clamp(vUv + vec2(0.0, 0.023), 0.001, 0.999)).rgb * 0.74;
            baseColor = mix(baseColor, lidSample, clamp(lidBlend * 0.92, 0.0, 0.95));
          } else if (ey <= lowerLidY && ey > -archEye * 1.0) {
            float lowerBlend = smoothstep(lowerLidY + 0.12, lowerLidY - 0.14, ey) * eyeMask * blinkClosure;
            vec3 lowerLidSample = texture2D(uMap, clamp(vUv - vec2(0.0, 0.016), 0.001, 0.999)).rgb * 0.82;
            baseColor = mix(baseColor, lowerLidSample, clamp(lowerBlend * 0.75, 0.0, 0.85));
          }
        }

        // Subtle iris clarity lift on hover (no bright glow blowout)
        vec2 trackedLeftCenter = uLeftEye + uEyeLook * vec2(0.0036, 0.0022);
        vec2 trackedRightCenter = uRightEye + uEyeLook * vec2(0.0036, 0.0022);
        float irisL = exp(-dot((vUv - trackedLeftCenter) / vec2(0.010, 0.010), (vUv - trackedLeftCenter) / vec2(0.010, 0.010)));
        float irisR = exp(-dot((vUv - trackedRightCenter) / vec2(0.010, 0.010), (vUv - trackedRightCenter) / vec2(0.010, 0.010)));
        float eyeHighlight = (irisL + irisR) * (1.0 - blinkClosure * 0.95);
        baseColor += vec3(0.04, 0.30, 0.58) * eyeHighlight * (0.03 + 0.04 * uHover);

        // Gentle breathing holographic luminance & fine horizontal scanlines
        float breath = 0.5 + 0.5 * sin(uTime * 1.45);
        float scanSpeed = 1.6 + energy * 10.0;
        float scanDepth = 0.014 + energy * 0.065;
        float fineScanline = (1.0 - scanDepth) + scanDepth * sin(vUv.y * 420.0 + uTime * scanSpeed);
        vec3 finalColor = baseColor * fineScanline;
        finalColor *= (1.0 + breath * 0.03 + uHover * 0.05);

        float rimMask = smoothstep(0.35, 0.05, vFaceMask) * smoothstep(0.01, 0.22, vFaceMask);
        finalColor += vec3(0.02, 0.22, 0.42) * rimMask * (0.14 + 0.06 * breath + 0.22 * uHover);

        // Holographic Particle Dissolve & Energy Wave (Step 2)
        float dissolveMask = 1.0;
        if (dissolve > 0.002) {
          float coarseNoise = valueNoise(vUv * vec2(26.0, 34.0));
          float cellGrain = hash21(floor(vUv * vec2(110.0, 145.0)));
          float combinedNoise = coarseNoise * 0.62 + cellGrain * 0.38;

          float waveY = mix(-0.18, 1.18, dissolve);
          float localThreshold = waveY + (combinedNoise - 0.5) * 0.28;

          // 1.0 above wave (still solid), 0.0 below wave (dissolved into particles)
          dissolveMask = smoothstep(localThreshold - 0.045, localThreshold + 0.095, vUv.y);
          dissolveMask *= (1.0 - smoothstep(0.90, 1.0, dissolve));

          // Glowing cyan energy wave & dispersing digital particle sparks along frontier
          float frontier = smoothstep(0.02, 0.38, dissolveMask) * (1.0 - smoothstep(0.38, 0.96, dissolveMask));
          float waveBand = exp(-pow((vUv.y - waveY) / 0.045, 2.0)) * energy;
          float spark = step(0.68, cellGrain) * frontier;

          vec3 energyColor = vec3(0.16, 0.84, 1.0);
          vec3 sparkColor = vec3(0.55, 0.96, 1.0);
          finalColor += energyColor * (frontier * 0.85 + waveBand * 0.65);
          finalColor += sparkColor * spark * 1.15;
        }

        // Soft perimeter alpha vignette into deep navy space
        float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float edgeY = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float lum = dot(finalColor, vec3(0.25, 0.55, 0.2));
        float baseAlpha = edgeX * edgeY * smoothstep(0.02, 0.16, lum + 0.10 * vFaceMask);
        float finalAlpha = baseAlpha * dissolveMask;

        if (finalAlpha < 0.005) discard;

        gl_FragColor = vec4(finalColor, clamp(finalAlpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
  });
}

export function createWireframeShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uDissolve: { value: 0 },
      uTransitionEnergy: { value: 0 },
    },
    vertexShader: /* glsl */ `
      ${SHARED_VERTEX_HELPERS}

      uniform float uDissolve;
      uniform float uTransitionEnergy;

      void main() {
        vUv = uv;
        float dome;
        float faceMask;
        vec3 displaced = computeGentleBustMesh(uv, position, dome, faceMask);
        displaced.z += 0.012 + smoothstep(0.05, 0.95, uDissolve) * uTransitionEnergy * 0.08;
        vDome = dome;
        vFaceMask = faceMask;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uHover;
      uniform float uDissolve;
      uniform float uTransitionEnergy;

      varying vec2 vUv;
      varying float vDome;
      varying float vFaceMask;

      void main() {
        float edgeX = smoothstep(0.05, 0.18, vUv.x) * smoothstep(0.95, 0.82, vUv.x);
        float edgeY = smoothstep(0.05, 0.16, vUv.y) * smoothstep(0.95, 0.84, vUv.y);

        float waveY = mix(-0.18, 1.18, clamp(uDissolve, 0.0, 1.0));
        float waveBoost = exp(-pow((vUv.y - waveY) / 0.09, 2.0)) * clamp(uTransitionEnergy, 0.0, 1.0);
        float fadeOut = 1.0 - smoothstep(0.35, 0.95, clamp(uDissolve, 0.0, 1.0));

        float contourBias = mix(0.85, 0.35, smoothstep(0.2, 0.8, vFaceMask));
        float opacity = ((0.030 + 0.030 * uHover) * fadeOut + waveBoost * 0.11) * contourBias * edgeX * edgeY;
        vec3 wireColor = mix(vec3(0.06, 0.52, 0.88), vec3(0.30, 0.88, 1.0), clamp(uHover * 0.5 + waveBoost, 0.0, 1.0));

        gl_FragColor = vec4(wireColor, clamp(opacity, 0.0, 0.22));
      }
    `,
    wireframe: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
