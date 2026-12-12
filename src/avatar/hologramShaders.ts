import * as THREE from 'three';

/**
 * Measured facial landmark UV coordinates for:
 * /assets/aistudio/Cyberpunk_Holographic_AI_Avatar_46afc40a.png (1086 x 1448)
 * Three.js UV origin (0,0) is bottom-left.
 * mouthCenter (0.485, 0.489) sits directly on the natural parting line
 * between upper lip (0.495..0.512) and lower lip (0.456..0.484).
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
      uSmile: { value: 0 },
      uEyeLook: { value: new THREE.Vector2(0, 0) },
      uLeftEye: { value: PORTRAIT_LANDMARKS.leftEye.clone() },
      uRightEye: { value: PORTRAIT_LANDMARKS.rightEye.clone() },
      uMouthCenter: { value: PORTRAIT_LANDMARKS.mouthCenter.clone() },
    },
    vertexShader: /* glsl */ `
      ${SHARED_VERTEX_HELPERS}

      void main() {
        vUv = uv;
        float dome;
        float faceMask;
        vec3 displaced = computeGentleBustMesh(uv, position, dome, faceMask);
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
      uniform float uSmile;
      uniform vec2 uEyeLook;
      uniform vec2 uLeftEye;
      uniform vec2 uRightEye;
      uniform vec2 uMouthCenter;

      varying vec2 vUv;
      varying float vDome;
      varying float vFaceMask;

      float ellipseDist(vec2 p, vec2 c, vec2 r) {
        return length((p - c) / r);
      }

      void main() {
        vec2 sampleUv = vUv;

        // 1. Subtle, natural iris gaze tracking (keeps eyelids & eye shape unchanged)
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

        // 2. Natural Hover Smile Blendshape (cheek lift + raised mouth corners + subtle upper teeth)
        float smileClamped = clamp(uSmile, 0.0, 1.0);
        float cheekMask = 0.0;

        if (smileClamped > 0.002) {
          // Subtle cheek muscle lift (zygomaticus region)
          vec2 leftCheek = vec2(0.395, 0.545);
          vec2 rightCheek = vec2(0.575, 0.545);
          float cheekL = exp(-dot((vUv - leftCheek) / vec2(0.046, 0.034), (vUv - leftCheek) / vec2(0.046, 0.034)));
          float cheekR = exp(-dot((vUv - rightCheek) / vec2(0.046, 0.034), (vUv - rightCheek) / vec2(0.046, 0.034)));
          cheekMask = clamp(cheekL + cheekR, 0.0, 1.0);
          sampleUv.y -= cheekMask * smileClamped * 0.0030;

          // Gently raise both mouth corners without exaggerating width
          vec2 leftCorner = uMouthCenter + vec2(-0.049, 0.001);
          vec2 rightCorner = uMouthCenter + vec2(0.049, 0.001);
          float wL = exp(-dot((vUv - leftCorner) / vec2(0.025, 0.017), (vUv - leftCorner) / vec2(0.025, 0.017)));
          float wR = exp(-dot((vUv - rightCorner) / vec2(0.025, 0.017), (vUv - rightCorner) / vec2(0.025, 0.017)));
          float cornerLift = clamp(wL + wR, 0.0, 1.0) * smileClamped;

          sampleUv.y -= cornerLift * 0.0052;
          sampleUv.x -= sign(vUv.x - uMouthCenter.x) * cornerLift * 0.0022;
        }

        // 3. Natural Smile Aperture (reveals a little upper teeth, preserves full lower lip)
        float mouthHalfW = 0.056;
        float mx = (vUv.x - uMouthCenter.x) / mouthHalfW;
        float arch = max(0.0, 1.0 - mx * mx);

        float seamY = uMouthCenter.y + 0.0022 * (1.0 - arch);
        float smileUpperLift = smileClamped * 0.0032 * pow(arch, 1.35);
        float smileLowerDrop = smileClamped * 0.0040 * pow(arch, 1.30);

        float upperEdgeY = seamY + smileUpperLift;
        float lowerEdgeY = seamY - smileLowerDrop;
        float gapHeight = max(0.0, upperEdgeY - lowerEdgeY);

        float inMouthGap = 0.0;

        if (abs(mx) < 1.0 && gapHeight > 0.0004) {
          if (vUv.y >= upperEdgeY) {
            float uFalloff = smoothstep(upperEdgeY + 0.028, upperEdgeY, vUv.y);
            sampleUv.y -= smileUpperLift * uFalloff * 0.85;
          } else if (vUv.y <= lowerEdgeY) {
            // Translate full lower lip + chin intact downward so lower lip stays 100% visible
            float hEnv = exp(-pow((vUv.x - uMouthCenter.x) / 0.088, 2.0));
            float vEnv = smoothstep(0.31, 0.41, vUv.y);
            sampleUv.y += (seamY - lowerEdgeY) * hEnv * vEnv;
          } else {
            float topAA = smoothstep(upperEdgeY, upperEdgeY - 0.0012, vUv.y);
            float botAA = smoothstep(lowerEdgeY, lowerEdgeY + 0.0012, vUv.y);
            inMouthGap = topAA * botAA * smoothstep(1.0, 0.80, abs(mx));
          }
        } else if (vUv.y < seamY && gapHeight > 0.0004) {
          float hEnv = exp(-pow((vUv.x - uMouthCenter.x) / 0.088, 2.0));
          float vEnv = smoothstep(0.31, 0.41, vUv.y);
          sampleUv.y += (seamY - lowerEdgeY) * hEnv * vEnv;
        }

        // Sample portrait color faithfully
        vec3 baseColor = texture2D(uMap, clamp(sampleUv, 0.001, 0.999)).rgb;

        // 4. Natural Eyelid Blinking using actual upper-eyelid portrait texture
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

        // 5. Natural Upper Teeth Visibility during Hover Smile
        if (inMouthGap > 0.005) {
          float distFromUpper = max(0.0, upperEdgeY - vUv.y);
          float distFromLower = max(0.0, vUv.y - lowerEdgeY);

          float teethMask =
            smoothstep(0.0002, 0.0012, distFromUpper) *
            (1.0 - smoothstep(0.0044, 0.0068, distFromUpper));

          float cornerShadow = pow(max(0.0, 1.0 - mx * mx), 0.58);
          float toothSeparation = 0.93 + 0.07 * cos(mx * 17.5);
          float upperLipShadow = mix(0.70, 1.0, smoothstep(0.0, 0.0018, distFromUpper));

          vec3 teethColor = vec3(0.48, 0.84, 0.98) * cornerShadow * toothSeparation * upperLipShadow;
          vec3 cavityColor = vec3(0.014, 0.06, 0.14);
          float lowerRimShade = mix(0.72, 1.0, smoothstep(0.0, 0.0016, distFromLower));

          vec3 interiorColor = mix(cavityColor, teethColor, teethMask * 0.92) * lowerRimShade;
          baseColor = mix(baseColor, interiorColor, clamp(inMouthGap * 0.94, 0.0, 0.95));
        }

        // Subtle soft cheek highlight when smiling warmly
        baseColor *= (1.0 + cheekMask * smileClamped * 0.045);

        // 6. Subtle iris clarity lift on hover (no bright glow blowout)
        vec2 trackedLeftCenter = uLeftEye + uEyeLook * vec2(0.0036, 0.0022);
        vec2 trackedRightCenter = uRightEye + uEyeLook * vec2(0.0036, 0.0022);
        float irisL = exp(-dot((vUv - trackedLeftCenter) / vec2(0.010, 0.010), (vUv - trackedLeftCenter) / vec2(0.010, 0.010)));
        float irisR = exp(-dot((vUv - trackedRightCenter) / vec2(0.010, 0.010), (vUv - trackedRightCenter) / vec2(0.010, 0.010)));
        float eyeHighlight = (irisL + irisR) * (1.0 - blinkClosure * 0.95);
        baseColor += vec3(0.04, 0.30, 0.58) * eyeHighlight * (0.03 + 0.05 * uHover);

        // 7. Subtle holographic scanlines & gentle cyan-blue hover enhancement
        float fineScanline = 0.986 + 0.014 * sin(vUv.y * 420.0 + uTime * 1.6);
        vec3 finalColor = baseColor * fineScanline;
        finalColor *= (1.0 + uHover * 0.065);

        float rimMask = smoothstep(0.35, 0.05, vFaceMask) * smoothstep(0.01, 0.22, vFaceMask);
        finalColor += vec3(0.02, 0.22, 0.42) * rimMask * (0.14 + 0.30 * uHover);

        // 8. Soft perimeter alpha vignette into deep navy space
        float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float edgeY = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float lum = dot(finalColor, vec3(0.25, 0.55, 0.2));
        float alpha = edgeX * edgeY * smoothstep(0.02, 0.16, lum + 0.10 * vFaceMask);

        gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 1.0));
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
    },
    vertexShader: /* glsl */ `
      ${SHARED_VERTEX_HELPERS}

      void main() {
        vUv = uv;
        float dome;
        float faceMask;
        vec3 displaced = computeGentleBustMesh(uv, position, dome, faceMask);
        displaced.z += 0.012;
        vDome = dome;
        vFaceMask = faceMask;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uHover;

      varying vec2 vUv;
      varying float vDome;
      varying float vFaceMask;

      void main() {
        float edgeX = smoothstep(0.05, 0.18, vUv.x) * smoothstep(0.95, 0.82, vUv.x);
        float edgeY = smoothstep(0.05, 0.16, vUv.y) * smoothstep(0.95, 0.84, vUv.y);

        float contourBias = mix(0.85, 0.35, smoothstep(0.2, 0.8, vFaceMask));
        float opacity = (0.030 + 0.035 * uHover) * contourBias * edgeX * edgeY;
        vec3 wireColor = mix(vec3(0.06, 0.52, 0.88), vec3(0.22, 0.80, 0.98), uHover * 0.55);

        gl_FragColor = vec4(wireColor, clamp(opacity, 0.0, 0.16));
      }
    `,
    wireframe: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}
