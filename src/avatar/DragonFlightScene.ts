import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createMechanicalDragonRig,
  MechanicalDragonRig,
} from './MechanicalDragonMesh';

export interface AnchorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DragonFlightCallbacks {
  onFlightComplete: () => void;
  onPortalPulse?: (phase: 'emerge' | 'reenter') => void;
}

const CAMERA_DISTANCE = 10;
const CAMERA_FOV = 40;
const FLIGHT_DURATION_SEC = 5.4;

// Pre-allocated math helpers for zero GC in render loop
const _tan = new THREE.Vector3();
const _prevTan = new THREE.Vector3();
const _curveDiff = new THREE.Vector3();
const _upHint = new THREE.Vector3();
const _side = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();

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

function createWakeParticleTexture(): THREE.CanvasTexture {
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
    grad.addColorStop(0, 'rgba(180, 250, 255, 0.95)');
    grad.addColorStop(0.35, 'rgba(34, 211, 238, 0.55)');
    grad.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class DragonFlightScene {
  private container: HTMLElement;
  private callbacks: DragonFlightCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private resizeObserver: ResizeObserver;
  private clock = new THREE.Clock();

  private dragon: MechanicalDragonRig;
  private wakePoints: THREE.Points;
  private wakeTexture: THREE.CanvasTexture;
  private wakeOffsets: Float32Array;

  private activeCurve: THREE.CatmullRomCurve3 | null = null;
  private isPlaying = false;
  private flightElapsed = 0;
  private reenterSignaled = false;
  private dragonScale = 1;
  private segmentGapU = 0.012;

  private frameId = 0;
  private disposed = false;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, callbacks: DragonFlightCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(window.innerWidth, 320);
    const height = Math.max(window.innerHeight, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x000000, 0);

    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.pointerEvents = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      CAMERA_FOV,
      width / height,
      0.1,
      50
    );
    this.camera.position.set(0, 0, CAMERA_DISTANCE);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTexture;
    this.disposables.push(envTexture);
    pmremGenerator.dispose();

    this.setupLighting();

    const maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.dragon = createMechanicalDragonRig(maxAnisotropy);
    this.dragon.root.visible = false;
    this.scene.add(this.dragon.root);

    // Lightweight cyan holographic wake particles trailing the spine
    this.wakeTexture = createWakeParticleTexture();
    const wakeCount = 48;
    const wakePositions = new Float32Array(wakeCount * 3);
    this.wakeOffsets = new Float32Array(wakeCount * 3);
    for (let i = 0; i < wakeCount; i++) {
      this.wakeOffsets[i * 3] = (Math.random() - 0.5) * 0.28;
      this.wakeOffsets[i * 3 + 1] = (Math.random() - 0.5) * 0.28;
      this.wakeOffsets[i * 3 + 2] = (Math.random() - 0.5) * 0.24;
    }
    const wakeGeo = new THREE.BufferGeometry();
    wakeGeo.setAttribute('position', new THREE.BufferAttribute(wakePositions, 3));
    const wakeMat = new THREE.PointsMaterial({
      map: this.wakeTexture,
      color: 0x38bdf8,
      size: 0.14,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.wakePoints = new THREE.Points(wakeGeo, wakeMat);
    this.wakePoints.visible = false;
    this.wakePoints.frustumCulled = false;
    this.scene.add(this.wakePoints);
    this.disposables.push(this.wakeTexture, wakeGeo, wakeMat);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(document.documentElement);

    if (!this.isSoftwareGl) {
      this.dragon.root.visible = true;
      this.renderer.compile(this.scene, this.camera);
      this.dragon.root.visible = false;
    }
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0x7dd3fc, 0x081b33, 1.35);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.2);
    keyLight.position.set(4, 6, 7);
    this.scene.add(keyLight);

    const cyanRim = new THREE.DirectionalLight(0x22d3ee, 2.1);
    cyanRim.position.set(-5, -2, 3);
    this.scene.add(cyanRim);
  }

  private worldAtViewport(nx: number, ny: number, z: number): THREE.Vector3 {
    const dist = CAMERA_DISTANCE - z;
    const halfH = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2)) * dist;
    const halfW = halfH * this.camera.aspect;
    const xNdc = nx * 2 - 1;
    const yNdc = 1 - ny * 2;
    return new THREE.Vector3(xNdc * halfW, yNdc * halfH, z);
  }

  private buildFlightCurve(anchor: AnchorRect): THREE.CatmullRomCurve3 {
    const vw = Math.max(window.innerWidth, 320);
    const vh = Math.max(window.innerHeight, 320);

    // Origin sits behind the JARVIS character's upper torso / tentacle anchor
    const ax = THREE.MathUtils.clamp((anchor.left + anchor.width * 0.48) / vw, 0.25, 0.85);
    const ay = THREE.MathUtils.clamp((anchor.top + anchor.height * 0.44) / vh, 0.22, 0.82);

    const leftEdge = vw < 640 ? 0.11 : 0.13;
    const rightTurnX = vw < 640 ? 0.78 : Math.min(0.84, Math.max(0.62, ax - 0.03));
    const upperPeakY = Math.max(0.08, ay - 0.36);

    const waypoints: THREE.Vector3[] = [
      // START: inside and behind the original JARVIS image
      this.worldAtViewport(ax, ay - 0.02, -2.3),
      // Emerge forward out of the screen from behind character
      this.worldAtViewport(ax - 0.05, ay + 0.01, 0.45),

      // MOVEMENT 1: Emerge & travel toward the LEFT side of the screen
      this.worldAtViewport(Math.max(leftEdge + 0.04, ax - 0.24), Math.min(0.82, ay + 0.06), 1.65),
      this.worldAtViewport(leftEdge, Math.min(0.84, ay + 0.07), 2.0),

      // MOVEMENT 2: Smoothly curve UPWARD
      this.worldAtViewport(leftEdge - 0.01, Math.max(0.24, ay - 0.12), 2.05),

      // MOVEMENT 3: Smooth RIGHT turn
      this.worldAtViewport(leftEdge + 0.08, Math.max(0.16, ay - 0.23), 1.95),
      this.worldAtViewport(rightTurnX, Math.max(0.17, ay - 0.21), 1.8),

      // MOVEMENT 4: Continue moving UPWARD
      this.worldAtViewport(Math.min(0.87, rightTurnX + 0.05), Math.max(0.11, ay - 0.32), 1.55),

      // MOVEMENT 5: Another smooth turn toward the LEFT
      this.worldAtViewport(Math.max(0.46, rightTurnX - 0.12), upperPeakY, 1.4),
      this.worldAtViewport(0.24, Math.max(0.10, upperPeakY + 0.03), 1.75),

      // MOVEMENT 6: Gradually curve DOWNWARD
      this.worldAtViewport(0.17, Math.max(0.18, ay - 0.19), 1.95),
      this.worldAtViewport(0.32, Math.min(0.80, ay + 0.02), 1.55),

      // FINAL MOVEMENT: Return toward original JARVIS image and disappear back inside
      this.worldAtViewport(Math.max(0.20, ax - 0.14), ay + 0.02, 0.75),
      this.worldAtViewport(ax - 0.02, ay - 0.01, -0.4),
      this.worldAtViewport(ax, ay - 0.02, -2.3),
    ];

    return new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.5);
  }

  public playOnce(anchor: AnchorRect) {
    if (this.disposed || this.isPlaying) return;

    this.handleResize();
    this.activeCurve = this.buildFlightCurve(anchor);

    const curveLength = Math.max(this.activeCurve.getLength(), 1);
    const aspect = this.camera.aspect;
    this.dragonScale = aspect < 0.75 ? 0.68 : aspect < 1.1 ? 0.85 : 1.0;

    // Space segments naturally along arc length
    const targetSegmentWorldGap = 0.145 * this.dragonScale;
    this.segmentGapU = targetSegmentWorldGap / curveLength;

    this.flightElapsed = 0;
    this.reenterSignaled = false;
    this.isPlaying = true;
    this.dragon.root.visible = true;
    this.wakePoints.visible = true;

    this.clock.getDelta();
    this.callbacks.onPortalPulse?.('emerge');
    this.tick();
  }

  private orientSegmentOnCurve(
    obj: THREE.Object3D,
    u: number,
    scaleMultiplier: number,
    serpentinePhase: number,
    undulationAmp: number
  ) {
    if (!this.activeCurve) return;

    const clampedU = THREE.MathUtils.clamp(u, 0.001, 0.999);
    this.activeCurve.getPointAt(clampedU, _pos);
    this.activeCurve.getTangentAt(clampedU, _tan);

    const prevU = Math.max(0.0005, clampedU - 0.012);
    this.activeCurve.getTangentAt(prevU, _prevTan);
    _curveDiff.subVectors(_tan, _prevTan);

    // Stabilized dorsal up-hint blended with natural centripetal banking
    _upHint.set(0, 0.62, 0.78).addScaledVector(_curveDiff, 3.2);
    if (_upHint.lengthSq() < 0.001) {
      _upHint.set(0, 0, 1);
    } else {
      _upHint.normalize();
    }

    if (Math.abs(_tan.dot(_upHint)) > 0.96) {
      _upHint.set(0.35, 0, 0.94).normalize();
    }

    _side.crossVectors(_upHint, _tan).normalize();
    _normal.crossVectors(_tan, _side).normalize();

    // Add organic serpentine side-to-side curvature along spine
    const lateralWave = Math.sin(serpentinePhase) * undulationAmp * this.dragonScale;
    const verticalWave = Math.cos(serpentinePhase * 0.7) * undulationAmp * 0.35 * this.dragonScale;
    _pos.addScaledVector(_side, lateralWave);
    _pos.addScaledVector(_normal, verticalWave);

    obj.position.copy(_pos);
    _mat4.makeBasis(_side, _normal, _tan);
    obj.quaternion.setFromRotationMatrix(_mat4);
    obj.scale.setScalar(this.dragonScale * scaleMultiplier);
  }

  private tick = () => {
    if (this.disposed || !this.isPlaying || !this.activeCurve) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.flightElapsed += delta;

    const bodySpanU = this.dragon.segmentCount * this.segmentGapU;
    const totalProgress = this.flightElapsed / FLIGHT_DURATION_SEC;

    if (totalProgress >= 1) {
      this.finishFlight();
      return;
    }

    // Smooth ease so emergence & return feel organic, with fluid sweep across turns
    const easedT =
      totalProgress < 0.5
        ? 2 * totalProgress * totalProgress
        : 1 - Math.pow(-2 * totalProgress + 2, 2) / 2;
    const blendedT = THREE.MathUtils.lerp(totalProgress, easedT, 0.32);

    // Head travels from 0 to (1 + bodySpanU) so the entire tail finishes entering inside image
    const headU = blendedT * (1 + bodySpanU);

    if (!this.reenterSignaled && headU > 0.92) {
      this.reenterSignaled = true;
      this.callbacks.onPortalPulse?.('reenter');
    }

    // Head placement & emergence/re-entry portal scaling
    if (headU >= 0 && headU <= 1) {
      this.dragon.headGroup.visible = true;
      const headEmerge = smoothstep(0.0, 0.055, headU);
      const headReenter = 1 - smoothstep(0.945, 1.0, headU);
      const headScale = 0.25 + 0.75 * Math.min(headEmerge, headReenter);

      this.orientSegmentOnCurve(
        this.dragon.headGroup,
        headU,
        headScale,
        this.flightElapsed * 7.2,
        0.045
      );
    } else {
      this.dragon.headGroup.visible = false;
    }

    // Articulated body segments follow head along exact curve with delayed wave
    const wakeAttr = this.wakePoints.geometry.getAttribute(
      'position'
    ) as THREE.BufferAttribute;

    for (let i = 0; i < this.dragon.segments.length; i++) {
      const seg = this.dragon.segments[i];
      const segU = headU - (i + 1) * this.segmentGapU;

      if (segU < 0 || segU > 1) {
        seg.group.visible = false;
        continue;
      }

      seg.group.visible = true;
      const emergeScale = smoothstep(0.0, 0.055, segU);
      const reenterScale = 1 - smoothstep(0.945, 1.0, segU);
      const portalScale = 0.25 + 0.75 * Math.min(emergeScale, reenterScale);

      // Gentle increasing whip undulation toward the tail
      const waveAmp = 0.045 + (i / this.dragon.segmentCount) * 0.075;
      const midFlightMask = smoothstep(0.04, 0.14, segU) * (1 - smoothstep(0.86, 0.96, segU));

      this.orientSegmentOnCurve(
        seg.group,
        segU,
        portalScale,
        this.flightElapsed * 7.2 - (i + 1) * 0.42,
        waveAmp * midFlightMask
      );

      // Position glowing cyan wake particles near active segments
      if (i < wakeAttr.count) {
        wakeAttr.setXYZ(
          i,
          seg.group.position.x + this.wakeOffsets[i * 3] * this.dragonScale,
          seg.group.position.y + this.wakeOffsets[i * 3 + 1] * this.dragonScale,
          seg.group.position.z + this.wakeOffsets[i * 3 + 2] * this.dragonScale
        );
      }
    }

    // Fill remaining wake particles along active spine tail
    for (let k = this.dragon.segments.length; k < wakeAttr.count; k++) {
      const sampleU = THREE.MathUtils.clamp(headU - (k * 0.55) * this.segmentGapU, 0.001, 0.999);
      this.activeCurve.getPointAt(sampleU, _pos);
      wakeAttr.setXYZ(
        k,
        _pos.x + this.wakeOffsets[k * 3] * 1.4,
        _pos.y + this.wakeOffsets[k * 3 + 1] * 1.4,
        _pos.z + this.wakeOffsets[k * 3 + 2] * 1.4
      );
    }
    wakeAttr.needsUpdate = true;

    const wakeOpacity =
      smoothstep(0.02, 0.14, totalProgress) * (1 - smoothstep(0.84, 0.98, totalProgress));
    (this.wakePoints.material as THREE.PointsMaterial).opacity = wakeOpacity * 0.65;

    // Fade entire rig smoothly at very start and tail tip re-entry
    const overallAlpha =
      smoothstep(0.0, 0.06, totalProgress) * (1 - smoothstep(0.92, 1.0, totalProgress));
    this.dragon.setVisibilityOpacity(overallAlpha);
    this.dragon.updateArticulation(this.flightElapsed, Math.sin(this.flightElapsed * 3.2));

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private finishFlight() {
    this.isPlaying = false;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.dragon.root.visible = false;
    this.wakePoints.visible = false;
    this.renderer.clear();
    this.callbacks.onFlightComplete();
  }

  private afterDraw(cb: () => void) {
    if (this.disposed || !this.isPlaying) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed || !this.isPlaying) {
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
    const width = Math.max(window.innerWidth, 320);
    const height = Math.max(window.innerHeight, 320);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.isPlaying = false;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.callbacks.onFlightComplete();
  };

  private handleContextRestored = () => {
    this.renderer.clear();
  };

  public dispose() {
    this.disposed = true;
    this.isPlaying = false;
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

    this.dragon.dispose();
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
