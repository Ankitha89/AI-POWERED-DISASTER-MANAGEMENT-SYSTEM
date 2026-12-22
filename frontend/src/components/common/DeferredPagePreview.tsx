import React from 'react';

import {
  Clock,
  MapPin,
  Users,
  Tent,
  Route,
  Navigation,
  Package,
  Boxes,
  QrCode,
  HeartHandshake,
  UserPlus,
  ClipboardList,
  HandHeart,
  FileText,
  BarChart3,
  Warehouse,
} from 'lucide-react';

import type { LucideIcon } from 'lucide-react';

import type { PageId } from '../../types/disaster';

interface PreviewFeature {
  label: string;
  icon: LucideIcon;
}

interface PreviewConfig {
  title: string;
  description: string;
  icon: LucideIcon;
  features: PreviewFeature[];
}

type DeferredPageId = Extract<
  PageId,
  | 'relief-centres'
  | 'roads'
  | 'resources'
  | 'families'
  | 'ngos'
  | 'volunteers'
  | 'citizen-portal'
  | 'reports'
>;

const PREVIEW_CONFIG: Record<
  DeferredPageId,
  PreviewConfig
> = {
  'relief-centres': {
    title: 'Relief Centre Management',
    description:
      'Management of disaster relief centres and temporary shelters.',
    icon: Warehouse,
    features: [
      { label: 'Centre Locations', icon: MapPin },
      { label: 'Capacity Tracking', icon: Users },
      { label: 'Temporary Shelters', icon: Tent },
    ],
  },

  roads: {
    title: 'Road & Route Monitoring',
    description:
      'Monitoring road accessibility during disaster situations.',
    icon: Route,
    features: [
      { label: 'Road Accessibility', icon: Route },
      { label: 'Alternative Routes', icon: Navigation },
    ],
  },

  resources: {
    title: 'Resource Inventory & Allocation',
    description:
      'Management and optimized distribution of relief resources.',
    icon: Package,
    features: [
      { label: 'Inventory Monitoring', icon: Boxes },
      { label: 'Resource Allocation', icon: Package },
    ],
  },

  families: {
    title: 'Family Registration & QR',
    description:
      'Family registration and QR-based relief verification.',
    icon: QrCode,
    features: [
      { label: 'Family Registration', icon: Users },
      { label: 'QR Verification', icon: QrCode },
    ],
  },

  ngos: {
    title: 'NGO Management',
    description:
      'Coordination of NGO participation in disaster relief.',
    icon: HeartHandshake,
    features: [
      { label: 'NGO Registration', icon: UserPlus },
      { label: 'Relief Contributions', icon: Package },
    ],
  },

  volunteers: {
    title: 'Volunteer Management',
    description:
      'Coordination of volunteers during disaster response.',
    icon: Users,
    features: [
      { label: 'Volunteer Registration', icon: UserPlus },
      { label: 'Field Deployment', icon: MapPin },
    ],
  },

  'citizen-portal': {
    title: 'Citizen Reports & Donations',
    description:
      'Community participation in disaster reporting and relief.',
    icon: HandHeart,
    features: [
      { label: 'Incident Reporting', icon: ClipboardList },
      { label: 'Donations', icon: HandHeart },
    ],
  },

  reports: {
    title: 'Reports & Analytics',
    description:
      'Analysis and reporting of disaster response activities.',
    icon: BarChart3,
    features: [
      { label: 'Disaster Reports', icon: FileText },
      { label: 'Response Analytics', icon: BarChart3 },
    ],
  },
};

interface DeferredPagePreviewProps {
  page: DeferredPageId;
}

export const DeferredPagePreview: React.FC<
  DeferredPagePreviewProps
> = ({ page }) => {
  const config = PREVIEW_CONFIG[page];
  const PageIcon = config.icon;

  return (
    <div className="space-y-6">

      {/* Existing module identity */}
      <div className="flex items-center gap-4">

        <div className="w-12 h-12 rounded-xl bg-[#EBF3FB]
          text-[#0B1F3A] flex items-center justify-center
          shrink-0">

          <PageIcon className="w-6 h-6" />

        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-bold
            text-[#0B1F3A] font-display">

            {config.title}

          </h1>

          <p className="mt-1 text-sm text-[#4A6282]">
            {config.description}
          </p>
        </div>

      </div>

      {/* Minimal feature preview */}
      <div className="grid grid-cols-1 sm:grid-cols-2
        lg:grid-cols-3 gap-4">

        {config.features.map((feature) => {
          const FeatureIcon = feature.icon;

          return (
            <div
              key={feature.label}
              className="bg-white border border-[#DCE6F2]
                rounded-xl p-5 flex items-center gap-3"
            >

              <div className="w-10 h-10 rounded-lg
                bg-[#EBF3FB] text-[#4A6282]
                flex items-center justify-center shrink-0">

                <FeatureIcon className="w-5 h-5" />

              </div>

              <span className="text-sm font-medium
                text-[#0B1F3A]">

                {feature.label}

              </span>

            </div>
          );
        })}

      </div>

      {/* Development phase notice */}
      <div className="bg-white border border-[#DCE6F2]
        rounded-xl px-6 py-12 text-center">

        <div className="w-14 h-14 rounded-full
          bg-[#EBF3FB] text-[#4A6282]
          flex items-center justify-center mx-auto">

          <Clock className="w-7 h-7" />

        </div>

        <h2 className="mt-4 text-lg font-bold
          text-[#0B1F3A]">

          Coming Soon

        </h2>

        <p className="mt-2 text-sm text-[#4A6282]
          max-w-md mx-auto">

          This module will be integrated in the
          next development phase.

        </p>

      </div>

    </div>
  );
};