import {
  Car,
  Trash2,
  Droplets,
  Zap,
  Lightbulb,
  AlertOctagon,
  Waves,
  ShieldAlert,
  Trees,
  HelpCircle,
  Clock,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Ban,
  LucideIcon
} from 'lucide-react';
import { IssueCategory, IssueStatus } from '../types';

export interface CategoryMeta {
  label: string;
  icon: LucideIcon;
  color: string;
  bgColor: string;
  borderColor: string;
  dotColor: string;
  description: string;
}

export interface StatusMeta {
  label: string;
  icon: LucideIcon;
  color: string;
  bgColor: string;
  borderColor: string;
  dotColor: string;
  description: string;
}

export const CATEGORY_METADATA: Record<IssueCategory, CategoryMeta> = {
  road: {
    label: 'Roads & Potholes',
    icon: Car,
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    dotColor: 'bg-amber-500',
    description: 'Potholes, damaged tarmac, broken dividers, uneven road surfaces',
  },
  garbage: {
    label: 'Garbage & Sanitation',
    icon: Trash2,
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    dotColor: 'bg-emerald-500',
    description: 'Overflowing dumpsters, uncollected waste, illegal dumping, littering',
  },
  water: {
    label: 'Water Supply',
    icon: Droplets,
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    dotColor: 'bg-blue-500',
    description: 'Pipeline bursts, water contamination, low pressure, supply stoppage',
  },
  electricity: {
    label: 'Electricity & Grid',
    icon: Zap,
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
    dotColor: 'bg-yellow-500',
    description: 'Hanging high-voltage wires, transformer sparks, power surges',
  },
  traffic: {
    label: 'Traffic & Congestion',
    icon: AlertOctagon,
    color: 'text-red-700',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    dotColor: 'bg-red-500',
    description: 'Signal malfunction, illegal parking bottlenecks, road blockage',
  },
  streetlight: {
    label: 'Streetlights',
    icon: Lightbulb,
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    dotColor: 'bg-amber-500',
    description: 'Dark zones, flickering poles, non-functioning LED street fixtures',
  },
  drainage: {
    label: 'Drainage & Sewage',
    icon: Waves,
    color: 'text-cyan-700',
    bgColor: 'bg-cyan-50',
    borderColor: 'border-cyan-200',
    dotColor: 'bg-cyan-500',
    description: 'Choked storm drains, sewage overflow, open manhole covers',
  },
  public_safety: {
    label: 'Public Safety',
    icon: ShieldAlert,
    color: 'text-rose-700',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200',
    dotColor: 'bg-rose-500',
    description: 'Hazardous structures, stray animal menace, unsafe crossings',
  },
  environment: {
    label: 'Environment & Parks',
    icon: Trees,
    color: 'text-teal-700',
    bgColor: 'bg-teal-50',
    borderColor: 'border-teal-200',
    dotColor: 'bg-teal-500',
    description: 'Fallen trees, encroachment on public parks, lake pollution',
  },
  other: {
    label: 'Other Civic Hazards',
    icon: HelpCircle,
    color: 'text-stone-700',
    bgColor: 'bg-stone-50',
    borderColor: 'border-stone-200',
    dotColor: 'bg-stone-500',
    description: 'General municipal complaints, encroachment, and civic queries',
  },
};

export const STATUS_METADATA: Record<IssueStatus, StatusMeta> = {
  reported: {
    label: 'Reported',
    icon: Clock,
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    dotColor: 'bg-amber-500',
    description: 'Citizen report submitted; awaiting municipal officer triage.',
  },
  verified: {
    label: 'Verified by NMC',
    icon: ShieldCheck,
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    dotColor: 'bg-blue-500',
    description: 'Field officer verified authenticity and assigned to engineering crew.',
  },
  in_progress: {
    label: 'Work In Progress',
    icon: AlertTriangle,
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    dotColor: 'bg-purple-500',
    description: 'NMC repair team is actively deployed on site.',
  },
  resolved: {
    label: 'Resolved & Verified',
    icon: CheckCircle2,
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    dotColor: 'bg-emerald-500',
    description: 'Work completed with photographic proof verified.',
  },
  rejected: {
    label: 'Rejected / Out of Scope',
    icon: Ban,
    color: 'text-rose-700',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200',
    dotColor: 'bg-rose-500',
    description: 'Duplicate, private property, or non-jurisdictional issue.',
  },
};
