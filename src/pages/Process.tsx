import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { GoogleGenAI } from "@google/genai";

export function ProcessPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(true);
  const [materialListVisible, setMaterialListVisible] = useState(false);
  const [colorCountText, setColorCountText] = useState('');
  const [colorSwatches, setColorSwatches] = useState<{ color: string, pct: string }[]>([]);
  const [invertHint, setInvertHint] = useState("(当前：黑色为粉末凹槽，白色为纯金凸起)");
  const [invertHintColor, setInvertHintColor] = useState("#888");
  const [exposure, setExposure] = useState(0.5);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const coasterRef = useRef<THREE.Mesh | null>(null);
  const topMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const particleSystemRef = useRef<THREE.Points | null>(null);
  const glueMeshRef = useRef<THREE.Mesh | null>(null);
  const glueMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const aiPreviewImgRef = useRef<HTMLImageElement | null>(null);
  
  // State for Three.js logic
  const stateRef = useRef({
    scrollY: 0,
    scrollPercent: 0,
    targetRotationX: 0,
    targetRotationY: 0,
    targetZ: 0,
    mouseX: 0,
    mouseY: 0,
    isFinished: false,
    isDragging: false,
    previousMousePosition: { x: 0, y: 0 },
    dragRotationX: 0,
    dragRotationY: 0,
    currentBaseCanvas: null as HTMLCanvasElement | null,
    isInverted: false,
    currentColorCanvas: null as HTMLCanvasElement | null,
    particleCount: 0,
    posArray: null as Float32Array | null,
    targetPosArray: null as Float32Array | null,
    startPosArray: null as Float32Array | null,
    particleTimingArray: null as Float32Array | null,
    autoParticleProgress: 0,
    glueProgress: 0,
    time: 0,
    heartbeat: 0,
    lastScrollTime: 0,
  });

  const generateEnamelParticles = (sourceCanvas: HTMLCanvasElement) => {
    if (particleSystemRef.current && coasterRef.current) {
      coasterRef.current.remove(particleSystemRef.current);
    }
    const ctx = sourceCanvas.getContext('2d');
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height).data;
    
    let colorData: Uint8ClampedArray | null = null;
    if (stateRef.current.currentColorCanvas) {
      const colorCtx = stateRef.current.currentColorCanvas.getContext('2d');
      if (colorCtx) {
        colorData = colorCtx.getImageData(0, 0, 1024, 1024).data;
      }
    }

    const tempStarts: number[] = [];
    const tempTargets: number[] = [];
    const tempColors: number[] = [];
    const tempTimings: number[] = []; 
    const defaultGoldColor = new THREE.Color(0xff6a00); 
    const step = 3; 
    
    for(let y = 0; y < sourceCanvas.height; y += step) {
      for(let x = 0; x < sourceCanvas.width; x += step) {
        const i = (y * sourceCanvas.width + x) * 4;
        const r = imgData[i];
        const alpha = imgData[i+3];

        if (r < 100 && alpha > 128) {
          for(let p = 0; p < 3; p++) { 
            const jitterX = x + (Math.random() - 0.5) * step;
            const jitterY = y + (Math.random() - 0.5) * step;
            const px = (jitterX / sourceCanvas.width - 0.5) * 10;
            const pz = (jitterY / sourceCanvas.height - 0.5) * 10; 
            
            const targetY = -0.04 + Math.random() * 0.12; 
            tempTargets.push(px, targetY, pz);

            const startX = px + (Math.random() - 0.5) * 40;
            const startY = 15 + Math.random() * 20; 
            const startZ = pz + (Math.random() - 0.5) * 40;
            tempStarts.push(startX, startY, startZ);
            tempTimings.push(Math.random() * 0.5);

            let finalR, finalG, finalB;
            if (colorData) {
              finalR = colorData[i] / 255;
              finalG = colorData[i+1] / 255;
              finalB = colorData[i+2] / 255;
            } else {
              finalR = defaultGoldColor.r;
              finalG = defaultGoldColor.g;
              finalB = defaultGoldColor.b;
            }
            
            const variation = (Math.random() - 0.5) * 0.15;
            tempColors.push(
              Math.max(0, Math.min(1, finalR + variation)), 
              Math.max(0, Math.min(1, finalG + variation)), 
              Math.max(0, Math.min(1, finalB + variation))
            );
          }
        }
      }
    }

    stateRef.current.particleCount = tempTargets.length / 3;
    stateRef.current.startPosArray = new Float32Array(tempStarts);
    stateRef.current.targetPosArray = new Float32Array(tempTargets);
    stateRef.current.particleTimingArray = new Float32Array(tempTimings);
    stateRef.current.posArray = new Float32Array(tempStarts); 

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(stateRef.current.posArray, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tempColors), 3));

    const ptCanvas = document.createElement('canvas');
    ptCanvas.width = 32;
    ptCanvas.height = 32;
    const ptCtx = ptCanvas.getContext('2d');
    if (ptCtx) {
      ptCtx.beginPath();
      ptCtx.arc(16, 16, 14, 0, Math.PI * 2);
      ptCtx.fillStyle = '#FFFFFF';
      ptCtx.fill();
    }
    
    const particleSystem = new THREE.Points(geometry, new THREE.PointsMaterial({
      size: 0.035,
      map: new THREE.CanvasTexture(ptCanvas),
      alphaTest: 0.5,     
      vertexColors: true,
      transparent: false,
      opacity: 1.0,
      sizeAttenuation: true
    }));
    particleSystem.visible = false;
    particleSystemRef.current = particleSystem;
    if (coasterRef.current) {
      coasterRef.current.add(particleSystem);
    }
  };

  const updateTextureAndParticles = () => {
    const state = stateRef.current;
    if (!state.currentBaseCanvas) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(state.currentBaseCanvas, 0, 0);
    
    if (state.isInverted) {
      const imgData = ctx.getImageData(0, 0, 1024, 1024);
      for (let i = 0; i < imgData.data.length; i += 4) {
        imgData.data[i] = 255 - imgData.data[i];
        imgData.data[i+1] = 255 - imgData.data[i+1];
        imgData.data[i+2] = 255 - imgData.data[i+2];
      }
      ctx.putImageData(imgData, 0, 0);
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    if (topMaterialRef.current) {
      topMaterialRef.current.displacementMap = texture;
      topMaterialRef.current.alphaMap = texture;
      topMaterialRef.current.needsUpdate = true;
    }
    
    generateEnamelParticles(canvas);
  };

  useEffect(() => {
    if (!containerRef.current) return;

    // Force scroll unlocking on mount
    const originalHtmlOverflow = document.documentElement.style.overflow;
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlHeight = document.documentElement.style.height;
    const originalBodyHeight = document.body.style.height;

    document.documentElement.style.overflow = 'auto';
    document.body.style.overflow = 'auto';
    document.documentElement.style.height = 'auto';
    document.body.style.height = 'auto';

    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    // Cleanup existing canvas to prevent duplicates
    if (containerRef.current) {
      containerRef.current.innerHTML = '';
    }

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const width = containerRef.current!.clientWidth;
    const height = containerRef.current!.clientHeight;
    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
    camera.position.z = 20;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.domElement.id = 'process-three-canvas';
    rendererRef.current = renderer;
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio); // Maximize sharpness
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.5;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    
    containerRef.current!.appendChild(renderer.domElement);

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 2048;
    bumpCanvas.height = 2048;
    const ctx = bumpCanvas.getContext('2d');

    function drawDefaultBump() {
      if (!ctx) return;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 2048, 2048);
      ctx.save();
      ctx.translate(1024, 1024);
      
      // Sharp but anti-aliased lines with slightly more blur to kill Moiré
      ctx.lineWidth = 32;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      
      // Increased blur significantly to kill Moiré at 2048px
      ctx.shadowColor = '#FFFFFF';
      ctx.shadowBlur = 12;

      ctx.beginPath(); ctx.arc(0, 0, 960, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 720, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 360, 0, Math.PI * 2); ctx.stroke();
      
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath(); ctx.moveTo(0, 360); ctx.quadraticCurveTo(300, 540, 0, 720); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 720); ctx.quadraticCurveTo(160, 840, 0, 960); ctx.stroke();
      }
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(200, 180, 0, 360); ctx.stroke();
      }
      ctx.restore();

      // Mask the outer edge
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = 'destination-in';
      ctx.beginPath();
      ctx.arc(1024, 1024, 1000, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    drawDefaultBump();
    stateRef.current.currentBaseCanvas = bumpCanvas;
    const defaultTexture = new THREE.CanvasTexture(bumpCanvas);
    defaultTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    defaultTexture.minFilter = THREE.LinearMipmapLinearFilter;
    defaultTexture.magFilter = THREE.LinearFilter;
    defaultTexture.generateMipmaps = true;
    
    const geometry = new THREE.BoxGeometry(10, 0.2, 10, 256, 1, 256); 
    const goldParams = { color: 0xffb800, roughness: 0.3, metalness: 1.0, side: THREE.FrontSide };
    const goldMaterial = new THREE.MeshStandardMaterial(goldParams);
    
    const topMaterial = new THREE.MeshStandardMaterial({
      ...goldParams,
      displacementMap: defaultTexture,
      displacementScale: 0.15, // Physical height for decorations
      alphaMap: defaultTexture,
      alphaTest: 0.3,  // Lower to allow more soft edges to blend smoothly
      transparent: true,
      metalness: 1.0,
      roughness: 0.2
    });
    topMaterialRef.current = topMaterial;

    const materials = [goldMaterial, goldMaterial, topMaterial, goldMaterial, goldMaterial, goldMaterial];
    const coaster = new THREE.Mesh(geometry, materials);
    coasterRef.current = coaster;
    scene.add(coaster);

    const innerFloorGeo = new THREE.PlaneGeometry(9.98, 9.98, 128, 128); 
    const innerFloorMat = new THREE.MeshStandardMaterial({
      color: 0x8a6d3b, // Brass color, similar to gold but darker
      roughness: 0.6, 
      metalness: 0.4,
      displacementMap: defaultTexture,
      displacementScale: 0.05 // Subtle physical texture on the floor itself
    });
    const innerFloor = new THREE.Mesh(innerFloorGeo, innerFloorMat);
    innerFloor.rotation.x = -Math.PI / 2;
    innerFloor.position.y = -0.05; // Significantly lowered for more observable physical depth
    coaster.add(innerFloor);
    // AB Glue Layer - 10.02 size with 5.1 logical boundary to ensure thickness at the very edge
    const glueGeo = new THREE.BoxGeometry(10.02, 0.2, 10.02, 256, 1, 256); 
    const glueMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      roughness: 0.0,
      metalness: 0.0,
      transmission: 1.0,
      thickness: 0.02,      // Very thin to prevent magnification/blurring
      ior: 1.05,            // Near-air IOR to avoid lens effect while keeping gloss
      reflectivity: 0.5,
      envMapIntensity: 1.0, 
      clearcoat: 1.0,
      clearcoatRoughness: 0.0,
      attenuationColor: new THREE.Color(0xffffff),
      attenuationDistance: 1.0,
      side: THREE.FrontSide,
      depthWrite: true,
      depthTest: true,
    });

    glueMat.userData = { 
      uProgress: { value: 0 },
      uRippleTime: { value: 0 }
    };
    glueMat.onBeforeCompile = (shader) => {
      shader.uniforms.uProgress = glueMat.userData.uProgress;
      shader.uniforms.uRippleTime = glueMat.userData.uRippleTime;
      
      const commonVars = `
        varying vec2 vCustomUv;
        varying float vDist;
        varying float vHeightFactor;
        uniform float uProgress;
        uniform float uRippleTime;
      `;
      
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${commonVars}`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${commonVars}`);

      // 前置裁剪逻辑
      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        'void main() {\nif (vDist > 0.0) discard;'
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        vec2 p_n = position.xz;
        float dist_n = length(p_n);
        float safeProgress_n = max(0.0, uProgress);
        
        // Non-linear splash expansion: delayed until after "impact"
        float impactTime_n = 0.2; // Slightly longer fall
        float splashProgress_n = pow(max(0.0, safeProgress_n - impactTime_n) / (1.0 - impactTime_n), 0.6);
        float radius_n = 0.8 + splashProgress_n * 8.5; // Increased to cover corners (7.07)
        
        // Splash Physics for Normals
        float angle_n = atan(p_n.y, p_n.x);
        
        // Multi-layered noise for irregular splash fingers
        float noise_n = sin(angle_n * 6.0) * 0.4 + sin(angle_n * 13.0) * 0.2 + sin(angle_n * 21.0) * 0.1;
        
        // Reduce noise at the end to fill the square perfectly
        float noiseFade_n = 1.0 - smoothstep(0.8, 1.0, safeProgress_n);
        float noisyRadius_n = radius_n * (1.0 + noise_n * 0.3 * noiseFade_n * smoothstep(impactTime_n, impactTime_n + 0.3, safeProgress_n));
        
        // Profile based on noisy radius
        float circleDist_n = dist_n - noisyRadius_n;
        float squareDist_n = max(abs(p_n.x), abs(p_n.y)) - 5.1;
        float vDist_n = max(circleDist_n, squareDist_n);
        
        float profile_n = smoothstep(0.0, -0.2, vDist_n);
        float profilePow_n = pow(profile_n, 0.5);
        
        // Falling & Landing Derivative
        float fallFactor_n = smoothstep(0.0, impactTime_n, safeProgress_n);
        float dLanding = (1.0 - fallFactor_n) * 6.0 * (-2.0 * exp(-dist_n * 2.0));
        
        // Edge bulge derivative (jagged edge)
        float edgeDist_n = abs(dist_n - noisyRadius_n);
        float dEdge = -2.0 * (dist_n - noisyRadius_n) * exp(-edgeDist_n * 3.0) * 0.2 * step(impactTime_n, safeProgress_n);
        
        float slopeMag = (dLanding + dEdge) * profilePow_n;
        vec2 slopeDir = dist_n > 0.01 ? normalize(p_n) : vec2(0.0);
        objectNormal = normalize(vec3(-slopeDir.x * slopeMag, 1.0, -slopeDir.y * slopeMag));
        `
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vCustomUv = uv;
        vec2 p = position.xz;
        float safeProgress = max(0.0, uProgress);
        
        // Timing for the "fall" and "impact"
        float impactTime = 0.2;
        float fallFactor = smoothstep(0.0, impactTime, safeProgress);
        
        // Non-linear splash expansion: starts after impact
        // Initial radius increased to 0.8 for better visibility during fall
        float splashProgress = pow(max(0.0, safeProgress - impactTime) / (1.0 - impactTime), 0.6);
        float radius = 0.8 + splashProgress * 8.5; // Increased to cover corners
        
        // Splash Noise for irregular edges
        float angle = atan(p.y, p.x);
        float noise = sin(angle * 6.0) * 0.4 + sin(angle * 13.0) * 0.2 + sin(angle * 21.0) * 0.1;
        
        // Reduce noise at the end to fill the square perfectly
        float noiseFade = 1.0 - smoothstep(0.8, 1.0, safeProgress);
        float noisyRadius = radius * (1.0 + noise * 0.3 * noiseFade * smoothstep(impactTime, impactTime + 0.3, safeProgress));
        
        float circleDist = length(p) - noisyRadius;
        float squareDist = max(abs(p.x), abs(p.y)) - 5.1;
        vDist = max(circleDist, squareDist);
        
        vHeightFactor = (position.y + 0.1) / 0.2;
        
        float profile = smoothstep(0.0, -0.25, vDist);
        profile = pow(profile, 0.4); 
        
        if (position.y > 0.0) {
          // Base height: slightly above the gold surface (0.1) to avoid Z-fighting
          // Local y=0 is absolute y=0.105. Gold is at 0.1.
          transformed.y = -0.05 + 0.06 * profile;
          
          // Falling Logic: Starts high and hits surface at impactTime
          float altitude = (1.0 - fallFactor) * 6.0; 
          float dropShape = exp(-length(p) * 1.5) * 2.0; // Substantial drop shape
          transformed.y += (altitude + dropShape * (1.0 - fallFactor)) * profile;
          
          // Splat impact: extra height at the moment of impact
          float impact = exp(-abs(safeProgress - impactTime) * 20.0) * 1.5;
          transformed.y += impact * exp(-length(p) * 1.2) * profile;
          
          // Surface tension "bead" at the jagged edge
          float edgeDist = abs(length(p) - noisyRadius);
          float edgeBulge = exp(-edgeDist * 3.0) * 0.15 * smoothstep(impactTime, impactTime + 0.1, safeProgress);
          transformed.y += edgeBulge * profile;

          // Add some random "splat" irregularities to the surface
          float surfaceNoise = sin(p.x * 10.0) * sin(p.y * 10.0) * 0.01 * (1.0 - safeProgress);
          transformed.y += surfaceNoise * profile;
          
          // 防止穿模
          transformed.y = max(-0.035, transformed.y);
        } else {
          transformed.y = -0.04;
        }
        `
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        #include <dithering_fragment>
        
        float edge = smoothstep(-0.15, 0.0, vDist);
        gl_FragColor.rgb *= mix(1.0, 0.8, edge);
        
        if (vHeightFactor > 0.8) {
          gl_FragColor.rgb *= 1.05;
        }
        `
      );
    };

    const glueMesh = new THREE.Mesh(glueGeo, glueMat);
    glueMesh.position.y = 0.105; 
    glueMesh.renderOrder = 10; // 确保在所有背景物体之后渲染
    glueMesh.scale.set(1, 1, 1); 
    glueMesh.visible = false;
    coaster.add(glueMesh);
    glueMeshRef.current = glueMesh;
    glueMaterialRef.current = glueMat;
    console.log("Glue Mesh Initialized:", glueMesh.uuid, glueMesh.position);

    // Glue Stream removed as per user request
    generateEnamelParticles(bumpCanvas);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3); 
    scene.add(ambientLight);

    const mainPointLight = new THREE.DirectionalLight(0xfff0dd, 3.0); 
    mainPointLight.position.set(10, 15, 10);
    scene.add(mainPointLight);

    const fillLight = new THREE.DirectionalLight(0xe0f0ff, 1.5); 
    fillLight.position.set(-15, -5, 15);
    scene.add(fillLight);

    const topSpot = new THREE.SpotLight(0xffffff, 6.0);
    topSpot.position.set(0, 25, 0);
    topSpot.angle = Math.PI / 3;
    topSpot.penumbra = 0.5;
    scene.add(topSpot);

    const topDirectional = new THREE.DirectionalLight(0xffffff, 2.0);
    topDirectional.position.set(0, 20, 0);
    scene.add(topDirectional);

    const rimLight = new THREE.SpotLight(0xffffff, 5.0); 
    rimLight.position.set(0, 10, -20);
    rimLight.angle = Math.PI / 4;
    rimLight.penumbra = 0.5;
    scene.add(rimLight);
    
    const frontLight = new THREE.DirectionalLight(0xffffff, 0.6);
    frontLight.position.set(0, 0, 15);
    scene.add(frontLight);

    stateRef.current.targetRotationX = 0.6;
    stateRef.current.targetRotationY = -0.5;

    let animationFrameId: number;
    let frameCount = 0;
    function animate() {
      animationFrameId = requestAnimationFrame(animate);
      frameCount++;
      stateRef.current.heartbeat = frameCount;
      stateRef.current.time += 0.016; // Approx 60fps

      const coaster = coasterRef.current;
      if (coaster) {
        // Smooth interpolation (Lerp)
        const lerpFactor = 0.05; 
        const isStable = stateRef.current.scrollPercent >= 0.3;
        const isFinished = stateRef.current.isFinished;
        
        // Smoothly reset drag rotation when scrolling to return to animation path
        const isScrolling = Date.now() - stateRef.current.lastScrollTime < 500;
        if (isScrolling && !stateRef.current.isDragging) {
          stateRef.current.dragRotationX = Math.atan2(Math.sin(stateRef.current.dragRotationX), Math.cos(stateRef.current.dragRotationX));
          stateRef.current.dragRotationY = Math.atan2(Math.sin(stateRef.current.dragRotationY), Math.cos(stateRef.current.dragRotationY));
          
          stateRef.current.dragRotationX *= 0.85;
          stateRef.current.dragRotationY *= 0.85;
          if (Math.abs(stateRef.current.dragRotationX) < 0.001) stateRef.current.dragRotationX = 0;
          if (Math.abs(stateRef.current.dragRotationY) < 0.001) stateRef.current.dragRotationY = 0;
        }

        const finalTargetRotX = stateRef.current.targetRotationX + stateRef.current.dragRotationX + (isStable ? 0 : stateRef.current.mouseY);
        const finalTargetRotY = stateRef.current.targetRotationY + stateRef.current.dragRotationY + (isStable ? 0 : stateRef.current.mouseX);

        // Normalize differences to [-PI, PI] to ensure shortest path (prevent "crazy unwinding")
        const diffX = Math.atan2(Math.sin(finalTargetRotX - coaster.rotation.x), Math.cos(finalTargetRotX - coaster.rotation.x));
        const diffY = Math.atan2(Math.sin(finalTargetRotY - coaster.rotation.y), Math.cos(finalTargetRotY - coaster.rotation.y));

        coaster.rotation.x += diffX * lerpFactor;
        coaster.rotation.y += diffY * lerpFactor;
        coaster.position.z += (stateRef.current.targetZ - coaster.position.z) * lerpFactor;

        // Floating effect
        if (!stateRef.current.isDragging) {
          coaster.position.y = Math.sin(Date.now() * 0.001) * 0.1;
        }
        
        // Particles
        if (particleSystemRef.current && stateRef.current.particleCount > 0) {
          // Particles appear at 35%, giving the flip (ending at 25%) time to settle via lerp
          if (stateRef.current.scrollPercent >= 0.35) {
            stateRef.current.autoParticleProgress = Math.min(1, stateRef.current.autoParticleProgress + 0.003);
          } else {
            stateRef.current.autoParticleProgress = Math.max(0, stateRef.current.autoParticleProgress - 0.02);
          }

          if (stateRef.current.autoParticleProgress > 0) {
            particleSystemRef.current.visible = true; 
            let dropProgress = stateRef.current.autoParticleProgress;
            let positions = (particleSystemRef.current.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;

            for(let i=0; i<stateRef.current.particleCount; i++) {
              if (!stateRef.current.particleTimingArray || !stateRef.current.startPosArray || !stateRef.current.targetPosArray) continue;
              let localProgress = Math.max(0, Math.min(1, (dropProgress - stateRef.current.particleTimingArray[i]) / 0.4));
              let xzEase = 1 - Math.pow(1 - localProgress, 3); 
              let yEase = localProgress * localProgress;       

              positions[i*3] = stateRef.current.startPosArray[i*3] + (stateRef.current.targetPosArray[i*3] - stateRef.current.startPosArray[i*3]) * xzEase;
              positions[i*3+1] = stateRef.current.startPosArray[i*3+1] + (stateRef.current.targetPosArray[i*3+1] - stateRef.current.startPosArray[i*3+1]) * yEase;
              positions[i*3+2] = stateRef.current.startPosArray[i*3+2] + (stateRef.current.targetPosArray[i*3+2] - stateRef.current.startPosArray[i*3+2]) * xzEase;
            }
            particleSystemRef.current.geometry.attributes.position.needsUpdate = true;
          } else {
            particleSystemRef.current.visible = false;
          }
        }

          // AB Glue Animation
          if (glueMeshRef.current && glueMaterialRef.current) {
            const progress = stateRef.current.glueProgress;
            
            // Start glue after particles are mostly done
            if (stateRef.current.autoParticleProgress >= 0.5 && stateRef.current.scrollPercent >= 0.65) {
              if (stateRef.current.glueProgress === 0) console.log("Glue Animation Started!");
              stateRef.current.glueProgress = Math.min(1, progress + 0.005); 
            } else if (stateRef.current.scrollPercent < 0.55) {
              stateRef.current.glueProgress = Math.max(0, progress - 0.02);
            }

            if (progress > 0) {
              glueMeshRef.current.visible = true;
              const easedP = 1 - Math.pow(1 - progress, 2);
              
              if (glueMaterialRef.current.userData.uProgress) {
                glueMaterialRef.current.userData.uProgress.value = easedP;
              }
              if (glueMaterialRef.current.userData.uRippleTime) {
                glueMaterialRef.current.userData.uRippleTime.value = stateRef.current.time;
                glueMaterialRef.current.uniformsNeedUpdate = true;
              }
              
              glueMeshRef.current.position.y = 0.105;
              glueMaterialRef.current.transmission = 1.0;
              // Faster opacity fade-in for better visibility of the falling drop
              glueMaterialRef.current.opacity = Math.min(1.0, progress * 10.0); 
            } else {
              if (glueMeshRef.current) glueMeshRef.current.visible = false;
            }
          }
      }

      // Update isFinished based on automatic progress and glue progress with hysteresis to prevent flickering
      if (stateRef.current.autoParticleProgress > 0.99 && stateRef.current.glueProgress > 0.99) {
        stateRef.current.isFinished = true;
      } else if (stateRef.current.scrollPercent < 0.85) {
        stateRef.current.isFinished = false;
      }
      
      renderer.render(scene, camera);
    }

    const onScroll = () => {
      stateRef.current.lastScrollTime = Date.now();
      const scrollY = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
      stateRef.current.scrollY = scrollY;
      
      const docHeight = Math.max(
        document.body.scrollHeight, document.documentElement.scrollHeight,
        document.body.offsetHeight, document.documentElement.offsetHeight,
        document.body.clientHeight, document.documentElement.clientHeight
      );
      
      const winHeight = window.innerHeight || document.documentElement.clientHeight || document.body.clientHeight;
      const height = docHeight - winHeight;
      
      if (height <= 0) return;
      const scrollPercent = Math.min(1, Math.max(0, scrollY / height));
      stateRef.current.scrollPercent = scrollPercent;
      
      // isFinished will be updated in the animate loop based on autoParticleProgress
      
      // Update targets based on scroll
      if (scrollPercent < 0.25) {
        let p = scrollPercent / 0.25;
        // Use full 2*PI rotations so the pattern ends up in the same orientation as it started
        stateRef.current.targetRotationX = 0.6 + p * Math.PI * 2;
        stateRef.current.targetRotationY = -0.5 + p * Math.PI * 2;
        // 逐渐放大（从 0 移动到 5），营造近距离特写感
        stateRef.current.targetZ = p * 5; 
      } else {
        // 粒子降落阶段 (0.35 to 1.0) 停止旋转
        // Final rotation is original + 2*PI, which is visually identical
        stateRef.current.targetRotationX = 0.6 + Math.PI * 2;
        stateRef.current.targetRotationY = -0.5 + Math.PI * 2;
        
        // 25% 之后保持镜头位置完全固定，不再推近
        stateRef.current.targetZ = 5; 
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const state = stateRef.current;
      if (state.isDragging) {
        if (event.pointerType === 'mouse' && event.buttons !== 1) {
          state.isDragging = false;
        } else {
          state.dragRotationY += (event.clientX - state.previousMousePosition.x) * 0.01;
          state.dragRotationX += (event.clientY - state.previousMousePosition.y) * 0.01;
          state.previousMousePosition = { x: event.clientX, y: event.clientY };
        }
      }
      if (!state.isDragging) {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;
          state.mouseX = (x / rect.width - 0.5) * 0.2;
          state.mouseY = (y / rect.height - 0.5) * 0.2;
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const state = stateRef.current;
      // Allow dragging at any time for free observation
      if (!(e.target as HTMLElement).closest('#ai-panel') && (e.target as HTMLElement).id !== 'toggle-panel-btn') {
        state.isDragging = true;
        state.previousMousePosition = { x: e.clientX, y: e.clientY };
      }
    };

    const onPointerUp = () => {
      stateRef.current.isDragging = false;
    };

    const onWindowResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      if (width === 0 || height === 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    const resizeObserver = new ResizeObserver(() => {
      onWindowResize();
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true });
    
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    
    window.addEventListener('resize', onWindowResize);

    onScroll();
    animate();

    return () => {
      // Restore original styles
      document.documentElement.style.overflow = originalHtmlOverflow;
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.height = originalHtmlHeight;
      document.body.style.height = originalBodyHeight;

      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onWindowResize);
      if (containerRef.current) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  const handleBumpUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = 1024;
          tempCanvas.height = 1024;
          const ctx = tempCanvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, 1024, 1024);
            stateRef.current.currentBaseCanvas = tempCanvas;
            stateRef.current.isInverted = false;
            setInvertHint("(当前：黑色为粉末凹槽，白色为纯金凸起)");
            setInvertHintColor("#888");
            updateTextureAndParticles();
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleColorUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = 1024;
          tempCanvas.height = 1024;
          const ctx = tempCanvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, 1024, 1024);
            stateRef.current.currentColorCanvas = tempCanvas;
            updateTextureAndParticles(); 
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleHdrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && sceneRef.current) {
      const url = URL.createObjectURL(file);
      const extension = file.name.split('.').pop()?.toLowerCase();
      let loader;

      if (extension === 'exr') {
        loader = new EXRLoader();
      } else if (extension === 'hdr') {
        loader = new RGBELoader();
      } else {
        console.error("不支持的文件格式，请上传 .hdr 或 .exr");
        return;
      }

      loader.load(url, (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        if (sceneRef.current) {
          sceneRef.current.environment = texture;
        }
        URL.revokeObjectURL(url);
      });
    }
  };

  const handleInvert = () => {
    stateRef.current.isInverted = !stateRef.current.isInverted;
    if (stateRef.current.isInverted) {
      setInvertHint("(当前：白色为粉末凹槽，黑色为纯金凸起)");
      setInvertHintColor("#dca850");
    } else {
      setInvertHint("(当前：黑色为粉末凹槽，白色为纯金凸起)");
      setInvertHintColor("#888");
    }
    updateTextureAndParticles();
  };

  const analyzeEnamelMaterials = (imgElement: HTMLImageElement) => {
    const c = document.createElement('canvas');
    c.width = 150;
    c.height = 150;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(imgElement, 0, 0, 150, 150);
    const data = ctx.getImageData(0, 0, 150, 150).data;
    const colorCounts: Record<string, number> = {};
    let total = 0;
    
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i+1], b = data[i+2];
      if (r < 40 && g < 40 && b < 40) continue; 
      if (r > 220 && g > 220 && b > 220) continue;
      
      const q = 32; 
      const qr = Math.round(r / q) * q;
      const qg = Math.round(g / q) * q;
      const qb = Math.round(b / q) * q;
      
      const key = `${qr},${qg},${qb}`;
      colorCounts[key] = (colorCounts[key] || 0) + 1;
      total++;
    }
    
    let sorted = Object.entries(colorCounts).sort((a,b) => b[1] - a[1]);
    sorted = sorted.filter(c => (c[1] / total) > 0.01);
    
    const totalColors = sorted.length;
    const topColors = sorted.slice(0, 6); 
    
    const swatches = topColors.map(c => {
      const [r,g,b] = c[0].split(',');
      const pct = ((c[1] / total) * 100).toFixed(1);
      return { color: `rgb(${r},${g},${b})`, pct };
    });
    
    setColorSwatches(swatches);
    setColorCountText(`🎨 分析完成：提取到 ${totalColors} 种有效釉色`);
    setMaterialListVisible(true);
  };

  const handleExposureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setExposure(val);
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = val;
    }
  };

  return (
    <div className="relative w-full bg-[#050505] text-white overflow-x-hidden" style={{ scrollBehavior: 'smooth', pointerEvents: 'auto' }}>
      <div ref={containerRef} id="canvas-container" className="fixed top-0 left-0 w-full h-[100vh] z-0 pointer-events-auto touch-pan-y" />
      
      <Link 
        to="/" 
        className="fixed top-24 left-5 z-[101] bg-white/10 backdrop-blur-md text-white border border-white/20 px-6 py-2.5 rounded-full cursor-pointer font-semibold shadow-2xl transition-all hover:bg-white/20 text-sm tracking-wider uppercase flex items-center gap-2"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Gallery
      </Link>

      <div 
        id="drag-hint" 
        className={`fixed bottom-[60px] left-1/2 -translate-x-1/2 text-gold-500 text-sm font-serif tracking-widest uppercase z-10 transition-opacity duration-500 pointer-events-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] ${stateRef.current.isFinished ? 'opacity-100' : 'opacity-0'}`}
      >
        Model Locked - Drag to Inspect Details
      </div>

      <button 
        id="toggle-panel-btn"
        onClick={() => setIsPanelCollapsed(!isPanelCollapsed)}
        className="fixed top-24 right-5 z-[101] bg-white text-black px-6 py-2.5 rounded-full cursor-pointer font-semibold shadow-2xl transition-all hover:bg-gray-200 text-sm tracking-wider uppercase"
      >
        {isPanelCollapsed ? 'Expand Panel' : 'Collapse Panel'}
      </button>

      <div 
        id="ai-panel" 
        className={`fixed top-36 right-5 z-[100] bg-dark-900/80 backdrop-blur-xl border border-gold-500/30 p-6 rounded-2xl w-80 max-h-[calc(100vh-160px)] overflow-y-auto shadow-[0_20px_40px_rgba(0,0,0,0.5)] pointer-events-auto transition-all duration-300 ${isPanelCollapsed ? 'translate-x-[120%] opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'}`}
      >
        <div className="space-y-6">
          <section>
            <h3 className="text-sm font-serif font-bold text-gold-500 tracking-widest uppercase mb-4">Step 1: Bump Map</h3>
            <input type="file" onChange={handleBumpUpload} accept="image/*" className="w-full bg-transparent border border-dashed border-gold-500/30 p-2 text-sm cursor-pointer rounded text-gray-300" />
            <button onClick={handleInvert} className="w-full border border-gold-500/50 text-gold-500 py-2.5 rounded font-semibold mt-3 hover:bg-gold-500 hover:text-dark-900 transition-colors text-sm tracking-wider uppercase">
              Invert Depth
            </button>
            <p className="text-[11px] mt-2" style={{ color: invertHintColor }}>{invertHint}</p>
          </section>

          <section className="pt-6 border-t border-gold-500/20">
            <h3 className="text-sm font-serif font-bold text-gold-500 tracking-widest uppercase mb-4">Step 2: Color Map</h3>
            <input type="file" onChange={handleColorUpload} accept="image/*" className="w-full bg-transparent border border-dashed border-gold-500/30 p-2 text-sm cursor-pointer rounded text-gray-300" />
            <p className="text-[11px] text-gray-400 mt-2">(Upload a colored pattern to fill the grooves. Leave empty for pure gold sand.)</p>
          </section>

          <section className="pt-6 border-t border-gold-500/20">
            <h3 className="text-sm font-serif font-bold text-gold-500 tracking-widest uppercase mb-4">Step 3: Environment</h3>
            <input type="file" onChange={handleHdrUpload} accept=".hdr,.exr" className="w-full bg-transparent border border-dashed border-gold-500/30 p-2 text-sm cursor-pointer rounded text-gray-300" />
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs text-gray-300 uppercase tracking-wider">Exposure</span>
              <input type="range" min="0" max="3" step="0.1" value={exposure} onChange={handleExposureChange} className="flex-1 accent-gold-500" />
            </div>
          </section>
        </div>
      </div>

      {/* Scrollable Content for Animation */}
      <div className="relative z-10 h-[800vh] pointer-events-none">
        <div className="sticky top-0 h-screen flex flex-col items-center justify-center px-10 text-center">
          <div className={`transition-all duration-1000 transform ${stateRef.current.scrollPercent < 0.1 ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
            <h1 className="text-6xl md:text-8xl font-serif font-bold text-gold-500 mb-6 drop-shadow-2xl">
              制作流程
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 font-light tracking-[0.3em] uppercase">
              The Art of Enamel Craftsmanship
            </p>
            <div className="mt-12 animate-bounce">
              <div className="w-px h-20 bg-gradient-to-b from-gold-500 to-transparent mx-auto" />
            </div>
          </div>

          <div className={`absolute inset-0 flex items-center justify-center transition-all duration-1000 transform ${stateRef.current.scrollPercent > 0.4 && stateRef.current.scrollPercent < 0.7 ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
            <div className="max-w-2xl bg-black/40 backdrop-blur-md p-10 rounded-3xl border border-gold-500/20">
              <h2 className="text-3xl font-serif text-gold-500 mb-6 uppercase tracking-widest">入炉填色</h2>
              <p className="text-gray-300 leading-relaxed text-lg font-light">
                每一粒釉料都承载着匠人的心血。在高温的洗礼下，矿物粉末将化作流动的色彩，
                填满金丝勾勒的每一个角落，成就永恒的光华。
              </p>
            </div>
          </div>

          <div className={`absolute inset-0 flex items-center justify-center transition-all duration-1000 transform ${stateRef.current.scrollPercent > 0.75 && stateRef.current.scrollPercent < 0.95 ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
            <div className="max-w-2xl bg-black/40 backdrop-blur-md p-10 rounded-3xl border border-gold-500/20">
              <h2 className="text-3xl font-serif text-gold-500 mb-6 uppercase tracking-widest">表面封层</h2>
              <p className="text-gray-300 leading-relaxed text-lg font-light">
                最后覆盖一层晶莹剔透的AB胶。它不仅能保护釉色历久弥新，
                更能增加表面的圆润质感，让光影在层叠之间流转，绽放如玉般温润的光泽。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
