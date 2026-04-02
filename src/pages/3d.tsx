import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { GoogleGenAI } from "@google/genai";

export function OryzoEffect() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const [aiStatus, setAiStatus] = useState('');
  const [aiResultVisible, setAiResultVisible] = useState(false);
  const [aiPreviewUrl, setAiPreviewUrl] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiDifficulty, setAiDifficulty] = useState('novice');
  const [materialListVisible, setMaterialListVisible] = useState(false);
  const [colorCountText, setColorCountText] = useState('');
  const [colorSwatches, setColorSwatches] = useState<{ color: string, pct: string }[]>([]);
  const [invertHint, setInvertHint] = useState("(当前：黑色为粉末凹槽，白色为纯金凸起)");
  const [invertHintColor, setInvertHintColor] = useState("#888");
  const [exposure, setExposure] = useState(0.5);
  const [isGenerating, setIsGenerating] = useState(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const coasterRef = useRef<THREE.Mesh | null>(null);
  const topMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const particleSystemRef = useRef<THREE.Points | null>(null);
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
    heartbeat: 0,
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
            
            const targetY = 0.068 + Math.random() * 0.012; 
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
    renderer.domElement.id = 'oryzo-three-canvas';
    rendererRef.current = renderer;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.5;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    
    containerRef.current!.appendChild(renderer.domElement);

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 1024;
    bumpCanvas.height = 1024;
    const ctx = bumpCanvas.getContext('2d');

    function drawDefaultBump() {
      if (!ctx) return;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.save();
      ctx.translate(512, 512);
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.beginPath(); ctx.arc(0, 0, 480, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 360, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 180, 0, Math.PI * 2); ctx.stroke();
      
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath(); ctx.moveTo(0, 180); ctx.quadraticCurveTo(150, 270, 0, 360); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 360); ctx.quadraticCurveTo(80, 420, 0, 480); ctx.stroke();
      }
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(100, 90, 0, 180); ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.rect(0, 0, 1024, 1024);
      ctx.arc(512, 512, 490, 0, Math.PI * 2, true);
      ctx.fill();
    }

    drawDefaultBump();
    stateRef.current.currentBaseCanvas = bumpCanvas;
    const defaultTexture = new THREE.CanvasTexture(bumpCanvas);
    
    const geometry = new THREE.BoxGeometry(10, 0.2, 10, 256, 1, 256); 
    const goldParams = { color: 0xffb800, roughness: 0.45, metalness: 1.0, side: THREE.DoubleSide };
    const goldMaterial = new THREE.MeshStandardMaterial(goldParams);
    
    const topMaterial = new THREE.MeshStandardMaterial({
      ...goldParams,
      displacementMap: defaultTexture,
      displacementScale: 0.15, 
      alphaMap: defaultTexture,
      alphaTest: 0.5,
      transparent: false        
    });
    topMaterialRef.current = topMaterial;

    const materials = [goldMaterial, goldMaterial, topMaterial, goldMaterial, goldMaterial, goldMaterial];
    const coaster = new THREE.Mesh(geometry, materials);
    coasterRef.current = coaster;
    scene.add(coaster);

    const innerFloorGeo = new THREE.PlaneGeometry(9.98, 9.98, 128, 128); 
    const innerFloorMat = new THREE.MeshStandardMaterial({
      color: 0x8b5a00, roughness: 0.65, metalness: 1.0,
      displacementMap: defaultTexture,
      displacementScale: 0.05
    });
    const innerFloor = new THREE.Mesh(innerFloorGeo, innerFloorMat);
    innerFloor.rotation.x = -Math.PI / 2;
    innerFloor.position.y = 0.05; 
    coaster.add(innerFloor);

    generateEnamelParticles(bumpCanvas);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.15); 
    scene.add(ambientLight);

    const mainPointLight = new THREE.DirectionalLight(0xfff0dd, 2.5); 
    mainPointLight.position.set(10, 15, 10);
    scene.add(mainPointLight);

    const fillLight = new THREE.DirectionalLight(0xe0f0ff, 1.2); 
    fillLight.position.set(-15, -5, 15);
    scene.add(fillLight);

    const topSpot = new THREE.SpotLight(0xffffff, 2.5);
    topSpot.position.set(0, 20, 0);
    topSpot.angle = Math.PI / 5;
    topSpot.penumbra = 0.8;
    scene.add(topSpot);

    const rimLight = new THREE.SpotLight(0xffffff, 4.0); 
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

      const coaster = coasterRef.current;
      if (coaster) {
        // Smooth interpolation (Lerp)
        const lerpFactor = 0.05; 
        const isStable = stateRef.current.scrollPercent >= 0.3;
        const isFinished = stateRef.current.isFinished;

        // Smoothly reset drag rotation when not in finished state to prevent "snapping"
        // Also normalize to shortest path to prevent "unwinding" multiple turns
        if (!isFinished) {
          stateRef.current.dragRotationX = Math.atan2(Math.sin(stateRef.current.dragRotationX), Math.cos(stateRef.current.dragRotationX));
          stateRef.current.dragRotationY = Math.atan2(Math.sin(stateRef.current.dragRotationY), Math.cos(stateRef.current.dragRotationY));
          
          stateRef.current.dragRotationX *= 0.8;
          stateRef.current.dragRotationY *= 0.8;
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
          coaster.position.y = Math.sin(Date.now() * 0.001) * 0.3;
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
      }

      // Update isFinished based on automatic progress
      stateRef.current.isFinished = stateRef.current.autoParticleProgress >= 0.99;
      
      renderer.render(scene, camera);
    }

    const onScroll = () => {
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
      if (!(e.target as HTMLElement).closest('.ai-panel') && (e.target as HTMLElement).id !== 'toggle-panel-btn') {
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

  const handleAiGenerate = async () => {
    const promptInput = aiPrompt || '传统景泰蓝, 奢华宝石色, 皇家典雅';
    const diffInput = aiDifficulty;
    
    setAiStatus('✨ 正在分析工艺难度，构思填色配方...');
    setIsGenerating(true);
    setAiResultVisible(false);

    let diffPrompt = "";
    if (diffInput === 'novice') {
        diffPrompt = "Strictly use ONLY 2 to 3 solid flat colors. Absolutely NO gradients, NO shading. Simple distinct flat color blocks. Suitable for a beginner.";
    } else if (diffInput === 'journeyman') {
        diffPrompt = "Use 4 to 6 colors. Add subtle soft color gradients and shading within boundaries. Intermediate craftsmanship.";
    } else {
        diffPrompt = "Use unlimited colors. Incorporate highly complex rich gradients, stunning fluid shading and realistic masterpiece craftsmanship.";
    }

    const enhancedPrompt = `A beautiful, high quality, abstract fluid texture with color palette inspired by: ${promptInput}. CRAFTSMANSHIP REQUIREMENT: ${diffPrompt}. Flat lighting, rich vibrant colors, perfect for enamel color filling map, no typography, artistic graphic design.`;

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });
      const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: enhancedPrompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: '1:1',
        },
      });

      if (response.generatedImages && response.generatedImages[0]) {
        const base64Data = response.generatedImages[0].image.imageBytes;
        const url = `data:image/png;base64,${base64Data}`;
        setAiPreviewUrl(url);
        setAiResultVisible(true);
        setAiStatus('✨ 填色生成成功！请查看配方。');
      } else {
        throw new Error("No image data returned from AI");
      }
    } catch (error) {
      console.error("AI Generation Error:", error);
      setAiStatus('❌ 生成失败，请稍后重试。');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyAiResult = () => {
    if (!aiPreviewUrl) return;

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
        setAiStatus('✅ 已成功应用入炉！滚动查看效果。');
      }
    };
    img.src = aiPreviewUrl;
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

          <section className="pt-6 border-t border-gold-500/20">
            <h3 className="text-sm font-serif font-bold text-gold-500 tracking-widest uppercase mb-4">AI Enamel Recipe</h3>
            <div className="bg-dark-800/50 p-3 rounded border border-gold-500/10 space-y-3 mb-4">
              <label className="flex items-start gap-2 cursor-pointer text-sm text-gray-300">
                <input 
                  type="radio" 
                  name="difficulty" 
                  value="novice" 
                  checked={aiDifficulty === 'novice'} 
                  onChange={(e) => setAiDifficulty(e.target.value)}
                  className="mt-1 accent-gold-500" 
                />
                <div>
                  <strong className="block text-gray-200">Novice Craft</strong>
                  <span className="text-[11px] text-gray-500">2-3 solid colors, no gradients, clear edges.</span>
                </div>
              </label>
              <label className="flex items-start gap-2 cursor-pointer text-sm text-gray-300">
                <input 
                  type="radio" 
                  name="difficulty" 
                  value="journeyman" 
                  checked={aiDifficulty === 'journeyman'} 
                  onChange={(e) => setAiDifficulty(e.target.value)}
                  className="mt-1 accent-gold-500" 
                />
                <div>
                  <strong className="block text-gray-200">Journeyman Craft</strong>
                  <span className="text-[11px] text-gray-500">4-6 colors, subtle gradients and natural transitions.</span>
                </div>
              </label>
              <label className="flex items-start gap-2 cursor-pointer text-sm text-gray-300">
                <input 
                  type="radio" 
                  name="difficulty" 
                  value="master" 
                  checked={aiDifficulty === 'master'} 
                  onChange={(e) => setAiDifficulty(e.target.value)}
                  className="mt-1 accent-gold-500" 
                />
                <div>
                  <strong className="block text-gray-200">Master Craft</strong>
                  <span className="text-[11px] text-gray-500">Unlimited colors, luxurious fluid gradients.</span>
                </div>
              </label>
            </div>
            <input 
              type="text" 
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Inspiration (e.g. Cyberpunk)" 
              className="w-full bg-dark-800/50 border border-gold-500/30 text-gray-200 p-3 rounded mb-3 outline-none focus:border-gold-500 transition-colors text-sm" 
            />
            <button 
              onClick={handleAiGenerate} 
              disabled={isGenerating}
              className="w-full bg-gold-500 text-dark-900 py-3 rounded font-semibold hover:bg-gold-400 transition-colors disabled:opacity-50 text-sm tracking-wider uppercase"
            >
              {isGenerating ? 'Generating...' : 'Generate Recipe'}
            </button>
            
            {aiResultVisible && aiPreviewUrl && (
              <div className="mt-4 space-y-4">
                <img 
                  ref={aiPreviewImgRef}
                  src={aiPreviewUrl} 
                  alt="AI Preview" 
                  onLoad={(e) => analyzeEnamelMaterials(e.currentTarget)}
                  className="w-full rounded border border-gold-500/30 mb-2" 
                />
                
                {materialListVisible && (
                  <div className="bg-dark-800/50 p-4 rounded border border-gold-500/10">
                    <h4 className="text-gold-500 text-xs tracking-widest uppercase font-medium mb-2">Estimated Materials</h4>
                    <p className="text-[11px] text-gray-400 mb-3">{colorCountText}</p>
                    <div className="space-y-2">
                      {colorSwatches.map((swatch, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <div 
                            className="w-9 h-4 rounded border border-white/20 shadow-md" 
                            style={{ background: swatch.color }} 
                          />
                          <span className="text-[11px] text-gray-300 font-mono">Ratio: {swatch.pct}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button 
                  onClick={handleApplyAiResult} 
                  className="w-full bg-gold-500 text-dark-900 py-3 rounded font-semibold hover:bg-gold-400 transition-colors text-sm tracking-wider uppercase"
                >
                  Apply to Model
                </button>
              </div>
            )}

            {aiStatus && <p className={`text-xs text-center mt-3 ${aiStatus.includes('❌') ? 'text-red-500' : 'text-gold-500'}`}>{aiStatus}</p>}
          </section>
        </div>
      </div>

      <div className="h-[200vh]" />
      <div className="h-[50vh]" />
      <div className="h-[350vh] flex items-center justify-center bg-gradient-to-t from-[#050505] via-[#050505]/5 to-transparent pointer-events-none" />
    </div>
  );
}
