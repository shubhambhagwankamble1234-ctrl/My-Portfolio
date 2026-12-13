import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createPortraitShaderMaterial,
  createWireframeShaderMaterial,
} from './hologramShaders';

export const AVATAR_PORTRAIT_PATH =
  '/assets/aistudio/Cyberpunk_Holographic_AI_Avatar_46afc40a.png';

const PORTRAIT_WIDTH = 2.1;
const PORTRAIT_HEIGHT = 2.8;

const _dummyObj = new THREE.Object3D();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(180, 248, 255, 0.92)');
    grad.addColorStop(0.4, 'rgba(34, 211, 238, 0.5)');
    grad.addColorStop(1, 'rgba(0, 140, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createProjectionGridTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;

    const radial = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.48);
    radial.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
    radial.addColorStop(0.45, 'rgba(14, 165, 233, 0.14)');
    radial.addColorStop(1, 'rgba(4, 8, 20, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(103, 232, 249, 0.35)';
    ctx.lineWidth = 1.5;
    for (const r of [64, 118, 172, 224]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 64, cy + Math.sin(a) * 64);
      ctx.lineTo(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEnergyWaveTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 64;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const vGrad = ctx.createLinearGradient(0, 0, 0, height);
    vGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    vGrad.addColorStop(0.42, 'rgba(56, 189, 248, 0.35)');
    vGrad.addColorStop(0.5, 'rgba(165, 243, 252, 0.95)');
    vGrad.addColorStop(0.58, 'rgba(56, 189, 248, 0.35)');
    vGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'destination-in';
    const hGrad = ctx.createLinearGradient(0, 0, width, 0);
    hGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    hGrad.addColorStop(0.2, 'rgba(255, 255, 255, 1)');
    hGrad.addColorStop(0.8, 'rgba(255, 255, 255, 1)');
    hGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface AvatarSceneCallbacks {
  onReady: () => void;
  onError: () => void;
  onContextLost: (lost: boolean) => void;
}

export class JarvisAvatarScene {
  private container: HTMLElement;
  private callbacks: AvatarSceneCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private resizeObserver: ResizeObserver;

  private headRigGroup = new THREE.Group();
  private hudRingsGroup = new THREE.Group();
  private emitterBaseGroup = new THREE.Group();

  private portraitMaterial: THREE.ShaderMaterial | null = null;
  private wireframeMaterial: THREE.ShaderMaterial | null = null;
  private particleTexture: THREE.CanvasTexture;
  private emitterTexture: THREE.CanvasTexture;
  private energyWaveTexture: THREE.CanvasTexture;

  private outerScanRing: THREE.Mesh | null = null;
  private innerScanRing: THREE.Mesh | null = null;
  private emitterDiscMesh: THREE.Mesh | null = null;
  private emitterRimMesh: THREE.Mesh | null = null;
  private tickInstanced: THREE.InstancedMesh | null = null;
  private energyWaveMesh: THREE.Mesh | null = null;
  private particlePoints: THREE.Points | null = null;
  private particleBasePos: Float32Array | null = null;
  private particleSeeds: Float32Array | null = null;

  private targetPointer = new THREE.Vector2(0, 0);
  private dampedPointer = new THREE.Vector2(0, 0);
  private targetHover = 0;
  private dampedHover = 0;
  private rawTransform = 0;

  // Natural blinking state
  private nextBlinkTime = 2.4;
  private blinkProgress = -1;
  private doubleBlinkQueued = false;

  private frameId = 0;
  private disposed = false;

  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, callbacks: AvatarSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x040814, 1);

    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040814);
    this.scene.fog = new THREE.FogExp2(0x040814, 0.085);

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    this.camera.position.set(0, 0.04, 4.65);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTexture;
    this.disposables.push(envTexture);
    pmremGenerator.dispose();

    this.particleTexture = createSoftParticleTexture();
    this.emitterTexture = createProjectionGridTexture();
    this.energyWaveTexture = createEnergyWaveTexture();
    this.disposables.push(
      this.particleTexture,
      this.emitterTexture,
      this.energyWaveTexture
    );

    this.setupLighting();
    this.buildEmitterPedestal();
    this.buildHudScanningRings();
    this.buildCircuitAccents();
    this.buildHolographicParticles();
    this.buildTransitionEnergyWave();
    this.loadPortraitRig();

    this.scene.add(this.headRigGroup);
    this.scene.add(this.hudRingsGroup);
    this.scene.add(this.emitterBaseGroup);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.tick();
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x050b1c, 1.0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0x7dd3fc, 1.6);
    keyLight.position.set(2.4, 2.8, 3.6);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x06b6d4, 1.8);
    rimLight.position.set(-2.6, 1.4, -2.2);
    this.scene.add(rimLight);

    const underGlow = new THREE.PointLight(0x0ea5e9, 2.0, 7);
    underGlow.position.set(0, -1.55, 0.65);
    this.scene.add(underGlow);
  }

  private buildEmitterPedestal() {
    this.emitterBaseGroup.position.set(0, -1.52, 0.08);

    const baseGeo = new THREE.CylinderGeometry(1.18, 1.32, 0.09, 48);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x071226,
      metalness: 0.88,
      roughness: 0.25,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    this.emitterBaseGroup.add(baseMesh);
    this.disposables.push(baseGeo, baseMat);

    const rimGeo = new THREE.TorusGeometry(1.12, 0.016, 16, 64);
    rimGeo.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.55,
    });
    this.emitterRimMesh = new THREE.Mesh(rimGeo, rimMat);
    this.emitterRimMesh.position.y = 0.05;
    this.emitterBaseGroup.add(this.emitterRimMesh);
    this.disposables.push(rimGeo, rimMat);

    const discGeo = new THREE.PlaneGeometry(2.5, 2.5);
    discGeo.rotateX(-Math.PI / 2);
    const discMat = new THREE.MeshBasicMaterial({
      map: this.emitterTexture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.emitterDiscMesh = new THREE.Mesh(discGeo, discMat);
    this.emitterDiscMesh.position.y = 0.058;
    this.emitterBaseGroup.add(this.emitterDiscMesh);
    this.disposables.push(discGeo, discMat);
  }

  private buildHudScanningRings() {
    this.hudRingsGroup.position.set(0, 0.08, -0.22);

    const outerGeo = new THREE.RingGeometry(1.48, 1.508, 96);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.outerScanRing = new THREE.Mesh(outerGeo, outerMat);
    this.hudRingsGroup.add(this.outerScanRing);
    this.disposables.push(outerGeo, outerMat);

    const innerGeo = new THREE.RingGeometry(1.33, 1.345, 64, 1, 0, Math.PI * 1.45);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.innerScanRing = new THREE.Mesh(innerGeo, innerMat);
    this.hudRingsGroup.add(this.innerScanRing);
    this.disposables.push(innerGeo, innerMat);

    const tickCount = 36;
    const tickGeo = new THREE.BoxGeometry(0.012, 0.065, 0.01);
    const tickMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
    });
    this.tickInstanced = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    const radius = 1.57;
    for (let i = 0; i < tickCount; i++) {
      const angle = (i / tickCount) * Math.PI * 2;
      _dummyObj.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      _dummyObj.rotation.set(0, 0, angle + Math.PI / 2);
      const scaleY = i % 3 === 0 ? 1.35 : 0.7;
      _dummyObj.scale.set(1, scaleY, 1);
      _dummyObj.updateMatrix();
      this.tickInstanced.setMatrixAt(i, _dummyObj.matrix);
    }
    this.tickInstanced.instanceMatrix.needsUpdate = true;
    this.tickInstanced.computeBoundingSphere();
    this.hudRingsGroup.add(this.tickInstanced);
    this.disposables.push(tickGeo, tickMat);
  }

  private buildCircuitAccents() {
    const circuitMat = new THREE.LineBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.28,
    });
    this.disposables.push(circuitMat);

    const buildTrace = (points: THREE.Vector3[]) => {
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const line = new THREE.Line(geo, circuitMat);
      this.hudRingsGroup.add(line);
      this.disposables.push(geo);
    };

    buildTrace([
      new THREE.Vector3(-1.68, 0.85, -0.05),
      new THREE.Vector3(-1.42, 0.85, -0.05),
      new THREE.Vector3(-1.26, 0.68, -0.05),
      new THREE.Vector3(-1.26, -0.58, -0.05),
      new THREE.Vector3(-1.46, -0.78, -0.05),
    ]);
    buildTrace([
      new THREE.Vector3(1.68, 0.85, -0.05),
      new THREE.Vector3(1.42, 0.85, -0.05),
      new THREE.Vector3(1.26, 0.68, -0.05),
      new THREE.Vector3(1.26, -0.58, -0.05),
      new THREE.Vector3(1.46, -0.78, -0.05),
    ]);
  }

  private buildHolographicParticles() {
    const count = 210;
    const positions = new Float32Array(count * 3);
    this.particleBasePos = new Float32Array(count * 3);
    this.particleSeeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = i < 140 ? 0.95 + Math.random() * 1.45 : 0.25 + Math.random() * 0.85;
      const x = Math.cos(angle) * radius;
      const y = (Math.random() - 0.5) * 3.0;
      const z = (Math.random() - 0.5) * 1.3 - 0.2;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      this.particleBasePos[i * 3] = x;
      this.particleBasePos[i * 3 + 1] = y;
      this.particleBasePos[i * 3 + 2] = z;
      this.particleSeeds[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      map: this.particleTexture,
      color: 0x38bdf8,
      size: 0.068,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.particlePoints = new THREE.Points(geo, mat);
    this.scene.add(this.particlePoints);
    this.disposables.push(geo, mat);
  }

  private buildTransitionEnergyWave() {
    const waveGeo = new THREE.PlaneGeometry(PORTRAIT_WIDTH * 1.25, 0.34);
    const waveMat = new THREE.MeshBasicMaterial({
      map: this.energyWaveTexture,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.energyWaveMesh = new THREE.Mesh(waveGeo, waveMat);
    this.energyWaveMesh.position.set(0, -1.4, 0.28);
    this.headRigGroup.add(this.energyWaveMesh);
    this.disposables.push(waveGeo, waveMat);
  }

  private loadPortraitRig() {
    const loader = new THREE.TextureLoader();
    loader.load(
      AVATAR_PORTRAIT_PATH,
      (texture) => {
        if (this.disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        this.disposables.push(texture);

        const portraitGeo = new THREE.PlaneGeometry(
          PORTRAIT_WIDTH,
          PORTRAIT_HEIGHT,
          96,
          128
        );
        this.portraitMaterial = createPortraitShaderMaterial(texture);
        const portraitMesh = new THREE.Mesh(portraitGeo, this.portraitMaterial);
        this.headRigGroup.add(portraitMesh);
        this.disposables.push(portraitGeo, this.portraitMaterial);

        const wireGeo = new THREE.PlaneGeometry(PORTRAIT_WIDTH, PORTRAIT_HEIGHT, 32, 42);
        this.wireframeMaterial = createWireframeShaderMaterial();
        const wireMesh = new THREE.Mesh(wireGeo, this.wireframeMaterial);
        this.headRigGroup.add(wireMesh);
        this.disposables.push(wireGeo, this.wireframeMaterial);

        this.headRigGroup.position.set(0, -0.02, 0);
        this.callbacks.onReady();
      },
      undefined,
      () => {
        if (!this.disposed) {
          this.callbacks.onError();
        }
      }
    );
  }

  public setPointerNormalized(nx: number, ny: number) {
    this.targetPointer.set(
      THREE.MathUtils.clamp(nx, -1, 1),
      THREE.MathUtils.clamp(ny, -1, 1)
    );
  }

  public setHovered(hovered: boolean) {
    this.targetHover = hovered ? 1 : 0;
    if (!hovered) {
      this.targetPointer.set(0, 0);
    }
  }

  private updateBlink(elapsed: number, delta: number): number {
    if (this.blinkProgress < 0 && elapsed >= this.nextBlinkTime) {
      this.blinkProgress = 0;
      if (!this.doubleBlinkQueued && Math.random() < 0.18) {
        this.doubleBlinkQueued = true;
      }
    }

    if (this.blinkProgress >= 0) {
      this.blinkProgress += delta / 0.24;
      if (this.blinkProgress >= 1) {
        this.blinkProgress = -1;
        if (this.doubleBlinkQueued) {
          this.doubleBlinkQueued = false;
          this.nextBlinkTime = elapsed + 0.18;
        } else {
          this.nextBlinkTime = elapsed + 2.8 + Math.random() * 3.2;
        }
        return 0;
      }
      const t = this.blinkProgress;
      const closure =
        t < 0.42 ? t / 0.42 : Math.max(0, 1 - (t - 0.42) / 0.58);
      return closure * closure * (3 - 2 * closure);
    }
    return 0;
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();

    const pointerLambda = this.targetHover > 0.5 ? 5.2 : 3.2;
    this.dampedPointer.x = THREE.MathUtils.damp(
      this.dampedPointer.x,
      this.targetPointer.x,
      pointerLambda,
      delta
    );
    this.dampedPointer.y = THREE.MathUtils.damp(
      this.dampedPointer.y,
      this.targetPointer.y,
      pointerLambda,
      delta
    );

    const hoverLambda = this.targetHover > 0.5 ? 5.4 : 2.8;
    this.dampedHover = THREE.MathUtils.damp(
      this.dampedHover,
      this.targetHover,
      hoverLambda,
      delta
    );

    // Deterministic 3-step cinematic transformation timeline (0 -> 1 enter, 1 -> 0 leave)
    if (this.targetHover > 0.5) {
      this.rawTransform = Math.min(1, this.rawTransform + delta / 0.92);
    } else {
      this.rawTransform = Math.max(0, this.rawTransform - delta / 0.88);
    }

    const dissolve = smoothstep(0.14, 0.72, this.rawTransform);
    const energyPhase = THREE.MathUtils.clamp((this.rawTransform - 0.08) / 0.72, 0, 1);
    const transitionEnergy = Math.sin(energyPhase * Math.PI);

    const blinkValue = this.updateBlink(elapsed, delta);

    // Subtle floating + natural idle micro-motion + gentle cursor head tracking
    const idleFloatY = Math.sin(elapsed * 1.25) * 0.028;
    const idleSwayY = Math.sin(elapsed * 0.65) * 0.015;
    const idleNodX = Math.cos(elapsed * 0.85) * 0.008;

    this.headRigGroup.position.y = -0.02 + idleFloatY;
    this.headRigGroup.rotation.y = this.dampedPointer.x * 0.085 + idleSwayY;
    this.headRigGroup.rotation.x = -this.dampedPointer.y * 0.05 + idleNodX;
    this.headRigGroup.rotation.z = 0;

    if (this.portraitMaterial) {
      const u = this.portraitMaterial.uniforms;
      u.uTime.value = elapsed;
      u.uHover.value = this.dampedHover;
      u.uBlink.value = blinkValue;
      u.uDissolve.value = dissolve;
      u.uTransitionEnergy.value = transitionEnergy;
      u.uEyeLook.value.copy(this.dampedPointer);
    }

    if (this.wireframeMaterial) {
      const w = this.wireframeMaterial.uniforms;
      w.uTime.value = elapsed;
      w.uHover.value = this.dampedHover;
      w.uDissolve.value = dissolve;
      w.uTransitionEnergy.value = transitionEnergy;
    }

    if (this.energyWaveMesh) {
      const waveMat = this.energyWaveMesh.material as THREE.MeshBasicMaterial;
      waveMat.opacity = transitionEnergy * 0.52;
      this.energyWaveMesh.position.y = THREE.MathUtils.lerp(-1.45, 1.45, dissolve);
    }

    const ringSpeed = 0.22 + this.dampedHover * 0.45 + transitionEnergy * 0.9;
    if (this.outerScanRing) {
      this.outerScanRing.rotation.z += delta * ringSpeed * 0.45;
      (this.outerScanRing.material as THREE.MeshBasicMaterial).opacity =
        0.20 + 0.20 * this.dampedHover + 0.16 * transitionEnergy;
    }
    if (this.innerScanRing) {
      this.innerScanRing.rotation.z -= delta * ringSpeed * 0.75;
      (this.innerScanRing.material as THREE.MeshBasicMaterial).opacity =
        0.26 + 0.24 * this.dampedHover + 0.16 * transitionEnergy;
    }
    if (this.tickInstanced) {
      this.tickInstanced.rotation.z += delta * ringSpeed * 0.25;
      (this.tickInstanced.material as THREE.MeshBasicMaterial).opacity =
        0.32 + 0.28 * this.dampedHover;
    }
    if (this.emitterRimMesh) {
      (this.emitterRimMesh.material as THREE.MeshBasicMaterial).opacity =
        0.52 + 0.28 * this.dampedHover + 0.16 * transitionEnergy;
    }
    if (this.emitterDiscMesh) {
      (this.emitterDiscMesh.material as THREE.MeshBasicMaterial).opacity =
        0.65 + 0.22 * this.dampedHover;
    }

    if (this.particlePoints && this.particleBasePos && this.particleSeeds) {
      this.particlePoints.rotation.y = elapsed * (0.045 + transitionEnergy * 0.08);
      const pMat = this.particlePoints.material as THREE.PointsMaterial;
      pMat.opacity = 0.52 + transitionEnergy * 0.40 + this.dampedHover * 0.10;
      pMat.size = 0.065 + transitionEnergy * 0.025;

      const posAttr = this.particlePoints.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = this.particleBasePos[i * 3];
        const by = this.particleBasePos[i * 3 + 1];
        const bz = this.particleBasePos[i * 3 + 2];
        const seed = this.particleSeeds[i];

        const floatY = Math.sin(elapsed * 0.75 + seed) * 0.05;
        const burstLift = transitionEnergy * (0.28 + 0.18 * Math.sin(seed * 3.0));
        const radialSpread = 1.0 + transitionEnergy * 0.22;

        posAttr.setXYZ(
          i,
          bx * radialSpread + Math.cos(elapsed + seed) * transitionEnergy * 0.06,
          by + floatY + burstLift,
          bz + Math.sin(elapsed + seed) * transitionEnergy * 0.08
        );
      }
      posAttr.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost(false);
    this.tick();
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables = [];

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
