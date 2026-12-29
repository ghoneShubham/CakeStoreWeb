(() => {
  "use strict";

  const stage = document.getElementById("cookie-stage");
  const canvas = document.getElementById("cookie-canvas");
  const fallbackImg = stage ? stage.querySelector("img.cookie") : null;
  const hero = document.querySelector("header.hero");
  const featureSection = document.querySelector(".feature");
  const dripLayer = document.getElementById("choco-drip-layer");
  const dripSvg = document.getElementById("choco-drip-svg");

  if (!stage || !canvas || !hero || typeof THREE === "undefined") {
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function lerp(start, end, amount) {
    return start + (end - start) * amount;
  }

  // Deterministic pseudo-random helper for organic biscuit crumb textures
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

    const panelDefs = [
      { pos: [0, 7, 3], size: [12, 8], color: 0xfff5e4, intensity: 2.2 },
      { pos: [-7, 2.5, 4], size: [6, 10], color: 0xffdfad, intensity: 1.5 },
      { pos: [7, 1.5, 2], size: [6, 9], color: 0xffc680, intensity: 1.2 },
      { pos: [0, -5, 4], size: [14, 6], color: 0x8f552d, intensity: 0.7 },
      { pos: [0, 3, -6], size: [10, 6], color: 0xffe8c2, intensity: 1.8 },
    ];

    panelDefs.forEach(({ pos, size, color, intensity }) => {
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
    const rand = seededRandom(42);

    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cctx = colorCanvas.getContext("2d");

    const bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext("2d");

    const half = size / 2;

    // Golden butter-biscuit radial gradient with slightly toasted outer rim
    const baseGrad = cctx.createRadialGradient(half, half, size * 0.08, half, half, half);
    // Soften outer rim browning so side walls look golden and buttery, not striped
    baseGrad.addColorStop(0.0, "#f9e6b2");
    baseGrad.addColorStop(0.62, "#f3d592");
    baseGrad.addColorStop(0.88, "#e5bc70");
    baseGrad.addColorStop(1.0, "#d49f50");
    cctx.fillStyle = baseGrad;
    cctx.fillRect(0, 0, size, size);

    // Neutral bump base
    bctx.fillStyle = "#888888";
    bctx.fillRect(0, 0, size, size);

    // Soft toasted crumb mottling
    for (let i = 0; i < 2400; i++) {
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

    // Subtle concentric biscuit edge ridge highlight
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

    // Docking pinholes (center + inner ring + outer ring matching reference biscuit)
    const pinholes = [[half, half, 9]];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.15;
      pinholes.push([
        half + Math.cos(angle) * size * 0.15,
        half + Math.sin(angle) * size * 0.15,
        8.2,
      ]);
    }
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.PI / 6 + 0.15;
      pinholes.push([
        half + Math.cos(angle) * size * 0.28,
        half + Math.sin(angle) * size * 0.28,
        7.2,
      ]);
    }

    pinholes.forEach(([px, py, radius]) => {
      // Soft toasted lip around each pinhole
      const halo = cctx.createRadialGradient(px, py, radius * 0.4, px, py, radius * 1.9);
      halo.addColorStop(0, "rgba(105, 58, 16, 0.9)");
      halo.addColorStop(0.55, "rgba(176, 114, 42, 0.45)");
      halo.addColorStop(1, "rgba(176, 114, 42, 0)");
      cctx.fillStyle = halo;
      cctx.beginPath();
      cctx.arc(px, py, radius * 1.9, 0, Math.PI * 2);
      cctx.fill();

      // Deep dark center
      cctx.fillStyle = "#5c3310";
      cctx.beginPath();
      cctx.ellipse(px, py, radius * 0.72, radius * 0.62, rand() * Math.PI, 0, Math.PI * 2);
      cctx.fill();

      // Deep indentation on bump map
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

    for (let i = 0; i < 180; i++) {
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

    for (let i = 0; i <= steps; i++) {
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

    // Normalize UVs cleanly across top/bottom faces and add a subtle baked pillow dome
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    const maxR = outerRadius * 1.13;

    for (let i = 0; i < pos.count; i++) {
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
    const profile = [
      new THREE.Vector2(0.0, -halfH),
      new THREE.Vector2(radius * 0.72, -halfH),
      new THREE.Vector2(radius * 0.94, -halfH * 0.85),
      new THREE.Vector2(radius * 1.03, -halfH * 0.4),
      new THREE.Vector2(radius * 1.05, 0.0),
      new THREE.Vector2(radius * 1.02, halfH * 0.48),
      new THREE.Vector2(radius * 0.9, halfH * 0.88),
      new THREE.Vector2(radius * 0.65, halfH),
      new THREE.Vector2(0.0, halfH),
    ];
    return new THREE.LatheGeometry(profile, 64);
  }

  function createChocolateDripMesh(material, angle, radialOffset, dropLength, width, topY) {
    const points = [
      new THREE.Vector2(0.0, -dropLength),
      new THREE.Vector2(width * 0.62, -dropLength * 0.93),
      new THREE.Vector2(width * 0.95, -dropLength * 0.72),
      new THREE.Vector2(width * 0.82, -dropLength * 0.42),
      new THREE.Vector2(width * 1.08, -dropLength * 0.14),
      new THREE.Vector2(width * 1.48, 0.02),
      new THREE.Vector2(width * 1.15, 0.2),
      new THREE.Vector2(0.0, 0.24),
    ];
    const geom = new THREE.LatheGeometry(points, 28);
    const mesh = new THREE.Mesh(geom, material);
    mesh.position.set(
      Math.sin(angle) * radialOffset,
      topY,
      Math.cos(angle) * radialOffset
    );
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

    // Bottom biscuit
    const bottomBiscuit = new THREE.Mesh(biscuitGeom, biscuitMat);
    bottomBiscuit.position.set(0.0, -0.52, 0.0);
    bottomBiscuit.rotation.set(0.02, 0.18, 0.03);
    group.add(bottomBiscuit);

    // Thick glossy chocolate ganache filling
    const ganache = new THREE.Mesh(createGanacheGeometry(1.42, 0.62), chocolateMat);
    ganache.position.set(0.04, -0.09, 0.06);
    ganache.scale.set(1.03, 1.0, 1.01);
    group.add(ganache);

    // Chocolate drips oozing over the front and side edges
    const drips = [
      // Signature front drip matching the hero photo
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

    // Top biscuit tilted gently open for a delicious sandwich peek
    const topBiscuit = new THREE.Mesh(biscuitGeom, biscuitMat);
    topBiscuit.position.set(0.04, 0.45, -0.1);
    topBiscuit.rotation.set(-0.08, -0.08, -0.05);
    group.add(topBiscuit);

    return group;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    // WebGL unavailable — keep static fallback cookie image
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0, 1.05, 6.45);
  camera.lookAt(0, -0.08, 0);

  // Warm bakery studio lighting
  const hemiLight = new THREE.HemisphereLight(0xfff6e3, 0x6b3818, 1.05);
  scene.add(hemiLight);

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

  // Scroll-linked glossy chocolate drip overlay flowing from cookie into "order now"
  const dripState = { progress: 0 };
  const SVG_NS = "http://www.w3.org/2000/svg";
  const DRIP_DEFS = [
    { dx: 0, width: 22, reach: 1.0, startDelay: 0.0, wobblePhase: 0.0 },
    { dx: 36, width: 16, reach: 0.88, startDelay: 0.05, wobblePhase: 1.1 },
    { dx: -40, width: 15, reach: 0.68, startDelay: 0.08, wobblePhase: 2.3 },
    { dx: 70, width: 11, reach: 0.48, startDelay: 0.14, wobblePhase: 3.4 },
    { dx: -74, width: 10, reach: 0.36, startDelay: 0.16, wobblePhase: 4.5 },
  ];

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, val]) => el.setAttribute(key, String(val)));
    return el;
  }

  let dripElements = [];

  function initDripSvg() {
    if (!dripSvg || !dripLayer) return;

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

    dripSvg.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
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

  function updateChocolateDrips(scrollY, elapsed) {
    if (!dripLayer || !dripSvg || !featureSection || !dripElements.length) return;

    const stageRect = stage.getBoundingClientRect();
    const featureRect = featureSection.getBoundingClientRect();

    // Anchor origin right behind the cookie's front lower drip edge
    const originX = stageRect.left + stageRect.width * 0.5;
    const originY = stageRect.top + stageRect.height * 0.62;

    // Target destination: comfortably inside the top/upper ring of the "order now" section
    const targetY = featureRect.top + Math.min(featureRect.height * 0.26, 95);
    const fullSpan = Math.max(targetY - originY, 120);

    // Map scroll from 20px -> when "order now" arrives in view
    const rawProgress = clamp((scrollY - 12) / Math.max(window.innerHeight * 0.78, 420), 0, 1);
    const dripDamping = reducedMotion ? 1 : 0.085;
    dripState.progress = lerp(dripState.progress, rawProgress, dripDamping);

    if (dripState.progress < 0.015 || hero.hidden) {
      dripLayer.hidden = true;
      return;
    }

    dripLayer.hidden = false;

    DRIP_DEFS.forEach((def, idx) => {
      const localProgress = clamp(
        (dripState.progress - def.startDelay) / (1 - def.startDelay),
        0,
        1
      );
      // Ease-out curve makes the melted chocolate feel viscous and weighty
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

  initDripSvg();

  function resize() {
    const rect = stage.getBoundingClientRect();
    const width = Math.max(rect.width, 220);
    const height = Math.max(rect.height, 220);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    if (dripSvg) {
      dripSvg.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
    }
  }

  resize();
  window.addEventListener("resize", resize);

  // Smooth interaction state
  const target = { rotY: 0, rotX: 0, rotZ: 0, ptrX: 0, ptrY: 0 };
  const current = { rotY: -0.22, rotX: 0.52, rotZ: -0.08, yOffset: 0, xOffset: 0, scale: 1 };

  function updatePointer(event) {
    if (reducedMotion) return;
    const nx = (event.clientX / window.innerWidth) * 2 - 1;
    const ny = (event.clientY / window.innerHeight) * 2 - 1;
    target.ptrX = clamp(nx, -1, 1);
    target.ptrY = clamp(ny, -1, 1);
  }

  window.addEventListener("pointermove", updatePointer, { passive: true });

  // Render first frame before hiding the fallback PNG
  cookie.rotation.set(current.rotX, current.rotY, current.rotZ);
  renderer.render(scene, camera);
  if (fallbackImg) {
    fallbackImg.hidden = true;
  }
  stage.classList.add("is-3d-ready");

  const startTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);

    // Pause WebGL draws & hide drips while user is viewing another hash route
    if (hero.hidden) {
      if (dripLayer) dripLayer.hidden = true;
      return;
    }

    const elapsed = (now - startTime) * 0.001;
    const maxScroll = Math.max(window.innerHeight * 1.15, 680);
    const scrollProgress = clamp(window.scrollY / maxScroll, 0, 1.5);

    const idleBob = reducedMotion ? 0 : Math.sin(elapsed * 1.5) * 0.08;
    const idleSpin = reducedMotion ? 0 : Math.sin(elapsed * 0.55) * 0.08;

    // Scroll drives full 3D rotation + gentle parallax movement
    const desiredRotY = -0.22 + scrollProgress * Math.PI * 2.15 + idleSpin + target.ptrX * 0.38;
    const desiredRotX = 0.52 + Math.sin(scrollProgress * Math.PI) * 0.32 + target.ptrY * 0.22;
    const desiredRotZ = -0.08 + Math.sin(scrollProgress * Math.PI * 1.4) * 0.18;

    const damping = reducedMotion ? 1 : 0.08;
    current.rotY = lerp(current.rotY, desiredRotY, damping);
    current.rotX = lerp(current.rotX, desiredRotX, damping);
    current.rotZ = lerp(current.rotZ, desiredRotZ, damping);

    cookie.rotation.set(current.rotX, current.rotY, current.rotZ);
    cookie.position.y = idleBob;

    // Move the entire stage smoothly with scroll so the cookie glides & rotates down the hero
    const desiredYOffset = Math.min(scrollProgress * 190, 260);
    const desiredXOffset = Math.sin(clamp(scrollProgress, 0, 1) * Math.PI) * 28;
    const desiredScale = 1 - clamp(scrollProgress, 0, 1) * 0.08;

    current.yOffset = lerp(current.yOffset, desiredYOffset, damping);
    current.xOffset = lerp(current.xOffset, desiredXOffset, damping);
    current.scale = lerp(current.scale, desiredScale, damping);

    stage.style.transform =
      `translate3d(${current.xOffset.toFixed(1)}px, ${current.yOffset.toFixed(1)}px, 0) ` +
      `scale(${current.scale.toFixed(3)})`;

    updateChocolateDrips(window.scrollY, elapsed);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
