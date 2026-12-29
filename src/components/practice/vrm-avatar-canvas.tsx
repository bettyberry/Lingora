"use client";

import { RotateCcw, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils, type VRM } from "@pixiv/three-vrm";

export type AvatarState = "idle" | "listening" | "thinking" | "speaking";

interface VrmAvatarCanvasProps {
  partnerSlug: string;
  partnerName: string;
  avatarState: AvatarState;
  speechBoundaryTick?: number;
  className?: string;
}

interface Persona3DStyle {
  skin: number;
  hair: number;
  outfit: number;
  outfitAccent: number;
  bgTop: number;
  bgGlow: number;
  hairStyle: "wavy-long" | "curly-short" | "bob-straight" | "tousled";
  hasHoops?: boolean;
  hasPearls?: boolean;
  hasGlasses?: boolean;
}

const PERSONA_STYLES: Record<string, Persona3DStyle> = {
  "selam-warm-guide": {
    skin: 0xd99b6c,
    hair: 0x2a1c17,
    outfit: 0x6d4ee3,
    outfitAccent: 0xe6e0f8,
    bgTop: 0xede6fe,
    bgGlow: 0x8b6af7,
    hairStyle: "wavy-long",
    hasHoops: true,
  },
  "daniel-career-coach": {
    skin: 0xdf9f6c,
    hair: 0x1d181a,
    outfit: 0x2f5fd6,
    outfitAccent: 0x9ec5fe,
    bgTop: 0xe4f1ff,
    bgGlow: 0x60a5fa,
    hairStyle: "curly-short",
  },
  "hana-academic-mentor": {
    skin: 0xf1c7ad,
    hair: 0x1f1920,
    outfit: 0x7b4ce2,
    outfitAccent: 0xfaf8ff,
    bgTop: 0xf4ebff,
    bgGlow: 0xc084fc,
    hairStyle: "bob-straight",
    hasPearls: true,
    hasGlasses: true,
  },
  "noah-everyday-friend": {
    skin: 0xf0c2a4,
    hair: 0x7c3b20,
    outfit: 0x1c8f99,
    outfitAccent: 0x9decf3,
    bgTop: 0xe2f7fa,
    bgGlow: 0x22d3ee,
    hairStyle: "tousled",
  },
};

function getPersonaStyle(slug: string): Persona3DStyle {
  return PERSONA_STYLES[slug] ?? PERSONA_STYLES["selam-warm-guide"]!;
}

interface ProceduralRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthInner: THREE.Mesh;
  mouthSmile: THREE.Mesh;
}

