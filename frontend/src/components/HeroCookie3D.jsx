import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";

const SVG_NS = "http://www.w3.org/2000/svg";
const DRIP_DEFS = [
  { dx: 0, width: 22, reach: 1.0, startDelay: 0.0, wobblePhase: 0.0 },
  { dx: 36, width: 16, reach: 0.88, startDelay: 0.05, wobblePhase: 1.1 },
  { dx: -40, width: 15, reach: 0.68, startDelay: 0.08, wobblePhase: 2.3 },
  { dx: 70, width: 11, reach: 0.48, startDelay: 0.14, wobblePhase: 3.4 },
  { dx: -74, width: 10, reach: 0.36, startDelay: 0.16, wobblePhase: 4.5 },
];

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const lerp = (start, end, amount) => start + (end - start) * amount;

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x3a2112);

  const panels = [
    { pos: [0, 7, 3], size: [12, 8], color: 0xfff5e4, intensity: 2.2 },
    { pos: [-7, 2.5, 4], size: [6, 10], color: 0xffdfad, intensity: 1.5 },
    { pos: [7, 1.5, 2], size: [6, 9], color: 0xffc680, intensity: 1.2 },
    { pos: [0, -5, 4], size: [14, 6], color: 0x8f552d, intensity: 0.7 },
    { pos: [0, 3, -6], size: [10, 6], color: 0xffe8c2, intensity: 1.8 },
  ];

  panels.forEach(({ pos, size, color, intensity }) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
    panel.position.set(pos[0], pos[1], pos[2]);
    panel.lookAt(0, 0, 0);
    envScene.add(panel);
  });

  const envMap = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  return envMap;
}

function createBiscuitTextures() {
  const size = 512;
  const half = size / 2;
  const rand = seededRandom(42);

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  const baseGrad = cctx.createRadialGradient(half, half, size * 0.08, half, half, half);
  baseGrad.addColorStop(0.0, "#f9e6b2");
  baseGrad.addColorStop(0.62, "#f3d592");
  baseGrad.addColorStop(0.88, "#e5bc70");
  baseGrad.addColorStop(1.0, "#d49f50");
  cctx.fillStyle = baseGrad;
  cctx.fillRect(0, 0, size, size);

  bctx.fillStyle = "#888888";
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.8;
    const isDark = rand() > 0.45;
    cctx.fillStyle = isDark
      ? `rgba(176, 114, 42, ${0.04 + rand() * 0.08})`
      : `rgba(255, 246, 214, ${0.05 + rand() * 0.08})`;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();

    const shade = isDark ? 98 : 162;
    bctx.fillStyle = `rgba(${shade},${shade},${shade},0.16)`;
    bctx.beginPath();
    bctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bctx.fill();
  }

  cctx.strokeStyle = "rgba(182, 118, 42, 0.22)";
  cctx.lineWidth = 6;
  cctx.beginPath();
  cctx.arc(half, half, size * 0.405, 0, Math.PI * 2);
  cctx.stroke();

  bctx.strokeStyle = "rgba(210, 210, 210, 0.35)";
  bctx.lineWidth = 5;
  bctx.beginPath();
  bctx.arc(half, half, size * 0.405, 0, Math.PI * 2);
  bctx.stroke();

  const pinholes = [[half, half, 9]];
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2 + 0.15;
    pinholes.push([
      half + Math.cos(angle) * size * 0.15,
      half + Math.sin(angle) * size * 0.15,
      8.2,
    ]);
  }
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6 + 0.15;
    pinholes.push([
      half + Math.cos(angle) * size * 0.28,
      half + Math.sin(angle) * size * 0.28,
      7.2,
    ]);
  }

  pinholes.forEach(([px, py, radius]) => {
    const halo = cctx.createRadialGradient(px, py, radius * 0.4, px, py, radius * 1.9);
    halo.addColorStop(0, "rgba(105, 58, 16, 0.9)");
    halo.addColorStop(0.55, "rgba(176, 114, 42, 0.45)");
    halo.addColorStop(1, "rgba(176, 114, 42, 0)");
    cctx.fillStyle = halo;
    cctx.beginPath();
    cctx.arc(px, py, radius * 1.9, 0, Math.PI * 2);
    cctx.fill();

    cctx.fillStyle = "#5c3310";
    cctx.beginPath();
    cctx.ellipse(px, py, radius * 0.72, radius * 0.62, rand() * Math.PI, 0, Math.PI * 2);
    cctx.fill();

    const bumpGrad = bctx.createRadialGradient(px, py, 0, px, py, radius * 1.6);
    bumpGrad.addColorStop(0, "rgba(10,10,10,1)");
    bumpGrad.addColorStop(0.55, "rgba(55,55,55,0.8)");
    bumpGrad.addColorStop(1, "rgba(136,136,136,0)");
    bctx.fillStyle = bumpGrad;
    bctx.beginPath();
    bctx.arc(px, py, radius * 1.6, 0, Math.PI * 2);
    bctx.fill();
  });

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { colorMap, bumpMap };
}

