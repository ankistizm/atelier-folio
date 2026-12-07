import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SPREADS, ThemePalette } from '../data/themes';
import { PlannerState, SpreadId } from '../types/planner';
import { renderSpreadPageCanvas } from './pageTextureRenderer';

export interface PageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface BookPageBounds {
  leftPage: PageRect;
  rightPage: PageRect;
  bookRect: PageRect;
}

export interface FlipRequest {
  fromSpread: SpreadId;
  toSpread: SpreadId;
  fromDate: string;
  toDate: string;
  direction: 1 | -1;
  riffle?: boolean;
  id: number;
}

interface BookSceneProps {
  state: PlannerState;
  palette: ThemePalette;
  flipRequest: FlipRequest | null;
  onFlipStart?: () => void;
  onFlipComplete: (targetSpread: SpreadId, targetDate: string) => void;
  onRequestFlip: (direction: 1 | -1) => void;
  onSelectSpread: (spread: SpreadId) => void;
  onPageBoundsChange: (bounds: BookPageBounds) => void;
}

const PAGE_W = 2.65;
const PAGE_H = 3.55;
const SPINE_PAD = 0.065;
const OUTER_PAD = 0.022;
const TOP_PAD = 0.022;
const BOTTOM_PAD = 0.022;

const NX = 48;
const NY = 26;

function spineRestingZ(s: number): number {
  return -0.068 * Math.exp(-s * 8.5);
}

function createPaperBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 120 + Math.floor((Math.random() - 0.5) * 44);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 5);
  return tex;
}

