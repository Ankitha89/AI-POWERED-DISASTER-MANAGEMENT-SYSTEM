import React, {
    useId,
    useState,
  } from 'react';
  
  import { ChevronDown } from 'lucide-react';
  
  interface MLExpandableSectionProps {
    title: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    headerClassName?: string;
    defaultOpen?: boolean;
  }
  
  export const MLExpandableSection: React.FC<
    MLExpandableSectionProps
  > = ({
    title,
    children,
    className = '',
    headerClassName = '',
    defaultOpen = false,
  }) => {
  
    const [expanded, setExpanded] =
      useState(defaultOpen);
  
    const contentId = useId();
  
    return (
  
      <section className={className}>
  
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() =>
            setExpanded(previous => !previous)
          }
          className={`flex w-full items-center
            justify-between gap-3 text-left
            cursor-pointer ${headerClassName}`}
        >
  
          <span className="flex-1 min-w-0">
  
            {title}
  
          </span>
  
          <ChevronDown
            className={`w-5 h-5 shrink-0
              text-[#71839B]
              transition-transform
              ${expanded ? 'rotate-180' : ''}`}
          />
  
        </button>
  
        <div
          id={contentId}
          hidden={!expanded}
        >
  
          {expanded && children}
  
        </div>
  
      </section>
  
    );
  
  };