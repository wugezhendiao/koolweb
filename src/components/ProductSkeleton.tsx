import React from 'react';

export function ProductSkeleton() {
  return (
    <div className="flex flex-col gap-4 break-inside-avoid mb-12 animate-pulse">
      <div className="relative aspect-square w-full bg-dark-800 rounded-md" />
      <div className="flex flex-col px-1 items-center text-center">
        <div className="h-5 bg-dark-800 rounded w-1/4 mb-2" />
        <div className="h-8 bg-dark-800 rounded w-3/4 mb-1" />
      </div>
    </div>
  );
}
