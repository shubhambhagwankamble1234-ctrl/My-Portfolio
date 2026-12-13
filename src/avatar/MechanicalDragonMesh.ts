import * as THREE from 'three';

export interface DragonSegmentData {
  group: THREE.Group;
  taper: number;
  isLimbSegment: boolean;
  leftArm?: THREE.Group;
  rightArm?: THREE.Group;
}

export interface MechanicalDragonRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  lowerJawGroup: THREE.Group;
  segments: DragonSegmentData[];
  segmentCount: number;
  setVisibilityOpacity: (opacity: number) => void;
  updateArticulation: (elapsed: number, curveBank: number) => void;
  dispose: () => void;
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#9ac6e8';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const shade = 148 + Math.sin(y * 0.7) * 14 + (Math.random() - 0.5) * 18;
      ctx.fillStyle = `rgb(${Math.round(shade * 0.72)}, ${Math.round(
        shade * 0.88
      )}, ${Math.min(255, Math.round(shade * 1.06))})`;
      ctx.fillRect(0, y, size, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createDragonHeadGeometry(): {
  cranium: THREE.ExtrudeGeometry;
  horn: THREE.ExtrudeGeometry;
  jaw: THREE.ExtrudeGeometry;
} {
  // Aerodynamic angular dragon skull profile
  const skullShape = new THREE.Shape();
  skullShape.moveTo(-0.22, -0.05);
  skullShape.lineTo(0.06, -0.07);
  skullShape.lineTo(0.28, -0.02);
  skullShape.lineTo(0.36, 0.04);
  skullShape.lineTo(0.14, 0.14);
  skullShape.lineTo(-0.14, 0.15);
  skullShape.lineTo(-0.26, 0.06);
  skullShape.closePath();

  const cranium = new THREE.ExtrudeGeometry(skullShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.028,
    bevelSegments: 2,
  });
  cranium.translate(0, 0, -0.1);
  // Rotate so +Z is forward snout, +Y is dorsal crest
  cranium.rotateY(-Math.PI / 2);

  // Swept metallic crest horn
  const hornShape = new THREE.Shape();
  hornShape.moveTo(0, 0);
  hornShape.lineTo(-0.28, 0.15);
  hornShape.lineTo(-0.34, 0.18);
  hornShape.lineTo(-0.16, 0.03);
  hornShape.lineTo(0.04, -0.02);
  hornShape.closePath();

  const horn = new THREE.ExtrudeGeometry(hornShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  horn.translate(0, 0, -0.0125);
  horn.rotateY(-Math.PI / 2);

  // Articulated lower jaw
  const jawShape = new THREE.Shape();
  jawShape.moveTo(-0.14, 0);
  jawShape.lineTo(0.26, -0.01);
  jawShape.lineTo(0.30, 0.03);
  jawShape.lineTo(0.06, 0.045);
  jawShape.lineTo(-0.14, 0.03);
  jawShape.closePath();

  const jaw = new THREE.ExtrudeGeometry(jawShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  jaw.translate(0, 0, -0.065);
  jaw.rotateY(-Math.PI / 2);

  return { cranium, horn, jaw };
}

function createDorsalFinGeometry(): THREE.ExtrudeGeometry {
  const fin = new THREE.Shape();
  fin.moveTo(-0.08, 0);
  fin.lineTo(-0.19, 0.16);
  fin.lineTo(-0.09, 0.17);
  fin.lineTo(0.05, 0.03);
  fin.lineTo(0.05, 0);
  fin.closePath();

  const geo = new THREE.ExtrudeGeometry(fin, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.012);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

export function createMechanicalDragonRig(
  anisotropy = 4
): MechanicalDragonRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const metalTex = createBrushedMetalTexture();
  metalTex.anisotropy = anisotropy;
  disposables.push(metalTex);

  // Silver-blue metallic exoskeleton with subtle cyan Fresnel rim glow
  const armorMaterial = new THREE.MeshPhysicalMaterial({
    map: metalTex,
    color: 0xaad4f5,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
    emissive: 0x083358,
    emissiveIntensity: 0.34,
    transparent: true,
    opacity: 1,
  });

  armorMaterial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      vec3 fresnelViewDir = normalize(vViewPosition);
      float rimFactor = pow(1.0 - clamp(abs(dot(normal, fresnelViewDir)), 0.0, 1.0), 2.4);
      totalEmissiveRadiance += vec3(0.14, 0.78, 1.0) * rimFactor * 0.95;
      `
    );
  };

  const jointMaterial = new THREE.MeshStandardMaterial({
    color: 0x182b46,
    metalness: 0.92,
    roughness: 0.36,
    emissive: 0x041e38,
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 1,
  });

  const cyanGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.92,
  });

  disposables.push(armorMaterial, jointMaterial, cyanGlowMaterial);

  // 1. Sculpted Mechanical Dragon Head (leads the spine)
  const headGroup = new THREE.Group();
  const { cranium, horn, jaw } = createDragonHeadGeometry();
  const fangGeo = new THREE.ConeGeometry(0.016, 0.075, 6);
  const eyeGeo = new THREE.OctahedronGeometry(0.026, 0);
  const neckCollarGeo = new THREE.TorusGeometry(0.12, 0.024, 10, 16);
  disposables.push(cranium, horn, jaw, fangGeo, eyeGeo, neckCollarGeo);

  const skullMesh = new THREE.Mesh(cranium, armorMaterial);
  skullMesh.position.set(0, 0.02, 0.02);
  headGroup.add(skullMesh);

  // Swept horns
  for (const side of [-1, 1]) {
    const hornMesh = new THREE.Mesh(horn, armorMaterial);
    hornMesh.position.set(side * 0.095, 0.11, -0.05);
    hornMesh.rotation.z = -side * 0.28;
    hornMesh.rotation.y = side * 0.16;
    headGroup.add(hornMesh);

    // Glowing cyan optic sensor eyes
    const eyeMesh = new THREE.Mesh(eyeGeo, cyanGlowMaterial);
    eyeMesh.position.set(side * 0.088, 0.065, 0.14);
    eyeMesh.scale.set(0.8, 0.55, 1.45);
    headGroup.add(eyeMesh);

    // Upper metallic fangs
    const upperFang = new THREE.Mesh(fangGeo, armorMaterial);
    upperFang.position.set(side * 0.052, -0.04, 0.26);
    upperFang.rotation.x = Math.PI * 0.92;
    headGroup.add(upperFang);
  }

  // Cyan dorsal brow ridge conduit
  const browGlowGeo = new THREE.BoxGeometry(0.022, 0.018, 0.28);
  disposables.push(browGlowGeo);
  const browGlow = new THREE.Mesh(browGlowGeo, cyanGlowMaterial);
  browGlow.position.set(0, 0.165, 0.02);
  headGroup.add(browGlow);

  // Articulated lower jaw
  const lowerJawGroup = new THREE.Group();
  lowerJawGroup.position.set(0, -0.04, -0.06);
  const jawMesh = new THREE.Mesh(jaw, armorMaterial);
  jawMesh.position.set(0, -0.02, 0.08);
  lowerJawGroup.add(jawMesh);

  for (const side of [-1, 1]) {
    const lowerFang = new THREE.Mesh(fangGeo, armorMaterial);
    lowerFang.position.set(side * 0.04, 0.02, 0.26);
    lowerFang.rotation.x = 0.22;
    lowerFang.scale.setScalar(0.82);
    lowerJawGroup.add(lowerFang);
  }
  headGroup.add(lowerJawGroup);

  const neckCollar = new THREE.Mesh(neckCollarGeo, jointMaterial);
  neckCollar.position.set(0, 0, -0.18);
  headGroup.add(neckCollar);

  root.add(headGroup);

  // 2. Shared Geometries for 32 Articulated Vertebra Body Segments
  const segmentCount = 32;
  const ringArmorGeo = new THREE.CylinderGeometry(0.14, 0.155, 0.115, 8);
  ringArmorGeo.rotateX(Math.PI / 2);

  const jointSphereGeo = new THREE.SphereGeometry(0.095, 12, 10);
  const glowRingGeo = new THREE.TorusGeometry(0.115, 0.011, 8, 16);
  const dorsalFinGeo = createDorsalFinGeometry();
  const ribSpurGeo = new THREE.ConeGeometry(0.028, 0.15, 5);
  const tailBladeGeo = createDorsalFinGeometry();
  tailBladeGeo.scale(1.2, 1.55, 1.6);

  // Clawed robotic forelimb geometries (inspired by the skeletal clawed arms in the reference)
  const limbUpperGeo = new THREE.CylinderGeometry(0.024, 0.02, 0.22, 6);
  limbUpperGeo.translate(0, -0.11, 0);
  const limbForeGeo = new THREE.CylinderGeometry(0.019, 0.015, 0.20, 6);
  limbForeGeo.translate(0, -0.10, 0);
  const clawTalonGeo = new THREE.ConeGeometry(0.012, 0.095, 5);
  clawTalonGeo.translate(0, -0.045, 0);

  disposables.push(
    ringArmorGeo,
    jointSphereGeo,
    glowRingGeo,
    dorsalFinGeo,
    ribSpurGeo,
    tailBladeGeo,
    limbUpperGeo,
    limbForeGeo,
    clawTalonGeo
  );

  const segments: DragonSegmentData[] = [];

  for (let i = 0; i < segmentCount; i++) {
    const t = i / (segmentCount - 1);
    // Slightly thicker neck/chest arch around t = 0.15, tapering into sleek armored tail
    const taper =
      t < 0.18
        ? 0.96 + Math.sin((t / 0.18) * Math.PI) * 0.18
        : Math.max(0.24, 1.04 - Math.pow((t - 0.18) / 0.82, 1.05) * 0.8);

    const segGroup = new THREE.Group();

    const bodyWrapper = new THREE.Group();
    bodyWrapper.scale.setScalar(taper);
    segGroup.add(bodyWrapper);

    // Metallic segmented collar
    const armorMesh = new THREE.Mesh(ringArmorGeo, armorMaterial);
    bodyWrapper.add(armorMesh);

    // Recessed mechanical ball joint behind vertebra
    const jointMesh = new THREE.Mesh(jointSphereGeo, jointMaterial);
    jointMesh.position.set(0, 0, -0.085);
    bodyWrapper.add(jointMesh);

    // Subtle cyan energy conduit ring
    const conduit = new THREE.Mesh(glowRingGeo, cyanGlowMaterial);
    conduit.position.set(0, 0, 0.055);
    bodyWrapper.add(conduit);

    // Dorsal spine fin jutting upward & backward
    const finMesh = new THREE.Mesh(dorsalFinGeo, armorMaterial);
    finMesh.position.set(0, 0.125, -0.01);
    bodyWrapper.add(finMesh);

    // Twin lateral skeletal/metallic rib spurs (gives iconic spiky dragon-tentacle silhouette)
    for (const side of [-1, 1]) {
      const spur = new THREE.Mesh(ribSpurGeo, armorMaterial);
      spur.position.set(side * 0.16, 0.02, -0.02);
      spur.rotation.z = -side * 1.18;
      spur.rotation.x = -0.38;
      bodyWrapper.add(spur);
    }

    // Tail tip cybernetic blade on last segment
    if (i === segmentCount - 1) {
      const tailTip = new THREE.Mesh(tailBladeGeo, armorMaterial);
      tailTip.position.set(0, 0.04, -0.12);
      tailTip.rotation.x = -0.45;
      bodyWrapper.add(tailTip);
    }

    // Articulated 3-clawed mechanical dragon limbs at segments 5 and 9
    const isLimbSegment = i === 5 || i === 9;
    let leftArm: THREE.Group | undefined;
    let rightArm: THREE.Group | undefined;

    if (isLimbSegment) {
      const buildClawArm = (side: number) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(side * 0.14 * taper, -0.06 * taper, 0);
        shoulder.rotation.z = side * 0.55;
        shoulder.rotation.x = 0.48;

        const upperArm = new THREE.Mesh(limbUpperGeo, armorMaterial);
        shoulder.add(upperArm);

        const elbow = new THREE.Group();
        elbow.position.set(0, -0.21, 0);
        elbow.rotation.x = -0.65;

        const forearm = new THREE.Mesh(limbForeGeo, jointMaterial);
        elbow.add(forearm);

        const wrist = new THREE.Group();
        wrist.position.set(0, -0.19, 0);
        for (let c = -1; c <= 1; c++) {
          const talon = new THREE.Mesh(clawTalonGeo, armorMaterial);
          talon.position.set(c * 0.024, 0, Math.abs(c) * -0.01);
          talon.rotation.z = -c * 0.34;
          talon.rotation.x = -0.25;
          wrist.add(talon);
        }
        elbow.add(wrist);
        shoulder.add(elbow);
        segGroup.add(shoulder);
        return shoulder;
      };

      leftArm = buildClawArm(-1);
      rightArm = buildClawArm(1);
    }

    root.add(segGroup);
    segments.push({
      group: segGroup,
      taper,
      isLimbSegment,
      leftArm,
      rightArm,
    });
  }

  const setVisibilityOpacity = (opacity: number) => {
    const clamped = THREE.MathUtils.clamp(opacity, 0, 1);
    armorMaterial.opacity = clamped;
    jointMaterial.opacity = clamped;
    cyanGlowMaterial.opacity = clamped * 0.92;
  };

  const updateArticulation = (elapsed: number, curveBank: number) => {
    // Subtle living cybernetic jaw breathing
    lowerJawGroup.rotation.x = 0.09 + Math.sin(elapsed * 6.2) * 0.06;

    // Articulated robotic claw limbs sway naturally in flight
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (seg.leftArm) {
        seg.leftArm.rotation.x = 0.48 + Math.sin(elapsed * 4.5 + i) * 0.16 - curveBank * 0.25;
      }
      if (seg.rightArm) {
        seg.rightArm.rotation.x = 0.48 + Math.cos(elapsed * 4.5 + i) * 0.16 + curveBank * 0.25;
      }
    }
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    root,
    headGroup,
    lowerJawGroup,
    segments,
    segmentCount,
    setVisibilityOpacity,
    updateArticulation,
    dispose,
  };
}