function createWoodOrStoneTexture(colorHex: string, accentHex: string, isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = accentHex;
  for (let i = 0; i < 160; i++) {
    ctx.globalAlpha = isDark ? 0.06 + Math.random() * 0.07 : 0.05 + Math.random() * 0.06;
    ctx.lineWidth = 1 + Math.random() * 2.5;
    const y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      170,
      y + (Math.random() - 0.5) * 18,
      340,
      y + (Math.random() - 0.5) * 18,
      512,
      y + (Math.random() - 0.5) * 10
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLeatherTexture(colorHex: string, trimHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  ctx.strokeStyle = trimHex;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(18, 18, 476, 476);
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPageEdgeTexture(edgeHex: string, lineHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = edgeHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = lineHex;
  for (let y = 2; y < 128; y += 4) {
    ctx.globalAlpha = 0.4 + Math.random() * 0.25;
    ctx.fillRect(0, y, 128, 1);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function applyStaticPageShape(geometry: THREE.PlaneGeometry, side: 'left' | 'right', cornerLift = 0): void {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const cols = 28;
  const rows = 8;

  for (let iy = 0; iy <= rows; iy++) {
    const v = 1 - iy / rows;
    const y = (v - 0.5) * PAGE_H;
    for (let ix = 0; ix <= cols; ix++) {
      const idx = iy * (cols + 1) + ix;
      const u = ix / cols;
      const x = side === 'left' ? -PAGE_W + u * PAGE_W : u * PAGE_W;
      const s = side === 'left' ? 1 - u : u;
      let z = spineRestingZ(s);

      if (cornerLift > 0) {
        const cornerFactor = Math.pow(s, 2.1) * Math.pow(1 - v, 2.1);
        z += cornerLift * cornerFactor * 0.19;
      }

      pos.setXYZ(idx, x, y, z);
    }
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

/**
 * Conical & inextensible paper curl deformation.
 * grabV (0..1) indicates vertical grab point (default 0.15 near bottom corner).
 */
function deformTurningPage(
  geometry: THREE.PlaneGeometry,
  progress: number,
  direction: 1 | -1,
  grabV = 0.14
): void {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const ds = PAGE_W / NX;

  for (let iy = 0; iy <= NY; iy++) {
    const v = 1 - iy / NY; // 1 top -> 0 bottom
    const yBase = (v - 0.5) * PAGE_H;
    const distFromGrab = Math.abs(v - grabV);

    let curX = 0;
    let curZ = spineRestingZ(0) + 0.006;

    for (let ix = 0; ix <= NX; ix++) {
      const k = ix;
      const s = k / NX;

      // Conical delay: outer grab corner leads, spine and opposite corner trail organically
      const delay = (1 - s) * 0.21 + distFromGrab * 0.14;
      const maxDelay = 0.35;
      const pRaw = Math.max(0, Math.min(1, (progress * (1 + maxDelay) - delay) / 1.0));
      const p = pRaw * pRaw * (3 - 2 * pRaw);

      const theta = p * Math.PI;
      // Natural curl roll near outer third + soft flutter settle near p -> 1
      const midFlight = Math.sin(p * Math.PI);
      const scrollWave = midFlight * Math.sin(s * Math.PI * 1.15) * 0.18;
      const settleBounce = p > 0.84 ? Math.sin(((p - 0.84) / 0.16) * Math.PI) * 0.018 * s : 0;

      if (k > 0) {
        curX += direction * ds * Math.cos(theta);
        curZ += ds * Math.sin(theta) + scrollWave * 0.045;
      }

      const restBlend = 1 - midFlight;
      const finalZ = curZ + restBlend * spineRestingZ(s) * 0.85 + scrollWave * 0.45 + settleBounce;
      // Subtle conical y-foreshortening as corner lifts toward viewer
      const yLift = midFlight * s * (0.5 - v) * 0.065;

      const meshIx = direction === 1 ? k : NX - k;
      const idx = iy * (NX + 1) + meshIx;
      pos.setXYZ(idx, curX, yBase + yLift, finalZ);
    }
  }

  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

export const BookScene: React.FC<BookSceneProps> = ({
  state,
  palette,
  flipRequest,
  onFlipStart,
  onFlipComplete,
  onRequestFlip,
  onSelectSpread,
  onPageBoundsChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const paletteRef = useRef(palette);
  paletteRef.current = palette;
  const callbacksRef = useRef({
    onFlipStart,
    onFlipComplete,
    onRequestFlip,
    onSelectSpread,
    onPageBoundsChange,
  });
  callbacksRef.current = {
    onFlipStart,
    onFlipComplete,
    onRequestFlip,
    onSelectSpread,
    onPageBoundsChange,
  };

  const sceneObjectsRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    baseCamZ: number;
    deskMesh: THREE.Mesh;
    coverLeft: THREE.Mesh;
    coverRight: THREE.Mesh;
    spineMesh: THREE.Mesh;
    stackLeft: THREE.Mesh;
    stackRight: THREE.Mesh;
    ribbonMesh: THREE.Mesh;
    penBody: THREE.Mesh;
    cupMesh: THREE.Mesh;
    saucerMesh: THREE.Mesh;
    lampLight: THREE.SpotLight;
    ambientLight: THREE.AmbientLight;
    tabMeshes: { mesh: THREE.Mesh; spreadId: SpreadId }[];
    staticLeftGeom: THREE.PlaneGeometry;
    staticRightGeom: THREE.PlaneGeometry;
    staticLeftMat: THREE.MeshStandardMaterial;
    staticRightMat: THREE.MeshStandardMaterial;
    leftCanvas: HTMLCanvasElement;
    rightCanvas: HTMLCanvasElement;
    leftTex: THREE.CanvasTexture;
    rightTex: THREE.CanvasTexture;
    turnGeom: THREE.PlaneGeometry;
    turnFrontMesh: THREE.Mesh;
    turnBackMesh: THREE.Mesh;
    turnFrontCanvas: HTMLCanvasElement;
    turnBackCanvas: HTMLCanvasElement;
    turnFrontTex: THREE.CanvasTexture;
    turnBackTex: THREE.CanvasTexture;
    riffleGeom: THREE.PlaneGeometry;
    riffleMesh: THREE.Mesh;
    riffleMat: THREE.MeshStandardMaterial;
    dustPoints: THREE.Points;
    flipAnim: {
      active: boolean;
      dragging: boolean;
      progress: number;
      direction: 1 | -1;
      targetSpread: SpreadId;
      targetDate: string;
      duration: number;
      elapsed: number;
      grabV: number;
      riffle: boolean;
      canceling: boolean;
    };
    hoverCorner: 'left' | 'right' | null;
    cornerLiftLeft: number;
    cornerLiftRight: number;
    emitBounds: () => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const initialPalette = paletteRef.current;
    scene.background = new THREE.Color(initialPalette.sceneBg);

    const camera = new THREE.PerspectiveCamera(34, container.clientWidth / container.clientHeight, 0.1, 40);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(initialPalette.ambientColor, initialPalette.ambientIntensity);
    scene.add(ambientLight);

    const fillLight = new THREE.DirectionalLight('#ffffff', 0.42);
    fillLight.position.set(2.5, -1.5, 5.5);
    scene.add(fillLight);

    const lampLight = new THREE.SpotLight(
      initialPalette.lampColor,
      initialPalette.lampIntensity * 14,
      22,
      Math.PI / 3.4,
      0.55,
      1.2
    );
    lampLight.position.set(-2.9, 3.2, 5.8);
    lampLight.castShadow = true;
    lampLight.shadow.mapSize.width = 1024;
    lampLight.shadow.mapSize.height = 1024;
    lampLight.shadow.bias = -0.0005;
    scene.add(lampLight);
    scene.add(lampLight.target);
    lampLight.target.position.set(0, 0, 0);

    // Desk
    const deskGeom = new THREE.PlaneGeometry(24, 16);
    const deskTex = createWoodOrStoneTexture(
      initialPalette.deskColor,
      initialPalette.deskAccent,
      initialPalette.isDarkPaper
    );
    const deskMat = new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.84, metalness: 0.05 });
    const deskMesh = new THREE.Mesh(deskGeom, deskMat);
    deskMesh.position.z = -0.31;
    deskMesh.receiveShadow = true;
    scene.add(deskMesh);

    const bookGroup = new THREE.Group();
    scene.add(bookGroup);

    // Covers
    const leatherTex = createLeatherTexture(initialPalette.coverColor, initialPalette.coverTrim);
    const coverMat = new THREE.MeshStandardMaterial({ map: leatherTex, roughness: 0.65, metalness: 0.08 });
    const coverGeom = new THREE.BoxGeometry(PAGE_W + 0.16, PAGE_H + 0.24, 0.055);

    const coverLeft = new THREE.Mesh(coverGeom, coverMat);
    coverLeft.position.set(-PAGE_W / 2 - 0.07, 0, -0.235);
    coverLeft.castShadow = true;
    coverLeft.receiveShadow = true;
    bookGroup.add(coverLeft);

    const coverRight = new THREE.Mesh(coverGeom, coverMat);
    coverRight.position.set(PAGE_W / 2 + 0.07, 0, -0.235);
    coverRight.castShadow = true;
    coverRight.receiveShadow = true;
    bookGroup.add(coverRight);

    const spineMat = new THREE.MeshStandardMaterial({
      color: initialPalette.spineColor,
      roughness: 0.62,
      metalness: 0.1,
    });
    const spineMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, PAGE_H + 0.24, 0.065), spineMat);
    spineMesh.position.set(0, 0, -0.245);
    spineMesh.castShadow = true;
    bookGroup.add(spineMesh);

    // Brass Corners
    const brassMat = new THREE.MeshStandardMaterial({
      color: initialPalette.coverTrim,
      metalness: 0.85,
      roughness: 0.26,
    });
    const cornerGeom = new THREE.BoxGeometry(0.16, 0.16, 0.068);
    [
      [-PAGE_W - 0.09, PAGE_H / 2 + 0.06],
      [-PAGE_W - 0.09, -PAGE_H / 2 - 0.06],
      [PAGE_W + 0.09, PAGE_H / 2 + 0.06],
      [PAGE_W + 0.09, -PAGE_H / 2 - 0.06],
    ].forEach(([cx, cy]) => {
      const cMesh = new THREE.Mesh(cornerGeom, brassMat);
      cMesh.position.set(cx, cy, -0.232);
      bookGroup.add(cMesh);
    });

    // Stacks
    const edgeTex = createPageEdgeTexture(initialPalette.paperEdgeColor, initialPalette.paperLineColor);
    const stackMat = new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.88, metalness: 0.0 });
    const stackGeom = new THREE.BoxGeometry(PAGE_W, PAGE_H - 0.02, 0.14);

    const stackLeft = new THREE.Mesh(stackGeom, stackMat);
    stackLeft.position.set(-PAGE_W / 2, 0, -0.14);
    stackLeft.castShadow = true;
    stackLeft.receiveShadow = true;
    bookGroup.add(stackLeft);

    const stackRight = new THREE.Mesh(stackGeom, stackMat);
    stackRight.position.set(PAGE_W / 2, 0, -0.14);
    stackRight.castShadow = true;
    stackRight.receiveShadow = true;
    bookGroup.add(stackRight);

    // 6 Protruding Section Tabs
    const tabMeshes: { mesh: THREE.Mesh; spreadId: SpreadId }[] = [];
    const tabHeight = 0.44;
    const tabGap = 0.09;
    const totalTabsH = SPREADS.length * tabHeight + (SPREADS.length - 1) * tabGap;
    const startY = totalTabsH / 2 - tabHeight / 2;

    SPREADS.forEach((sp, idx) => {
      const tCanvas = document.createElement('canvas');
      tCanvas.width = 64;
      tCanvas.height = 148;
      const tCtx = tCanvas.getContext('2d')!;
      tCtx.fillStyle = sp.tabColor;
      tCtx.fillRect(0, 0, 64, 148);
      tCtx.save();
      tCtx.translate(38, 74);
      tCtx.rotate(-Math.PI / 2);
      tCtx.fillStyle = '#fdfaf4';
      tCtx.font = '700 15px "JetBrains Mono", monospace';
      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';
      tCtx.fillText(sp.shortLabel, 0, 0);
      tCtx.restore();

      const tTex = new THREE.CanvasTexture(tCanvas);
      tTex.colorSpace = THREE.SRGBColorSpace;
      const tMat = new THREE.MeshStandardMaterial({ map: tTex, roughness: 0.55 });
      const tGeom = new THREE.BoxGeometry(0.18, tabHeight, 0.018);
      const tMesh = new THREE.Mesh(tGeom, tMat);
      tMesh.position.set(PAGE_W + 0.075, startY - idx * (tabHeight + tabGap), -0.09);
      tMesh.castShadow = true;
      tMesh.userData = { spreadId: sp.id };
      tMesh.visible = stateRef.current.setupCompleted;
      bookGroup.add(tMesh);
      tabMeshes.push({ mesh: tMesh, spreadId: sp.id });
    });

    // Silk Ribbon
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: initialPalette.ribbonColor,
      roughness: 0.48,
      side: THREE.DoubleSide,
    });
    const ribbonMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.65, 2, 8), ribbonMat);
    ribbonMesh.position.set(0.02, -PAGE_H / 2 - 0.24, -0.11);
    ribbonMesh.rotation.z = 0.08;
    ribbonMesh.castShadow = true;
    bookGroup.add(ribbonMesh);

    // Espresso Cup
    const cupGroup = new THREE.Group();
    cupGroup.position.set(-PAGE_W - 0.85, PAGE_H / 2 - 0.35, -0.28);
    const cupMat = new THREE.MeshStandardMaterial({ color: initialPalette.cupColor, roughness: 0.3, metalness: 0.05 });
    const saucerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.04, 32), cupMat);
    saucerMesh.rotation.x = Math.PI / 2;
    saucerMesh.castShadow = true;
    saucerMesh.receiveShadow = true;
    cupGroup.add(saucerMesh);

    const cupMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.22, 32), cupMat);
    cupMesh.rotation.x = Math.PI / 2;
    cupMesh.position.z = 0.12;
    cupMesh.castShadow = true;
    cupGroup.add(cupMesh);

    const coffeeSurface = new THREE.Mesh(
      new THREE.CircleGeometry(0.225, 28),
      new THREE.MeshStandardMaterial({ color: '#3b2012', roughness: 0.2 })
    );
    coffeeSurface.position.z = 0.232;
    cupGroup.add(coffeeSurface);
    scene.add(cupGroup);

    // Fountain Pen
    const penGroup = new THREE.Group();
    penGroup.position.set(PAGE_W + 0.72, -0.25, -0.24);
    penGroup.rotation.z = -0.14;
    const penBodyMat = new THREE.MeshStandardMaterial({
      color: initialPalette.penBodyColor,
      roughness: 0.25,
      metalness: 0.45,
    });
    const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.25, 20), penBodyMat);
    penBody.castShadow = true;
    penGroup.add(penBody);
    const penNib = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.28, 20), brassMat);
    penNib.position.y = 1.26;
    penNib.castShadow = true;
    penGroup.add(penNib);
    const penClip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.65, 0.04), brassMat);
    penClip.position.set(0.06, -0.42, 0.02);
    penGroup.add(penClip);
    scene.add(penGroup);

    // Dust motes
    const dustCount = 45;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 9;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      dustPositions[i * 3 + 2] = 0.4 + Math.random() * 2.2;
    }
    const dustGeom = new THREE.BufferGeometry();
    dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: initialPalette.lampColor,
      size: 0.028,
      transparent: true,
      opacity: 0.26,
    });
    const dustPoints = new THREE.Points(dustGeom, dustMat);
    scene.add(dustPoints);

    // Paper Bump Map for real fiber lighting during curls
    const paperBump = createPaperBumpTexture();

    // Static Open Pages
    const leftCanvas = document.createElement('canvas');
    const rightCanvas = document.createElement('canvas');
    renderSpreadPageCanvas(leftCanvas, stateRef.current, initialPalette, stateRef.current.activeSpread, 'left');
    renderSpreadPageCanvas(rightCanvas, stateRef.current, initialPalette, stateRef.current.activeSpread, 'right');

    const leftTex = new THREE.CanvasTexture(leftCanvas);
    leftTex.colorSpace = THREE.SRGBColorSpace;
    leftTex.anisotropy = 4;
    const rightTex = new THREE.CanvasTexture(rightCanvas);
    rightTex.colorSpace = THREE.SRGBColorSpace;
    rightTex.anisotropy = 4;

    const staticLeftGeom = new THREE.PlaneGeometry(PAGE_W, PAGE_H, 28, 8);
    applyStaticPageShape(staticLeftGeom, 'left');
    const staticLeftMat = new THREE.MeshStandardMaterial({
      map: leftTex,
      bumpMap: paperBump,
      bumpScale: 0.008,
      roughness: 0.9,
      metalness: 0.0,
    });
    const staticLeftMesh = new THREE.Mesh(staticLeftGeom, staticLeftMat);
    staticLeftMesh.receiveShadow = true;
    bookGroup.add(staticLeftMesh);

    const staticRightGeom = new THREE.PlaneGeometry(PAGE_W, PAGE_H, 28, 8);
    applyStaticPageShape(staticRightGeom, 'right');
    const staticRightMat = new THREE.MeshStandardMaterial({
      map: rightTex,
      bumpMap: paperBump,
      bumpScale: 0.008,
      roughness: 0.9,
      metalness: 0.0,
    });
    const staticRightMesh = new THREE.Mesh(staticRightGeom, staticRightMat);
    staticRightMesh.receiveShadow = true;
    bookGroup.add(staticRightMesh);

    // Primary Turning Page Mesh
    const turnFrontCanvas = document.createElement('canvas');
    const turnBackCanvas = document.createElement('canvas');
    const turnFrontTex = new THREE.CanvasTexture(turnFrontCanvas);
    turnFrontTex.colorSpace = THREE.SRGBColorSpace;
    turnFrontTex.anisotropy = 4;

    const turnBackTex = new THREE.CanvasTexture(turnBackCanvas);
    turnBackTex.colorSpace = THREE.SRGBColorSpace;
    turnBackTex.anisotropy = 4;
    turnBackTex.wrapS = THREE.RepeatWrapping;
    turnBackTex.repeat.set(-1, 1);
    turnBackTex.offset.set(1, 0);

    const turnGeom = new THREE.PlaneGeometry(PAGE_W, PAGE_H, NX, NY);
    const turnFrontMat = new THREE.MeshStandardMaterial({
      map: turnFrontTex,
      bumpMap: paperBump,
      bumpScale: 0.01,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.FrontSide,
    });
    const turnBackMat = new THREE.MeshStandardMaterial({
      map: turnBackTex,
      bumpMap: paperBump,
      bumpScale: 0.01,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.BackSide,
    });

    const turnFrontMesh = new THREE.Mesh(turnGeom, turnFrontMat);
    turnFrontMesh.castShadow = true;
    turnFrontMesh.receiveShadow = true;
    turnFrontMesh.visible = false;
    bookGroup.add(turnFrontMesh);

    const turnBackMesh = new THREE.Mesh(turnGeom, turnBackMat);
    turnBackMesh.castShadow = true;
    turnBackMesh.receiveShadow = true;
    turnBackMesh.visible = false;
    bookGroup.add(turnBackMesh);

    // Secondary Trailing Riffle Page Mesh (for multi-day / tab jumps)
    const riffleGeom = new THREE.PlaneGeometry(PAGE_W, PAGE_H, NX, NY);
    const riffleMat = new THREE.MeshStandardMaterial({
      color: initialPalette.paperColor,
      bumpMap: paperBump,
      bumpScale: 0.008,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const riffleMesh = new THREE.Mesh(riffleGeom, riffleMat);
    riffleMesh.castShadow = true;
    riffleMesh.receiveShadow = true;
    riffleMesh.visible = false;
    bookGroup.add(riffleMesh);

    const computeBaseCamZ = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      const vFov = (camera.fov * Math.PI) / 180;
      const tanHalf = Math.tan(vFov / 2);
      const neededHalfH = (PAGE_H + 0.92) / 2;
      const neededHalfW = (PAGE_W * 2 + 1.15) / 2;
      return Math.max(neededHalfH / tanHalf, neededHalfW / (tanHalf * aspect));
    };

    const projectRect = (xMin: number, xMax: number, yMin: number, yMax: number, w: number, h: number): PageRect => {
      const tl = new THREE.Vector3(xMin, yMax, 0).project(camera);
      const br = new THREE.Vector3(xMax, yMin, 0).project(camera);
      const left = ((tl.x + 1) / 2) * w;
      const top = ((1 - tl.y) / 2) * h;
      const right = ((br.x + 1) / 2) * w;
      const bottom = ((1 - br.y) / 2) * h;
      return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
    };

    const emitBounds = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.updateMatrixWorld();
      const leftPage = projectRect(-PAGE_W + OUTER_PAD, -SPINE_PAD, -PAGE_H / 2 + BOTTOM_PAD, PAGE_H / 2 - TOP_PAD, w, h);
      const rightPage = projectRect(SPINE_PAD, PAGE_W - OUTER_PAD, -PAGE_H / 2 + BOTTOM_PAD, PAGE_H / 2 - TOP_PAD, w, h);
      const bookRect = projectRect(-PAGE_W - 0.14, PAGE_W + 0.14, -PAGE_H / 2 - 0.1, PAGE_H / 2 + 0.1, w, h);
      callbacksRef.current.onPageBoundsChange({ leftPage, rightPage, bookRect });
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const z = computeBaseCamZ(w, h);
      if (sceneObjectsRef.current) sceneObjectsRef.current.baseCamZ = z;
      camera.position.set(0, 0.08, z);
      camera.lookAt(0, 0.04, 0);
      emitBounds();
    };

    const baseCamZ = computeBaseCamZ(container.clientWidth, container.clientHeight);
    camera.position.set(0, 0.08, baseCamZ);
    camera.lookAt(0, 0.04, 0);

    const flipAnim = {
      active: false,
      dragging: false,
      progress: 0,
      direction: 1 as 1 | -1,
      targetSpread: stateRef.current.activeSpread,
      targetDate: stateRef.current.selectedDate,
      duration: 0.78,
      elapsed: 0,
      grabV: 0.14,
      riffle: false,
      canceling: false,
    };

    sceneObjectsRef.current = {
      scene,
      camera,
      renderer,
      baseCamZ,
      deskMesh,
      coverLeft,
      coverRight,
      spineMesh,
      stackLeft,
      stackRight,
      ribbonMesh,
      penBody,
      cupMesh,
      saucerMesh,
      lampLight,
      ambientLight,
      tabMeshes,
      staticLeftGeom,
      staticRightGeom,
      staticLeftMat,
      staticRightMat,
      leftCanvas,
      rightCanvas,
      leftTex,
      rightTex,
      turnGeom,
      turnFrontMesh,
      turnBackMesh,
      turnFrontCanvas,
      turnBackCanvas,
      turnFrontTex,
      turnBackTex,
      riffleGeom,
      riffleMesh,
      riffleMat,
      dustPoints,
      flipAnim,
      hoverCorner: null,
      cornerLiftLeft: 0,
      cornerLiftRight: 0,
      emitBounds,
    };

    emitBounds();
    window.addEventListener('resize', handleResize);

    // Raycaster for 3D tabs & corner hover/click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const getPointerNDC = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const obj = sceneObjectsRef.current;
      if (!obj || obj.flipAnim.active) return;
      getPointerNDC(e);
      raycaster.setFromCamera(pointer, camera);

      const visibleTabs = obj.tabMeshes.filter((t) => t.mesh.visible).map((t) => t.mesh);
      const tabHits = raycaster.intersectObjects(visibleTabs);
      if (tabHits.length > 0) {
        renderer.domElement.style.cursor = 'pointer';
        obj.hoverCorner = null;
        return;
      }

      const pageHits = raycaster.intersectObjects([staticRightMesh, staticLeftMesh]);
      if (pageHits.length > 0) {
        const hit = pageHits[0];
        const pt = hit.point;
        if (hit.object === staticRightMesh && pt.x > PAGE_W - 0.65 && pt.y < -PAGE_H / 2 + 0.65) {
          obj.hoverCorner = 'right';
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
        if (hit.object === staticLeftMesh && pt.x < -PAGE_W + 0.65 && pt.y < -PAGE_H / 2 + 0.65) {
          obj.hoverCorner = 'left';
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
      }
      obj.hoverCorner = null;
      renderer.domElement.style.cursor = 'default';
    };

    const onPointerDown = (e: PointerEvent) => {
      const obj = sceneObjectsRef.current;
      if (!obj || obj.flipAnim.active) return;
      getPointerNDC(e);
      raycaster.setFromCamera(pointer, camera);

      const visibleTabs = obj.tabMeshes.filter((t) => t.mesh.visible).map((t) => t.mesh);
      const tabHits = raycaster.intersectObjects(visibleTabs);
      if (tabHits.length > 0) {
        const spreadId = tabHits[0].object.userData.spreadId as SpreadId;
        callbacksRef.current.onSelectSpread(spreadId);
        return;
      }

      const pageHits = raycaster.intersectObjects([staticRightMesh, staticLeftMesh]);
      if (pageHits.length > 0) {
        const hit = pageHits[0];
        const pt = hit.point;
        if (hit.object === staticRightMesh && pt.x > PAGE_W - 0.68 && pt.y < -PAGE_H / 2 + 0.68) {
          callbacksRef.current.onRequestFlip(1);
        } else if (hit.object === staticLeftMesh && pt.x < -PAGE_W + 0.68 && pt.y < -PAGE_H / 2 + 0.68) {
          callbacksRef.current.onRequestFlip(-1);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const obj = sceneObjectsRef.current;
      if (!obj) return;

      const tSec = now * 0.001;
      obj.ribbonMesh.rotation.z = 0.08 + Math.sin(tSec * 1.1) * 0.025;
      const dPos = obj.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        const y = dPos.getY(i) + dt * 0.03;
        dPos.setY(i, y > 3 ? -3 : y);
      }
      dPos.needsUpdate = true;

      // Subtle corner peel on hover
      const targetLeft = obj.hoverCorner === 'left' ? 1 : 0;
      const targetRight = obj.hoverCorner === 'right' ? 1 : 0;
      if (Math.abs(obj.cornerLiftLeft - targetLeft) > 0.005 || Math.abs(obj.cornerLiftRight - targetRight) > 0.005) {
        obj.cornerLiftLeft += (targetLeft - obj.cornerLiftLeft) * Math.min(1, dt * 12);
        obj.cornerLiftRight += (targetRight - obj.cornerLiftRight) * Math.min(1, dt * 12);
        applyStaticPageShape(obj.staticLeftGeom, 'left', obj.cornerLiftLeft);
        applyStaticPageShape(obj.staticRightGeom, 'right', obj.cornerLiftRight);
      }

      if (obj.flipAnim.active) {
        obj.flipAnim.elapsed += dt;
        const linearT = Math.min(1, obj.flipAnim.elapsed / obj.flipAnim.duration);
        // Smooth asymmetric ease: crisp lift-off, graceful float, soft settle
        const eased = linearT < 0.5 ? 4 * linearT * linearT * linearT : 1 - Math.pow(-2 * linearT + 2, 3) / 2;
        obj.flipAnim.progress = eased;

        deformTurningPage(obj.turnGeom, eased, obj.flipAnim.direction, obj.flipAnim.grabV);

        if (obj.flipAnim.riffle) {
          const riffleT = Math.max(0, Math.min(1, (eased - 0.14) / 0.86));
          obj.riffleMesh.visible = riffleT > 0.01 && riffleT < 0.99;
          if (obj.riffleMesh.visible) {
            deformTurningPage(obj.riffleGeom, riffleT, obj.flipAnim.direction, 0.28);
          }
        } else {
          obj.riffleMesh.visible = false;
        }

        // Dynamic camera perspective tilt during page turn so 3D arch & shadow feel tangible
        const arc = Math.sin(eased * Math.PI);
        camera.position.set(obj.flipAnim.direction * -arc * 0.18, 0.08 - arc * 0.82, obj.baseCamZ + arc * 0.36);
        camera.lookAt(0, 0.04, 0);

        if (linearT >= 1) {
          obj.flipAnim.active = false;
          obj.turnFrontMesh.visible = false;
          obj.turnBackMesh.visible = false;
          obj.riffleMesh.visible = false;
          camera.position.set(0, 0.08, obj.baseCamZ);
          camera.lookAt(0, 0.04, 0);
          callbacksRef.current.onFlipComplete(obj.flipAnim.targetSpread, obj.flipAnim.targetDate);
        }
      }

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Theme updates
  useEffect(() => {
    const obj = sceneObjectsRef.current;
    if (!obj) return;

    obj.scene.background = new THREE.Color(palette.sceneBg);
    obj.lampLight.color.set(palette.lampColor);
    obj.lampLight.intensity = palette.lampIntensity * 14;
    obj.ambientLight.color.set(palette.ambientColor);
    obj.ambientLight.intensity = palette.ambientIntensity;

    const deskTex = createWoodOrStoneTexture(palette.deskColor, palette.deskAccent, palette.isDarkPaper);
    (obj.deskMesh.material as THREE.MeshStandardMaterial).map = deskTex;
    (obj.deskMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

    const leatherTex = createLeatherTexture(palette.coverColor, palette.coverTrim);
    (obj.coverLeft.material as THREE.MeshStandardMaterial).map = leatherTex;
    (obj.coverLeft.material as THREE.MeshStandardMaterial).needsUpdate = true;

    (obj.spineMesh.material as THREE.MeshStandardMaterial).color.set(palette.spineColor);
    (obj.ribbonMesh.material as THREE.MeshStandardMaterial).color.set(palette.ribbonColor);
    (obj.penBody.material as THREE.MeshStandardMaterial).color.set(palette.penBodyColor);
    (obj.cupMesh.material as THREE.MeshStandardMaterial).color.set(palette.cupColor);
    (obj.saucerMesh.material as THREE.MeshStandardMaterial).color.set(palette.cupColor);
    obj.riffleMat.color.set(palette.paperColor);

    const edgeTex = createPageEdgeTexture(palette.paperEdgeColor, palette.paperLineColor);
    (obj.stackLeft.material as THREE.MeshStandardMaterial).map = edgeTex;
    (obj.stackLeft.material as THREE.MeshStandardMaterial).needsUpdate = true;

    (obj.dustPoints.material as THREE.PointsMaterial).color.set(palette.lampColor);
  }, [palette]);

  // Keep static pages & tab visibility synced
  useEffect(() => {
    const obj = sceneObjectsRef.current;
    if (!obj || obj.flipAnim.active) return;

    renderSpreadPageCanvas(obj.leftCanvas, state, palette, state.activeSpread, 'left', state.selectedDate);
    renderSpreadPageCanvas(obj.rightCanvas, state, palette, state.activeSpread, 'right', state.selectedDate);
    obj.leftTex.needsUpdate = true;
    obj.rightTex.needsUpdate = true;

    const idx = SPREADS.findIndex((s) => s.id === state.activeSpread);
    const ratio = idx / Math.max(1, SPREADS.length - 1);
    obj.stackLeft.scale.z = 0.6 + ratio * 0.65;
    obj.stackRight.scale.z = 1.25 - ratio * 0.65;

    obj.tabMeshes.forEach(({ mesh, spreadId }) => {
      mesh.visible = state.setupCompleted;
      mesh.position.x = spreadId === state.activeSpread ? PAGE_W + 0.12 : PAGE_W + 0.065;
    });
  }, [state, palette]);

  // Execute 3D Page Flip when flipRequest triggers
  useEffect(() => {
    const obj = sceneObjectsRef.current;
    if (!obj || !flipRequest) return;

    const { fromSpread, toSpread, fromDate, toDate, direction, riffle } = flipRequest;
    if (fromSpread === toSpread && fromDate === toDate) return;

    const st = stateRef.current;
    const pal = paletteRef.current;

    if (direction === 1) {
      renderSpreadPageCanvas(obj.leftCanvas, st, pal, fromSpread, 'left', fromDate);
      renderSpreadPageCanvas(obj.rightCanvas, st, pal, toSpread, 'right', toDate);
      renderSpreadPageCanvas(obj.turnFrontCanvas, st, pal, fromSpread, 'right', fromDate);
      renderSpreadPageCanvas(obj.turnBackCanvas, st, pal, toSpread, 'left', toDate);
    } else {
      renderSpreadPageCanvas(obj.leftCanvas, st, pal, toSpread, 'left', toDate);
      renderSpreadPageCanvas(obj.rightCanvas, st, pal, fromSpread, 'right', fromDate);
      renderSpreadPageCanvas(obj.turnFrontCanvas, st, pal, fromSpread, 'left', fromDate);
      renderSpreadPageCanvas(obj.turnBackCanvas, st, pal, toSpread, 'right', toDate);
    }

    obj.leftTex.needsUpdate = true;
    obj.rightTex.needsUpdate = true;
    obj.turnFrontTex.needsUpdate = true;
    obj.turnBackTex.needsUpdate = true;

    obj.hoverCorner = null;
    obj.cornerLiftLeft = 0;
    obj.cornerLiftRight = 0;
    applyStaticPageShape(obj.staticLeftGeom, 'left', 0);
    applyStaticPageShape(obj.staticRightGeom, 'right', 0);

    deformTurningPage(obj.turnGeom, 0, direction, 0.14);
    obj.turnFrontMesh.visible = true;
    obj.turnBackMesh.visible = true;

    obj.flipAnim.active = true;
    obj.flipAnim.direction = direction;
    obj.flipAnim.targetSpread = toSpread;
    obj.flipAnim.targetDate = toDate;
    obj.flipAnim.duration = riffle ? 0.86 : 0.74;
    obj.flipAnim.elapsed = 0;
    obj.flipAnim.progress = 0;
    obj.flipAnim.riffle = Boolean(riffle);

    callbacksRef.current.onFlipStart?.();
  }, [flipRequest]);

  return <div ref={containerRef} className="book-canvas-container" aria-hidden="true" />;
};
