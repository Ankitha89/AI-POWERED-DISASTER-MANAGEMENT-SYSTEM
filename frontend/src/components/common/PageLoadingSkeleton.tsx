import React from 'react';

interface PageLoadingSkeletonProps {
  message?: string;
  cards?: number;
}

export const PageLoadingSkeleton: React.FC<
  PageLoadingSkeletonProps
> = ({
  message = 'Loading database records...',
  cards = 4,
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={message}
      className="space-y-6"
    >
      <div
        aria-hidden="true"
        className="space-y-6 motion-safe:animate-pulse"
      >
        {/* Page header */}
        <div className="bg-white border border-[#DCE6F2]
          rounded-xl p-6 space-y-3">

          <div className="h-7 w-2/5 bg-slate-200 rounded" />

          <div className="h-4 w-3/5 bg-slate-100 rounded" />

        </div>

        {/* Statistics cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2
          xl:grid-cols-4 gap-4">

          {Array.from({ length: cards }).map((_, index) => (
            <div
              key={index}
              className="bg-white border border-[#DCE6F2]
              rounded-xl p-5 space-y-4"
            >
              <div className="h-4 w-3/5 bg-slate-200 rounded" />

              <div className="h-8 w-2/5 bg-slate-200 rounded" />

              <div className="h-3 w-4/5 bg-slate-100 rounded" />

            </div>
          ))}

        </div>

        {/* Main content */}
        <div className="bg-white border border-[#DCE6F2]
          rounded-xl p-5 space-y-5">

          <div className="h-5 w-1/3 bg-slate-200 rounded" />

          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-12 w-full bg-slate-100 rounded-lg"
            />
          ))}

        </div>

      </div>

      <p className="text-center text-sm text-slate-500">
        {message}
      </p>

    </div>
  );
};