function buildProceduralAvatar(style: Persona3DStyle): ProceduralRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);

  const skinMat = new THREE.MeshStandardMaterial({
    color: style.skin,
    roughness: 0.58,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: style.hair,
    roughness: 0.72,
    metalness: 0.06,
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color: style.outfit,
    roughness: 0.78,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: style.outfitAccent,
    roughness: 0.65,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x2b1b12,
    roughness: 0.15,
    metalness: 0.15,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0xbe645c,
    roughness: 0.45,
  });
  const mouthCavityMat = new THREE.MeshStandardMaterial({
    color: 0x5c1f24,
    roughness: 0.9,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xe68484,
    transparent: true,
    opacity: 0.26,
    roughness: 0.9,
  });

  // Torso & rounded shoulders
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.34, 0.62, 32),
    outfitMat
  );
  torso.position.set(0, 0.86, 0);
  bodyGroup.add(torso);

  const leftShoulder = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 24, 24),
    outfitMat
  );
  leftShoulder.scale.set(1.1, 0.86, 0.9);
  leftShoulder.position.set(-0.26, 1.07, 0);
  bodyGroup.add(leftShoulder);

  const rightShoulder = leftShoulder.clone();
  rightShoulder.position.x = 0.26;
  bodyGroup.add(rightShoulder);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.025, 16, 32),
    accentMat
  );
  collar.rotation.x = Math.PI / 2 - 0.12;
  collar.position.set(0, 1.16, 0.01);
  bodyGroup.add(collar);

  // Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.088, 0.18, 24),
    skinMat
  );
  neck.position.set(0, 1.21, 0);
  bodyGroup.add(neck);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.215, 40, 40), skinMat);
  head.scale.set(0.95, 1.06, 0.96);
  headGroup.add(head);

  // Soft cheeks
  const leftBlush = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 16, 16),
    blushMat
  );
  leftBlush.scale.set(1.2, 0.68, 0.35);
  leftBlush.position.set(-0.105, -0.045, 0.172);
  headGroup.add(leftBlush);

  const rightBlush = leftBlush.clone();
  rightBlush.position.x = 0.105;
  headGroup.add(rightBlush);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.046, 16, 16);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.scale.set(0.55, 0.95, 0.7);
  leftEar.position.set(-0.2, -0.01, -0.01);
  headGroup.add(leftEar);

  const rightEar = leftEar.clone();
  rightEar.position.x = 0.2;
  headGroup.add(rightEar);

  // Earrings
  if (style.hasHoops) {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe6b447,
      metalness: 0.78,
      roughness: 0.25,
    });
    const hoopGeo = new THREE.TorusGeometry(0.032, 0.007, 12, 24);
    const lHoop = new THREE.Mesh(hoopGeo, goldMat);
    lHoop.position.set(-0.21, -0.07, 0);
    lHoop.rotation.y = Math.PI / 2;
    headGroup.add(lHoop);

    const rHoop = lHoop.clone();
    rHoop.position.x = 0.21;
    headGroup.add(rHoop);
  }

  if (style.hasPearls) {
    const pearlMat = new THREE.MeshStandardMaterial({
      color: 0xf8f6ff,
      metalness: 0.15,
      roughness: 0.15,
    });
    const pearlGeo = new THREE.SphereGeometry(0.018, 16, 16);
    const lPearl = new THREE.Mesh(pearlGeo, pearlMat);
    lPearl.position.set(-0.205, -0.055, 0.01);
    headGroup.add(lPearl);

    const rPearl = lPearl.clone();
    rPearl.position.x = 0.205;
    headGroup.add(rPearl);
  }

  // Nose
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 16, 16),
    skinMat
  );
  nose.scale.set(0.85, 0.9, 1.1);
  nose.position.set(0, -0.025, 0.205);
  headGroup.add(nose);

  // Eyes (in pivot groups for clean blinking)
  function createEye(x: number): THREE.Group {
    const group = new THREE.Group();
    group.position.set(x, 0.032, 0.175);

    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 20, 20),
      eyeWhiteMat
    );
    sclera.scale.set(1.02, 1.06, 0.55);
    group.add(sclera);

    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 18, 18),
      irisMat
    );
    iris.scale.set(1, 1.05, 0.55);
    iris.position.set(0, 0, 0.016);
    group.add(iris);

    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 10, 10),
      eyeWhiteMat
    );
    shine.position.set(-0.008, 0.009, 0.026);
    group.add(shine);

    return group;
  }

  const leftEye = createEye(-0.072);
  const rightEye = createEye(0.072);
  headGroup.add(leftEye, rightEye);

  // Eyebrows
  const browGeo = new THREE.CapsuleGeometry(0.012, 0.055, 8, 12);
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.rotation.z = Math.PI / 2 + 0.08;
  leftBrow.position.set(-0.075, 0.095, 0.18);
  headGroup.add(leftBrow);

  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.rotation.z = Math.PI / 2 - 0.08;
  rightBrow.position.set(0.075, 0.095, 0.18);
  headGroup.add(rightBrow);

  // Glasses for Hana
  if (style.hasGlasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x262030,
      metalness: 0.45,
      roughness: 0.35,
    });
    const rimGeo = new THREE.TorusGeometry(0.058, 0.006, 12, 32);
    const lRim = new THREE.Mesh(rimGeo, frameMat);
    lRim.position.set(-0.072, 0.032, 0.206);
    headGroup.add(lRim);

    const rRim = lRim.clone();
    rRim.position.x = 0.072;
    headGroup.add(rRim);

    const bridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.034, 8),
      frameMat
    );
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.034, 0.21);
    headGroup.add(bridge);
  }

  // Animated Smile & Lip-Sync Mouth
  const mouthSmile = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.009, 10, 24, Math.PI),
    lipMat
  );
  mouthSmile.rotation.z = Math.PI;
  mouthSmile.position.set(0, -0.072, 0.184);
  headGroup.add(mouthSmile);

  const mouthInner = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 18, 16),
    mouthCavityMat
  );
  mouthInner.scale.set(1.15, 0.14, 0.4);
  mouthInner.position.set(0, -0.095, 0.184);
  mouthInner.visible = false;
  headGroup.add(mouthInner);

  // Hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.228, 36, 36, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hairCap.position.set(0, 0.028, -0.014);
  hairCap.scale.set(1.0, 1.05, 1.0);
  headGroup.add(hairCap);

  // Persona-specific hair silhouettes
  if (style.hairStyle === "wavy-long") {
    const puffCoords: Array<[number, number, number, number]> = [
      [-0.2, 0.04, -0.05, 0.11],
      [0.2, 0.04, -0.05, 0.11],
      [-0.22, -0.08, -0.06, 0.12],
      [0.22, -0.08, -0.06, 0.12],
      [-0.17, -0.19, -0.07, 0.105],
      [0.17, -0.19, -0.07, 0.105],
      [0, 0.14, -0.12, 0.16],
      [-0.08, 0.19, 0.09, 0.09],
      [0.09, 0.18, 0.09, 0.08],
      [0, -0.08, -0.15, 0.17],
    ];
    for (const [x, y, z, r] of puffCoords) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 20), hairMat);
      puff.position.set(x, y, z);
      headGroup.add(puff);
    }
  } else if (style.hairStyle === "curly-short") {
    const curls: Array<[number, number, number, number]> = [
      [0, 0.21, 0.05, 0.09],
      [-0.09, 0.2, 0.06, 0.08],
      [0.09, 0.2, 0.06, 0.08],
      [-0.15, 0.15, 0.02, 0.075],
      [0.15, 0.15, 0.02, 0.075],
      [-0.05, 0.24, -0.02, 0.085],
      [0.06, 0.24, -0.02, 0.08],
      [0, 0.12, -0.15, 0.13],
    ];
    for (const [x, y, z, r] of curls) {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 18), hairMat);
      curl.position.set(x, y, z);
      headGroup.add(curl);
    }
  } else if (style.hairStyle === "bob-straight") {
    const sideGeo = new THREE.CapsuleGeometry(0.085, 0.26, 12, 16);
    const lSide = new THREE.Mesh(sideGeo, hairMat);
    lSide.position.set(-0.18, -0.04, -0.03);
    lSide.rotation.z = 0.08;
    headGroup.add(lSide);

    const rSide = lSide.clone();
    rSide.position.x = 0.18;
    rSide.rotation.z = -0.08;
    headGroup.add(rSide);

    const backHair = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.24, 0.36, 24),
      hairMat
    );
    backHair.position.set(0, -0.06, -0.09);
    headGroup.add(backHair);

    const bang = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 18, 16),
      hairMat
    );
    bang.scale.set(1.25, 0.52, 0.72);
    bang.position.set(-0.04, 0.175, 0.125);
    bang.rotation.z = -0.22;
    headGroup.add(bang);
  } else {
    const tufts: Array<[number, number, number, number, number]> = [
      [-0.08, 0.21, 0.06, 0.09, -0.3],
      [0.05, 0.23, 0.05, 0.095, 0.25],
      [0.14, 0.17, 0.02, 0.075, 0.5],
      [-0.15, 0.15, 0.01, 0.075, -0.45],
      [0, 0.19, -0.09, 0.14, 0],
    ];
    for (const [x, y, z, r, rot] of tufts) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 18), hairMat);
      tuft.scale.set(1.15, 0.85, 1.0);
      tuft.position.set(x, y, z);
      tuft.rotation.z = rot;
      headGroup.add(tuft);
    }
  }

  bodyGroup.add(headGroup);
  root.add(bodyGroup);

  return {
    root,
    bodyGroup,
    headGroup,
    leftEye,
    rightEye,
    leftBrow,
    rightBrow,
    mouthInner,
    mouthSmile,
  };
}

