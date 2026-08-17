import React from 'react';
import {
  X,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Users,
  Compass,
  ArrowRight,
  Flame,
  Building2,
  Layers,
  MapPin
} from 'lucide-react';

interface DemoGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartReport: () => void;
  onSwitchToOfficial: () => void;
}

export const DemoGuideModal: React.FC<DemoGuideModalProps> = ({
  isOpen,
  onClose,
  onStartReport,
  onSwitchToOfficial,
}) => {
  if (!isOpen) return null;

  const STEPS = [
    {
      number: '1',
      title: 'Citizen Reporting & Geotagging',
      desc: 'Citizens capture photos of potholes, garbage, or pipe leaks and pinpoint the Nagpur location with GPS.',
      icon: MapPin,
      badge: 'Citizen',
    },
    {
      number: '2',
      title: 'AI Triage & Civic Priority Engine',
      desc: 'Gemini analyzes hazard severity and calculates a 0–100 priority score weighted by community upvotes and pins.',
      icon: Sparkles,
      badge: 'AI Engine',
    },
    {
      number: '3',
      title: 'NMC Government Triage Desk',
      desc: 'Engineers filter by ward and department, verify hazards, mobilize field crews, and upload photo proof of resolution.',
      icon: Building2,
      badge: 'Official',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-3xl border border-[#E5E3DD] shadow-2xl max-w-xl w-full my-auto overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 bg-gradient-to-br from-[#FAF9F5] via-orange-50/40 to-white border-b border-[#E5E3DD] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center font-bold shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#1A1A1A]">SmartSetu Nagpur Walkthrough</h2>
              <p className="text-xs text-[#595959]">A 3-minute guide to citizen reporting and municipal triage</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#E5E3DD] text-[#8A8A85] hover:text-[#1A1A1A] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 text-xs">
          <div className="space-y-3">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="p-4 rounded-2xl bg-[#FAF9F5] border border-[#E5E3DD] hover:border-orange-200 transition flex items-start space-x-3.5"
                >
                  <div className="w-7 h-7 rounded-xl bg-orange-100 text-[#EA580C] font-mono font-bold flex items-center justify-center shrink-0">
                    {step.number}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-[#1A1A1A] text-sm">{step.title}</h4>
                      <span className="px-2 py-0.5 rounded-full bg-white text-[#EA580C] border border-orange-200 text-[10px] font-mono font-bold">
                        {step.badge}
                      </span>
                    </div>
                    <p className="text-[#595959] leading-relaxed text-xs">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-[11px] text-emerald-950 leading-relaxed font-medium">
              Try switching between <strong>Aryan Pawar (Citizen)</strong> and <strong>Er. Rajesh Kulkarni (NMC Official)</strong> in the top header or quick toggle!
            </p>
          </div>

          {/* Action CTAs */}
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={() => {
                onClose();
                onStartReport();
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-xs transition cursor-pointer flex items-center justify-center space-x-2 shadow-sm"
            >
              <span>Report an Issue (Citizen)</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                onClose();
                onSwitchToOfficial();
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-[#1A1A1A] hover:bg-black text-white font-bold text-xs transition cursor-pointer flex items-center justify-center space-x-2 shadow-sm"
            >
              <Building2 className="w-4 h-4 text-orange-400" />
              <span>Explore NMC Triage Desk</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
