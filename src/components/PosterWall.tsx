import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Product } from './ProductCard';

interface Animation {
  id: string;
  sourceIdx: number;
  targetIdx: number;
  sweep1Idx: number;
  sweep2Idx: number;
  origin: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  frontImageIdx: number;
  backImageIdx: number;
  underImageIdx: number;
  createdAt: number;
}

type Phase = {
  type: 'animating';
  endTime: number;
  targetCount: number;
  spawnedCount: number;
} | {
  type: 'paused';
  endTime: number;
};

const AnimatingTile = React.memo(({ anim, products }: { key?: React.Key, anim: Animation, products: Product[] }) => {
  const [visibleSide, setVisibleSide] = useState<'front' | 'back'>('front');
  
  useEffect(() => {
    // 在 cubic-bezier(0.5, 0, 0.75, 1.15) 曲线下，旋转到 90 度（50% 动画进度）
    // 经过数学计算，大约发生在时间进度的 56% 处。
    // 0.9秒 * 0.56 ≈ 504毫秒。设置为 500 毫秒以确保在完全遮挡（垂直于屏幕）的瞬间切换。
    const timer = setTimeout(() => {
      setVisibleSide('back');
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      className={`absolute inset-0 origin-${anim.origin} shadow-2xl z-50`}
      initial={{ rotateZ: 0 }}
      animate={{ rotateZ: 180 }}
      // 使用自定义贝塞尔曲线：[0.5, 0, 0.75, 1.15]
      // 前半段 (0.5, 0) 保证了起步慢、持续加速的匀加速特性
      // 后半段 (0.75, 1.15) 保证了在结束时会轻微超过 180 度然后回弹，形成 Q 弹效果
      transition={{ duration: 0.9, ease: [0.5, 0, 0.75, 1.15] }}
    >
      <img
        src={products[anim.frontImageIdx]?.imageUrl}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        style={{ opacity: visibleSide === 'front' ? 1 : 0 }}
        referrerPolicy="no-referrer"
      />
      <img
        src={products[anim.backImageIdx]?.imageUrl}
        alt=""
        className="absolute inset-0 w-full h-full object-cover rotate-180"
        style={{ opacity: visibleSide === 'back' ? 1 : 0 }}
        referrerPolicy="no-referrer"
      />
    </motion.div>
  );
});

export const PosterWall = ({ products, total = 120 }: { products: Product[], total?: number }) => {
  const [cols, setCols] = useState(4);
  const [wallState, setWallState] = useState<{grid: number[], animations: Animation[], phase: Phase}>({
    grid: [],
    animations: [],
    phase: { type: 'animating', endTime: Date.now() + 2000 + Math.random() * 2000, targetCount: Math.floor(Math.random() * 15) + 5, spawnedCount: 0 }
  });

  useEffect(() => {
    if (!products.length) return;
    const initialGrid = Array.from({ length: total }).map(() => Math.floor(Math.random() * products.length));
    setWallState({
      grid: initialGrid,
      animations: [],
      phase: { type: 'animating', endTime: Date.now() + 2000 + Math.random() * 2000, targetCount: Math.floor(Math.random() * 15) + 5, spawnedCount: 0 }
    });
  }, [products, total]);

  useEffect(() => {
    const updateCols = () => {
      if (window.innerWidth >= 1024) setCols(10);
      else if (window.innerWidth >= 768) setCols(8);
      else if (window.innerWidth >= 640) setCols(6);
      else setCols(4);
    };
    updateCols();
    window.addEventListener('resize', updateCols);
    return () => window.removeEventListener('resize', updateCols);
  }, []);

  useEffect(() => {
    if (!products.length) return;

    const interval = setInterval(() => {
      // Skip updates if tab is hidden to save resources
      if (document.hidden) return;

      setWallState(prev => {
        if (!prev.grid.length) return prev;
        
        const now = Date.now();
        // Clean up animations that have finished (0.9s duration)
        const finished = prev.animations.filter(a => now - a.createdAt >= 900);
        const ongoing = prev.animations.filter(a => now - a.createdAt < 900);
        
        let newGrid = prev.grid;
        if (finished.length > 0) {
          newGrid = [...prev.grid];
          for (const anim of finished) {
            newGrid[anim.sourceIdx] = anim.underImageIdx;
            newGrid[anim.targetIdx] = anim.backImageIdx;
          }
        }
        
        let newActive = [...ongoing];
        let newPhase = { ...prev.phase } as Phase;
        let canSpawn = false;
        
        if (newPhase.type === 'animating') {
          if (now >= newPhase.endTime || newPhase.spawnedCount >= newPhase.targetCount) {
            newPhase = { type: 'paused', endTime: now + 1000 + Math.random() * 2000 };
          } else {
            canSpawn = true;
          }
        } else {
          if (now >= newPhase.endTime) {
            newPhase = {
              type: 'animating',
              endTime: now + 2000 + Math.random() * 2000,
              targetCount: Math.floor(Math.random() * 15) + 5,
              spawnedCount: 0
            };
            canSpawn = true;
          }
        }
        
        const phaseChanged = newPhase.type !== prev.phase.type;
        
        if (!canSpawn) {
          if (finished.length > 0 || phaseChanged) {
            return { grid: newGrid, animations: newActive, phase: newPhase };
          }
          return prev;
        }
        
        const maxConcurrent = 8;
        if (newActive.length >= maxConcurrent) {
          if (finished.length > 0 || phaseChanged) {
            return { grid: newGrid, animations: newActive, phase: newPhase };
          }
          return prev;
        }
        
        // Calculate locked cells and active vertices dynamically based on ongoing animations
        const locked = new Set<number>();
        const activeVertices: {vr: number, vc: number}[] = [];
        
        for (const anim of newActive) {
          locked.add(anim.sourceIdx);
          locked.add(anim.targetIdx);
          locked.add(anim.sweep1Idx);
          locked.add(anim.sweep2Idx);
          
          const r = Math.floor(anim.sourceIdx / cols);
          const c = anim.sourceIdx % cols;
          if (anim.origin === 'top-left') activeVertices.push({ vr: r, vc: c });
          else if (anim.origin === 'top-right') activeVertices.push({ vr: r, vc: c + 1 });
          else if (anim.origin === 'bottom-left') activeVertices.push({ vr: r + 1, vc: c });
          else if (anim.origin === 'bottom-right') activeVertices.push({ vr: r + 1, vc: c + 1 });
        }
        
        const attempts = 10;
        let added = false;
        
        for (let i = 0; i < attempts; i++) {
          if (newActive.length >= maxConcurrent) break;
          if (newPhase.type === 'animating' && newPhase.spawnedCount >= newPhase.targetCount) break;
          
          const sourceIdx = Math.floor(Math.random() * total);
          const row = Math.floor(sourceIdx / cols);
          const col = sourceIdx % cols;
          const rows = Math.ceil(total / cols);
          
          const origins: ('top-left' | 'top-right' | 'bottom-left' | 'bottom-right')[] = [];
          if (row > 0 && col > 0) origins.push('top-left');
          if (row > 0 && col < cols - 1) origins.push('top-right');
          if (row < rows - 1 && col > 0) origins.push('bottom-left');
          if (row < rows - 1 && col < cols - 1) origins.push('bottom-right');
          
          // Filter origins to ensure no two active rotation centers share a cell
          // (i.e., Chebyshev distance between any two vertices must be >= 2)
          const validOrigins = origins.filter(origin => {
            let vr = row, vc = col;
            if (origin === 'top-right') vc += 1;
            else if (origin === 'bottom-left') vr += 1;
            else if (origin === 'bottom-right') { vr += 1; vc += 1; }
            
            return !activeVertices.some(v => Math.abs(v.vr - vr) <= 1 && Math.abs(v.vc - vc) <= 1);
          });
          
          if (validOrigins.length > 0) {
            const origin = validOrigins[Math.floor(Math.random() * validOrigins.length)];
            let targetIdx = -1, sweep1Idx = -1, sweep2Idx = -1;
            
            if (origin === 'top-left') {
              targetIdx = sourceIdx - cols - 1;
              sweep1Idx = sourceIdx - 1;
              sweep2Idx = sourceIdx - cols;
            } else if (origin === 'top-right') {
              targetIdx = sourceIdx - cols + 1;
              sweep1Idx = sourceIdx + 1;
              sweep2Idx = sourceIdx - cols;
            } else if (origin === 'bottom-left') {
              targetIdx = sourceIdx + cols - 1;
              sweep1Idx = sourceIdx - 1;
              sweep2Idx = sourceIdx + cols;
            } else if (origin === 'bottom-right') {
              targetIdx = sourceIdx + cols + 1;
              sweep1Idx = sourceIdx + 1;
              sweep2Idx = sourceIdx + cols;
            }
            
            if (
              targetIdx >= 0 && targetIdx < total &&
              !locked.has(sourceIdx) &&
              !locked.has(targetIdx) &&
              !locked.has(sweep1Idx) &&
              !locked.has(sweep2Idx)
            ) {
              locked.add(sourceIdx);
              locked.add(targetIdx);
              locked.add(sweep1Idx);
              locked.add(sweep2Idx);
              
              let vr = row, vc = col;
              if (origin === 'top-right') vc += 1;
              else if (origin === 'bottom-left') vr += 1;
              else if (origin === 'bottom-right') { vr += 1; vc += 1; }
              activeVertices.push({ vr, vc });
              
              newActive.push({
                id: Math.random().toString(36).substr(2, 9),
                sourceIdx,
                targetIdx,
                sweep1Idx,
                sweep2Idx,
                origin,
                frontImageIdx: newGrid[sourceIdx],
                backImageIdx: Math.floor(Math.random() * products.length),
                underImageIdx: Math.floor(Math.random() * products.length),
                createdAt: now,
              });
              added = true;
              if (newPhase.type === 'animating') {
                newPhase.spawnedCount += 1;
              }
            }
          }
        }
        
        if (!added && finished.length === 0 && !phaseChanged) {
          return prev;
        }
        
        return { grid: newGrid, animations: newActive, phase: newPhase };
      });
    }, 300);

    return () => clearInterval(interval);
  }, [products, cols, total]);

  if (!wallState.grid.length) return null;

  return (
    <div className="absolute inset-0 z-0 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-0 opacity-40 content-start">
      {wallState.grid.map((productIdx, idx) => {
        const anim = wallState.animations.find(a => a.sourceIdx === idx);
        const isTarget = wallState.animations.some(a => a.targetIdx === idx);
        
        return (
          <div key={idx} className="relative w-full pt-[100%] bg-[#0a0f14]" style={{ zIndex: anim ? 5 : (isTarget ? 1 : 10) }}>
            <img
              src={products[anim ? anim.underImageIdx : productIdx]?.imageUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            
            {anim && (
              <AnimatingTile key={anim.id} anim={anim} products={products} />
            )}
          </div>
        );
      })}
    </div>
  );
};