export function VrmAvatarCanvas({
  partnerSlug,
  partnerName,
  avatarState,
  speechBoundaryTick = 0,
  className = "",
}: VrmAvatarCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stateRef = useRef<AvatarState>(avatarState);
  const pulseRef = useRef<number>(0);
  const customObjectUrlRef = useRef<string | null>(null);

  const [vrmSource, setVrmSource] = useState<string | null>(null);
  const [usingVrm, setUsingVrm] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [loadNotice, setLoadNotice] = useState<string | null>(null);

  stateRef.current = avatarState;

  useEffect(() => {
    if (speechBoundaryTick > 0) {
      pulseRef.current = 1;
    }
  }, [speechBoundaryTick]);

  // Reset custom VRM when switching AI speaking partner
  useEffect(() => {
    setLoadNotice(null);
    setVrmSource(null);
    setUsingVrm(false);
  }, [partnerSlug]);

  useEffect(() => {
    return () => {
      if (customObjectUrlRef.current) {
        URL.revokeObjectURL(customObjectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "default",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 280;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const style = getPersonaStyle(partnerSlug);

    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 20);
    camera.position.set(0, 1.32, 1.48);
    camera.lookAt(0, 1.24, 0);

    // 3-Point Soft Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, style.bgTop, 1.45);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7f0, 1.35);
    keyLight.position.set(1.6, 2.2, 2.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(style.bgGlow, 0.85);
    rimLight.position.set(-1.8, 1.8, -1.6);
    scene.add(rimLight);

    // Built-in procedural 3D bust shown immediately so there's zero blank screen
    const procedural = buildProceduralAvatar(style);
    scene.add(procedural.root);

    let activeVrm: VRM | null = null;
    let disposed = false;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    function tryLoadVrm(url: string, isUserUpload: boolean) {
      loader.load(
        url,
        (gltf) => {
          if (disposed) return;
          const vrm = gltf.userData.vrm as VRM | undefined;
          if (!vrm) {
            if (isUserUpload) {
              setLoadNotice("Selected file is not a valid VRM avatar.");
            }
            return;
          }

          VRMUtils.removeUnnecessaryVertices(gltf.scene);
          VRMUtils.combineSkeletons(gltf.scene);
          VRMUtils.rotateVRM0(vrm);

          if (activeVrm) {
            scene.remove(activeVrm.scene);
            VRMUtils.deepDispose(activeVrm.scene);
          }

          activeVrm = vrm;
          procedural.root.visible = false;
          scene.add(vrm.scene);
          setUsingVrm(true);
          if (isUserUpload) {
            setLoadNotice(null);
          }

          // Frame the VRM avatar head and shoulders smoothly
          const headBone = vrm.humanoid?.getNormalizedBoneNode("head");
          if (headBone) {
            const headPos = new THREE.Vector3();
            headBone.getWorldPosition(headPos);
            camera.position.set(0, headPos.y + 0.04, 1.15);
            camera.lookAt(0, headPos.y - 0.08, 0);
          }
        },
        undefined,
        () => {
          if (disposed) return;
          if (isUserUpload) {
            setLoadNotice("Could not load that .vrm file.");
          }
        }
      );
    }

    if (vrmSource) {
      tryLoadVrm(vrmSource, true);
    } else {
      // Automatically use /models/{partnerSlug}.vrm when present in public/models/
      const candidateUrl = `/models/${partnerSlug}.vrm`;
      fetch(candidateUrl, { method: "HEAD" })
        .then((res) => {
          if (res.ok && !disposed) {
            tryLoadVrm(candidateUrl, false);
          }
        })
        .catch(() => {
          // Stay on built-in procedural 3D avatar seamlessly
        });
    }

    // Subtle pointer tracking for natural face-to-face eye contact
    const targetLook = { x: 0, y: 0 };
    const currentLook = { x: 0, y: 0 };

    function onPointerMove(e: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetLook.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetLook.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    }

    function onPointerLeave() {
      targetLook.x = 0;
      targetLook.y = 0;
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerleave", onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let elapsed = 0;
    let blinkTimer = 2.6;
    let blinkProgress = 0;
    let animFrame = 0;

    function animate() {
      if (disposed) return;
      animFrame = requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.05);
      elapsed += delta;
      const modeState = stateRef.current;

      // Smooth pointer look interpolation
      currentLook.x += (targetLook.x - currentLook.x) * Math.min(1, delta * 4);
      currentLook.y += (targetLook.y - currentLook.y) * Math.min(1, delta * 4);

      // Natural blinking cadence
      blinkTimer -= delta;
      if (blinkTimer <= 0) {
        blinkProgress += delta * 9;
        if (blinkProgress >= Math.PI) {
          blinkProgress = 0;
          blinkTimer = 2.5 + Math.random() * 3.2;
        }
      }
      const blinkAmount = blinkTimer <= 0 ? Math.sin(blinkProgress) : 0;

      // Decay speech word boundary pulse
      pulseRef.current = Math.max(0, pulseRef.current - delta * 4.5);

      // Expressive lip-sync wave when speaking
      const speakWave =
        modeState === "speaking"
          ? Math.max(
              0.12,
              Math.abs(Math.sin(elapsed * 13.5)) * 0.65 +
                Math.abs(Math.sin(elapsed * 7.2 + 0.8)) * 0.35 +
                pulseRef.current * 0.25
            )
          : 0;

      const clampedSpeak = Math.min(1, speakWave);

      if (activeVrm) {
        const exp = activeVrm.expressionManager;
        if (exp) {
          exp.setValue("blink", blinkAmount);
          exp.setValue(
            "happy",
            modeState === "speaking" ? 0.32 : modeState === "listening" ? 0.22 : 0.16
          );
          exp.setValue("aa", clampedSpeak * 0.72);
          exp.setValue("ih", Math.max(0, Math.sin(elapsed * 9.1)) * clampedSpeak * 0.35);
          exp.setValue("ou", Math.max(0, Math.cos(elapsed * 6.4)) * clampedSpeak * 0.28);
        }

        const head = activeVrm.humanoid?.getNormalizedBoneNode("head");
        const spine = activeVrm.humanoid?.getNormalizedBoneNode("spine");
        if (spine) {
          spine.rotation.x = Math.sin(elapsed * 1.45) * 0.015;
        }
        if (head) {
          const baseYaw = currentLook.x * 0.14;
          const basePitch = currentLook.y * 0.08;
          if (modeState === "thinking") {
            head.rotation.set(
              basePitch - 0.06,
              baseYaw + 0.08 + Math.sin(elapsed * 1.1) * 0.03,
              0.09
            );
          } else if (modeState === "listening") {
            head.rotation.set(
              basePitch + Math.sin(elapsed * 2.1) * 0.04,
              baseYaw + Math.sin(elapsed * 0.9) * 0.03,
              Math.sin(elapsed * 0.8) * 0.025
            );
          } else if (modeState === "speaking") {
            head.rotation.set(
              basePitch + Math.sin(elapsed * 4.2) * 0.035,
              baseYaw + Math.sin(elapsed * 1.8) * 0.04,
              Math.sin(elapsed * 2.4) * 0.03
            );
          } else {
            head.rotation.set(
              basePitch + Math.sin(elapsed * 1.2) * 0.018,
              baseYaw + Math.sin(elapsed * 0.7) * 0.035,
              Math.sin(elapsed * 0.6) * 0.018
            );
          }
        }

        activeVrm.update(delta);
      } else {
        // Animate procedural 3D avatar
        procedural.bodyGroup.position.y = Math.sin(elapsed * 1.65) * 0.012;

        const baseYaw = currentLook.x * 0.16;
        const basePitch = currentLook.y * 0.09;

        if (modeState === "thinking") {
          procedural.headGroup.rotation.set(
            basePitch - 0.06,
            baseYaw + 0.07 + Math.sin(elapsed * 1.1) * 0.025,
            0.09
          );
          procedural.leftBrow.position.y = 0.104;
          procedural.rightBrow.position.y = 0.092;
        } else if (modeState === "listening") {
          procedural.headGroup.rotation.set(
            basePitch + Math.sin(elapsed * 2.3) * 0.035,
            baseYaw + Math.sin(elapsed * 0.85) * 0.03,
            0.025
          );
          procedural.leftBrow.position.y = 0.103;
          procedural.rightBrow.position.y = 0.103;
        } else if (modeState === "speaking") {
          procedural.headGroup.rotation.set(
            basePitch + Math.sin(elapsed * 4.1) * 0.032,
            baseYaw + Math.sin(elapsed * 1.7) * 0.045,
            Math.sin(elapsed * 2.1) * 0.028
          );
          procedural.leftBrow.position.y = 0.1 + clampedSpeak * 0.012;
          procedural.rightBrow.position.y = 0.1 + clampedSpeak * 0.012;
        } else {
          procedural.headGroup.rotation.set(
            basePitch + Math.sin(elapsed * 1.15) * 0.016,
            baseYaw + Math.sin(elapsed * 0.65) * 0.035,
            Math.sin(elapsed * 0.55) * 0.015
          );
          procedural.leftBrow.position.y = 0.095;
          procedural.rightBrow.position.y = 0.095;
        }

        // Smooth blinking
        const eyeScaleY = Math.max(0.08, 1 - blinkAmount * 0.92);
        procedural.leftEye.scale.y = eyeScaleY;
        procedural.rightEye.scale.y = eyeScaleY;

        // Live lip-sync mouth vs warm smile
        if (modeState === "speaking") {
          procedural.mouthSmile.visible = false;
          procedural.mouthInner.visible = true;
          procedural.mouthInner.scale.set(
            0.95 + Math.sin(elapsed * 9.5) * 0.22,
            0.25 + clampedSpeak * 0.62,
            0.4
          );
        } else {
          procedural.mouthInner.visible = false;
          procedural.mouthSmile.visible = true;
          procedural.mouthSmile.scale.set(
            modeState === "listening" ? 1.08 : 1,
            modeState === "thinking" ? 0.72 : 1,
            1
          );
        }
      }

      renderer.render(scene, camera);
    }

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animFrame);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      if (activeVrm) {
        VRMUtils.deepDispose(activeVrm.scene);
      }
      renderer.dispose();
    };
  }, [partnerSlug, vrmSource]);

  function handleVrmFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".vrm")) {
      setLoadNotice("Please select a .vrm avatar file.");
      return;
    }
    if (customObjectUrlRef.current) {
      URL.revokeObjectURL(customObjectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    customObjectUrlRef.current = url;
    setLoadNotice(null);
    setVrmSource(url);
  }

  function handleResetVrm() {
    if (customObjectUrlRef.current) {
      URL.revokeObjectURL(customObjectUrlRef.current);
      customObjectUrlRef.current = null;
    }
    setVrmSource(null);
    setUsingVrm(false);
    setLoadNotice(null);
  }

  if (webglFailed) {
    return null;
  }

  return (
    <div
      className={`relative overflow-hidden rounded-[24px] border-2 border-white bg-gradient-to-b from-[#EDE6FE] via-[#F5F1FF] to-[#DFD4FC] shadow-[0_12px_32px_rgba(95,60,210,0.16)] ${className}`}
    >
      {/* Interactive 3D WebGL Viewport */}
      <div
        ref={containerRef}
        className="h-[230px] w-full sm:h-[260px]"
        role="img"
        aria-label={`Interactive 3D avatar for ${partnerName}`}
      />

      {/* Subtle corner VRM controls */}
      <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
        <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-[#432C9E] backdrop-blur-xs">
          {usingVrm ? "VRM 3D" : "3D"}
        </span>

        <input
          ref={fileInputRef}
          type="file"
          accept=".vrm"
          onChange={handleVrmFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Load custom .vrm avatar file"
          aria-label="Load custom VRM avatar"
          className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-white/85 px-2 text-[10px] font-semibold text-[#432C9E] shadow-2xs backdrop-blur-xs transition-colors hover:bg-white"
        >
          <Upload className="h-3 w-3" aria-hidden="true" />
          <span className="hidden sm:inline">VRM</span>
        </button>

        {vrmSource ? (
          <button
            type="button"
            onClick={handleResetVrm}
            title="Reset to default avatar"
            aria-label="Reset 3D avatar"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/85 text-[#432C9E] shadow-2xs backdrop-blur-xs hover:bg-white"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {loadNotice ? (
        <p className="absolute inset-x-3 bottom-2 rounded-full bg-[#1E1740]/80 px-3 py-1 text-center text-[10px] font-medium text-white backdrop-blur-xs">
          {loadNotice}
        </p>
      ) : null}
    </div>
  );
}