function createChocolateBumpTexture() {
  const size = 256;
  const rand = seededRandom(99);
  const cvs = document.createElement("canvas");
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext("2d");

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 26;
    const shade = 112 + Math.floor(rand() * 32);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${shade},${shade},${shade},0.16)`);
    grad.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createScallopedBiscuitGeometry(outerRadius, thickness, lobes) {
  const shape = new THREE.Shape();
  const steps = lobes * 10;

  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const scallop = 1 + 0.042 * Math.cos(lobes * angle);
    const radius = outerRadius * scallop;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.09,
    bevelSegments: 6,
    curveSegments: 16,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.center();

  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const maxR = outerRadius * 1.13;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const distNorm = clamp(Math.hypot(x, z) / maxR, 0, 1);
    const domeLift = (1 - distNorm * distNorm) * 0.085;
    pos.setY(i, y + (y >= 0 ? domeLift : -domeLift * 0.45));
    uv.setXY(i, x / (maxR * 2) + 0.5, z / (maxR * 2) + 0.5);
  }

  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function createGanacheGeometry(radius, height) {
  const halfH = height / 2;
  return new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -halfH),
      new THREE.Vector2(radius * 0.72, -halfH),
      new THREE.Vector2(radius * 0.94, -halfH * 0.85),
      new THREE.Vector2(radius * 1.03, -halfH * 0.4),
      new THREE.Vector2(radius * 1.05, 0.0),
      new THREE.Vector2(radius * 1.02, halfH * 0.48),
      new THREE.Vector2(radius * 0.9, halfH * 0.88),
      new THREE.Vector2(radius * 0.65, halfH),
      new THREE.Vector2(0.0, halfH),
    ],
    64
  );
}

function createChocolateDripMesh(material, angle, radialOffset, dropLength, width, topY) {
  const geom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -dropLength),
      new THREE.Vector2(width * 0.62, -dropLength * 0.93),
      new THREE.Vector2(width * 0.95, -dropLength * 0.72),
      new THREE.Vector2(width * 0.82, -dropLength * 0.42),
      new THREE.Vector2(width * 1.08, -dropLength * 0.14),
      new THREE.Vector2(width * 1.48, 0.02),
      new THREE.Vector2(width * 1.15, 0.2),
      new THREE.Vector2(0.0, 0.24),
    ],
    28
  );
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.set(Math.sin(angle) * radialOffset, topY, Math.cos(angle) * radialOffset);
  mesh.rotation.z = Math.sin(angle) * -0.06;
  mesh.rotation.x = Math.cos(angle) * 0.05;
  return mesh;
}

function buildCookieGroup() {
  const group = new THREE.Group();
  const { colorMap, bumpMap } = createBiscuitTextures();
  const chocoBump = createChocolateBumpTexture();

  const biscuitMat = new THREE.MeshStandardMaterial({
    map: colorMap,
    bumpMap,
    bumpScale: 0.055,
    roughness: 0.78,
    metalness: 0.02,
  });

  const chocolateMat = new THREE.MeshPhysicalMaterial({
    color: 0x321506,
    roughness: 0.17,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    reflectivity: 0.95,
    bumpMap: chocoBump,
    bumpScale: 0.01,
  });

  const biscuitGeom = createScallopedBiscuitGeometry(1.52, 0.16, 18);

  const bottomBiscuit = new THREE.Mesh(biscuitGeom, biscuitMat);
  bottomBiscuit.position.set(0.0, -0.52, 0.0);
  bottomBiscuit.rotation.set(0.02, 0.18, 0.03);
  group.add(bottomBiscuit);

  const ganache = new THREE.Mesh(createGanacheGeometry(1.42, 0.62), chocolateMat);
  ganache.position.set(0.04, -0.09, 0.06);
  ganache.scale.set(1.03, 1.0, 1.01);
  group.add(ganache);

  const drips = [
    { angle: 0.18, r: 1.34, len: 0.98, w: 0.26, y: -0.06 },
    { angle: 0.72, r: 1.33, len: 0.56, w: 0.2, y: -0.05 },
    { angle: -0.52, r: 1.34, len: 0.44, w: 0.21, y: -0.08 },
    { angle: 1.65, r: 1.3, len: 0.52, w: 0.18, y: -0.07 },
    { angle: -1.95, r: 1.3, len: 0.42, w: 0.18, y: -0.06 },
    { angle: 2.85, r: 1.29, len: 0.48, w: 0.2, y: -0.08 },
  ];
  drips.forEach((d) => {
    group.add(createChocolateDripMesh(chocolateMat, d.angle, d.r, d.len, d.w, d.y));
  });

  const topBiscuit = new THREE.Mesh(biscuitGeom, biscuitMat);
  topBiscuit.position.set(0.04, 0.45, -0.1);
  topBiscuit.rotation.set(-0.08, -0.08, -0.05);
  group.add(topBiscuit);

  return group;
}

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, val]) => el.setAttribute(key, String(val)));
  return el;
}

function buildTendrilPath(x, startY, length, halfW) {
  const endY = startY + length;
  const bulbR = halfW * 1.18;
  const waistW = halfW * 0.54;
  const neckY = Math.max(startY + length * 0.72, endY - bulbR * 1.85);
  const midY = startY + length * 0.35;
  const topShoulderW = halfW * 1.48;

  return (
    `M ${(x - topShoulderW).toFixed(1)} ${startY.toFixed(1)} ` +
    `C ${(x - topShoulderW * 0.55).toFixed(1)} ${(startY + length * 0.08).toFixed(1)}, ` +
    `${(x - halfW * 0.85).toFixed(1)} ${midY.toFixed(1)}, ` +
    `${(x - waistW).toFixed(1)} ${neckY.toFixed(1)} ` +
    `C ${(x - waistW * 0.9).toFixed(1)} ${(endY - bulbR * 1.15).toFixed(1)}, ` +
    `${(x - bulbR).toFixed(1)} ${(endY - bulbR * 0.7).toFixed(1)}, ` +
    `${(x - bulbR).toFixed(1)} ${(endY - bulbR * 0.25).toFixed(1)} ` +
    `C ${(x - bulbR).toFixed(1)} ${(endY + bulbR * 0.55).toFixed(1)}, ` +
    `${(x + bulbR).toFixed(1)} ${(endY + bulbR * 0.55).toFixed(1)}, ` +
    `${(x + bulbR).toFixed(1)} ${(endY - bulbR * 0.25).toFixed(1)} ` +
    `C ${(x + bulbR).toFixed(1)} ${(endY - bulbR * 0.7).toFixed(1)}, ` +
    `${(x + waistW * 0.9).toFixed(1)} ${(endY - bulbR * 1.15).toFixed(1)}, ` +
    `${(x + waistW).toFixed(1)} ${neckY.toFixed(1)} ` +
    `C ${(x + halfW * 0.85).toFixed(1)} ${midY.toFixed(1)}, ` +
    `${(x + topShoulderW * 0.55).toFixed(1)} ${(startY + length * 0.08).toFixed(1)}, ` +
    `${(x + topShoulderW).toFixed(1)} ${startY.toFixed(1)} Z`
  );
}

export default function HeroCookie3D() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const dripLayerRef = useRef(null);
  const dripSvgRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const dripLayer = dripLayerRef.current;
    const dripSvg = dripSvgRef.current;
    if (!stage || !canvas) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    const envMap = createStudioEnvironment(renderer);
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0, 1.05, 6.45);
    camera.lookAt(0, -0.08, 0);

    scene.add(new THREE.HemisphereLight(0xfff6e3, 0x6b3818, 1.05));

    const keyLight = new THREE.DirectionalLight(0xfff0d2, 2.0);
    keyLight.position.set(-3.5, 5.2, 4.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffcb80, 1.25);
    rimLight.position.set(4.5, 2.4, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfbe6c4, 0.65);
    fillLight.position.set(2.5, -2.5, 4.0);
    scene.add(fillLight);

    const cookie = buildCookieGroup();
    scene.add(cookie);

    // Prepare SVG chocolate drip overlay
    let dripElements = [];
    if (dripSvg) {
      dripSvg.innerHTML = "";
      const defs = createSvgEl("defs");
      const chocoGrad = createSvgEl("linearGradient", {
        id: "drip-choco-grad",
        x1: "0%",
        y1: "0%",
        x2: "100%",
        y2: "0%",
      });
      chocoGrad.appendChild(createSvgEl("stop", { offset: "0%", "stop-color": "#260f04" }));
      chocoGrad.appendChild(createSvgEl("stop", { offset: "32%", "stop-color": "#4f210b" }));
      chocoGrad.appendChild(createSvgEl("stop", { offset: "68%", "stop-color": "#341406" }));
      chocoGrad.appendChild(createSvgEl("stop", { offset: "100%", "stop-color": "#1e0b03" }));
      defs.appendChild(chocoGrad);
      dripSvg.appendChild(defs);

      dripElements = DRIP_DEFS.map(() => {
        const body = createSvgEl("path", { fill: "url(#drip-choco-grad)" });
        const sheen = createSvgEl("path", {
          fill: "none",
          stroke: "rgba(255, 232, 200, 0.42)",
          "stroke-linecap": "round",
        });
        const bulbDot = createSvgEl("ellipse", {
          fill: "rgba(255, 240, 220, 0.52)",
        });
        dripSvg.appendChild(body);
        dripSvg.appendChild(sheen);
        dripSvg.appendChild(bulbDot);
        return { body, sheen, bulbDot };
      });
    }

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(rect.width, 220);
      const height = Math.max(rect.height, 220);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      if (dripSvg) {
        dripSvg.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
      }
    };

    resize();
    window.addEventListener("resize", resize);

    const target = { ptrX: 0, ptrY: 0 };
    const current = {
      rotY: -0.22,
      rotX: 0.52,
      rotZ: -0.08,
      yOffset: 0,
      xOffset: 0,
      scale: 1,
      dripProgress: 0,
    };

    const handlePointerMove = (event) => {
      if (reducedMotion) return;
      target.ptrX = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
      target.ptrY = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    cookie.rotation.set(current.rotX, current.rotY, current.rotZ);
    renderer.render(scene, camera);
    setIsReady(true);

    const startTime = performance.now();
    let frameId = 0;

    const animate = (now) => {
      frameId = requestAnimationFrame(animate);
      const elapsed = (now - startTime) * 0.001;
      const maxScroll = Math.max(window.innerHeight * 1.15, 680);
      const scrollProgress = clamp(window.scrollY / maxScroll, 0, 1.5);

      const idleBob = reducedMotion ? 0 : Math.sin(elapsed * 1.5) * 0.08;
      const idleSpin = reducedMotion ? 0 : Math.sin(elapsed * 0.55) * 0.08;

      const damping = reducedMotion ? 1 : 0.08;
      current.rotY = lerp(
        current.rotY,
        -0.22 + scrollProgress * Math.PI * 2.15 + idleSpin + target.ptrX * 0.38,
        damping
      );
      current.rotX = lerp(
        current.rotX,
        0.52 + Math.sin(scrollProgress * Math.PI) * 0.32 + target.ptrY * 0.22,
        damping
      );
      current.rotZ = lerp(
        current.rotZ,
        -0.08 + Math.sin(scrollProgress * Math.PI * 1.4) * 0.18,
        damping
      );

      cookie.rotation.set(current.rotX, current.rotY, current.rotZ);
      cookie.position.y = idleBob;

      current.yOffset = lerp(current.yOffset, Math.min(scrollProgress * 190, 260), damping);
      current.xOffset = lerp(
        current.xOffset,
        Math.sin(clamp(scrollProgress, 0, 1) * Math.PI) * 28,
        damping
      );
      current.scale = lerp(current.scale, 1 - clamp(scrollProgress, 0, 1) * 0.08, damping);

      stage.style.transform =
        `translate3d(${current.xOffset.toFixed(1)}px, ${current.yOffset.toFixed(1)}px, 0) ` +
        `scale(${current.scale.toFixed(3)})`;

      // Update chocolate drip into the "order now" section
      const featureSection = document.querySelector(".feature-section");
      if (dripLayer && dripSvg && featureSection && dripElements.length) {
        const rawProgress = clamp(
          (window.scrollY - 12) / Math.max(window.innerHeight * 0.78, 420),
          0,
          1
        );
        current.dripProgress = lerp(current.dripProgress, rawProgress, reducedMotion ? 1 : 0.085);

        if (current.dripProgress < 0.015) {
          dripLayer.hidden = true;
        } else {
          dripLayer.hidden = false;
          const stageRect = stage.getBoundingClientRect();
          const featureRect = featureSection.getBoundingClientRect();
          const originX = stageRect.left + stageRect.width * 0.5;
          const originY = stageRect.top + stageRect.height * 0.62;
          const targetY = featureRect.top + Math.min(featureRect.height * 0.26, 95);
          const fullSpan = Math.max(targetY - originY, 120);

          DRIP_DEFS.forEach((def, idx) => {
            const localProgress = clamp(
              (current.dripProgress - def.startDelay) / (1 - def.startDelay),
              0,
              1
            );
            const eased = 1 - Math.pow(1 - localProgress, 2.2);
            const wobble = reducedMotion
              ? 0
              : Math.sin(elapsed * 2.1 + def.wobblePhase) * 3.5 * eased;
            const length = Math.max(eased * fullSpan * def.reach + wobble, 0);
            const el = dripElements[idx];

            if (length < 8) {
              el.body.setAttribute("d", "");
              el.sheen.setAttribute("d", "");
              el.bulbDot.setAttribute("rx", "0");
              el.bulbDot.setAttribute("ry", "0");
              return;
            }

            const x = originX + def.dx * (window.innerWidth < 520 ? 0.68 : 1);
            const halfW = def.width / 2;
            const bulbR = halfW * 1.18;
            const endY = originY + length;

            el.body.setAttribute("d", buildTendrilPath(x, originY, length, halfW));
            el.sheen.setAttribute(
              "d",
              `M ${(x - halfW * 0.42).toFixed(1)} ${(originY + length * 0.14).toFixed(1)} ` +
                `Q ${(x - halfW * 0.25).toFixed(1)} ${(originY + length * 0.55).toFixed(1)}, ` +
                `${(x - halfW * 0.28).toFixed(1)} ${(endY - bulbR * 1.15).toFixed(1)}`
            );
            el.sheen.setAttribute("stroke-width", (halfW * 0.28).toFixed(1));
            el.bulbDot.setAttribute("cx", (x - bulbR * 0.34).toFixed(1));
            el.bulbDot.setAttribute("cy", (endY - bulbR * 0.28).toFixed(1));
            el.bulbDot.setAttribute("rx", (bulbR * 0.26).toFixed(1));
            el.bulbDot.setAttribute("ry", (bulbR * 0.38).toFixed(1));
          });
        }
      }

      renderer.render(scene, camera);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      envMap.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <>
      <div
        ref={stageRef}
        className="pointer-events-none relative z-[3] -mt-6 mb-5 grid h-[min(310px,64vw)] w-[min(390px,80vw)] mx-auto place-items-center will-change-transform"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Interactive 3D chocolate sandwich cookie"
          className={[
            "h-full w-full [filter:drop-shadow(0_26px_22px_#00000066)]",
            isReady ? "block" : "hidden",
          ].join(" ")}
        />
        <img
          src="/cookie-hd.png"
          alt="Chocolate sandwich cookie"
          hidden={isReady}
          className="relative z-[2] mx-auto block h-auto w-[min(330px,66vw)] object-contain [filter:drop-shadow(0_20px_16px_#0006)]"
        />
      </div>

      {createPortal(
        <div
          ref={dripLayerRef}
          hidden
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[4] overflow-visible"
        >
          <svg
            ref={dripSvgRef}
            preserveAspectRatio="none"
            viewBox="0 0 100 100"
            className="block h-full w-full overflow-visible [filter:drop-shadow(0_8px_14px_#1f0a0266)]"
          />
        </div>,
        document.body
      )}
    </>
  );
}
