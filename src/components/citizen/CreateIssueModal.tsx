import React, { useState, useEffect } from 'react';
import { IssueCategory } from '../../types';
import { CATEGORY_METADATA } from '../../utils/categoryUtils';
import { CivicPhotoUploader } from './CivicPhotoUploader';
import {
  X,
  MapPin,
  Sparkles,
  AlertTriangle,
  UploadCloud,
  Send,
  Loader2,
  Compass,
  CheckCircle2,
  ShieldAlert,
  Info
} from 'lucide-react';

interface CreateIssueModalProps {
  isOpen: boolean;
  initialLocation?: { address?: string; lat?: number; lng?: number } | null;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    description: string;
    category: IssueCategory;
    latitude: number;
    longitude: number;
    address_text: string;
    media_url: string;
    media_type: 'image' | 'video';
    tagged_users?: string[];
  }) => Promise<void> | void;
}

const NAGPUR_POPULAR_LANDMARKS = [
  { name: 'Dharampeth (WHC Road)', lat: 21.1432, lng: 79.0621, zone: 'Zone 2' },
  { name: 'Sitabuldi Interchange', lat: 21.1465, lng: 79.0815, zone: 'Zone 4' },
  { name: 'Zero Mile Stone (Civil Lines)', lat: 21.1458, lng: 79.0882, zone: 'Central' },
  { name: 'Wardha Road (Chhatrapati Sq)', lat: 21.1085, lng: 79.0685, zone: 'Zone 1' },
  { name: 'Medical Square (GMC Gate)', lat: 21.1285, lng: 79.0985, zone: 'Zone 3' },
  { name: 'Sadar Residency Road', lat: 21.1585, lng: 79.0825, zone: 'Zone 2' },
  { name: 'Laxmi Nagar Square', lat: 21.1215, lng: 79.0645, zone: 'Zone 1' },
  { name: 'Gandhibagh / Itwari Market', lat: 21.1555, lng: 79.1125, zone: 'Zone 5' },
];

export const CreateIssueModal: React.FC<CreateIssueModalProps> = ({
  isOpen,
  initialLocation,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IssueCategory>('road');
  const [latitude, setLatitude] = useState<number>(21.1458);
  const [longitude, setLongitude] = useState<number>(79.0882);
  const [addressText, setAddressText] = useState('Nagpur, Maharashtra');
  const [mediaUrl, setMediaUrl] = useState('https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=80');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [taggedOfficial, setTaggedOfficial] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    if (initialLocation) {
      if (initialLocation.lat) setLatitude(initialLocation.lat);
      if (initialLocation.lng) setLongitude(initialLocation.lng);
      if (initialLocation.address) setAddressText(initialLocation.address);
    }
  }, [initialLocation, isOpen]);

  if (!isOpen) return null;

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setAddressText(`GPS Location: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}, Nagpur`);
        setIsLocating(false);
      },
      (err) => {
        console.warn('GPS error:', err);
        setIsLocating(false);
        alert('Could not retrieve GPS coordinates. Defaulting to Nagpur Zero Mile.');
      },
      { timeout: 8000 }
    );
  };

  const handleSelectLandmark = (lm: typeof NAGPUR_POPULAR_LANDMARKS[0]) => {
    setLatitude(lm.lat);
    setLongitude(lm.lng);
    setAddressText(`${lm.name}, ${lm.zone}, Nagpur - 440001`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Please enter a clear summary title for the civic issue.');
      return;
    }
    if (!description.trim()) {
      alert('Please provide a brief description of the issue.');
      return;
    }

    setIsSubmitting(true);
    try {
      const taggedUsers = taggedOfficial.trim() ? [taggedOfficial.trim()] : undefined;
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        category,
        latitude,
        longitude,
        address_text: addressText.trim() || 'Nagpur, Maharashtra',
        media_url: mediaUrl,
        media_type: mediaType,
        tagged_users: taggedUsers,
      });
      onClose();
      // Reset form
      setTitle('');
      setDescription('');
      setCategory('road');
    } catch (err) {
      console.error('Submit issue failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCategoryMeta = CATEGORY_METADATA[category] || CATEGORY_METADATA.other;
  const CategoryIcon = selectedCategoryMeta.icon;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-3xl border border-[#E5E3DD] shadow-2xl max-w-2xl w-full my-auto overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-[#FAF9F5] border-b border-[#E5E3DD] flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#EA580C] flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1A1A1A]">Report Nagpur Civic Issue</h2>
              <p className="text-xs text-[#595959]">
                AI will triage severity and route your grievance to NMC officials.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#E5E3DD] text-[#8A8A85] hover:text-[#1A1A1A] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Category Picker */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8A8A85] font-mono mb-1.5">
              1. Issue Category & Sub-channel <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {Object.entries(CATEGORY_METADATA).map(([key, meta]) => {
                const Icon = meta.icon;
                const isSelected = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key as IssueCategory)}
                    className={`p-2 rounded-xl border text-left flex flex-col items-center justify-center space-y-1 transition cursor-pointer ${
                      isSelected
                        ? 'bg-orange-50 border-[#EA580C] text-[#EA580C] shadow-2xs font-bold'
                        : 'bg-[#FAF9F5] hover:bg-[#F4F3EE] border-[#E5E3DD] text-[#595959]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px] text-center leading-tight line-clamp-1">
                      {meta.label.split('&')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Issue Title */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8A8A85] font-mono mb-1">
              2. Grievance Title / Headline <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Deep Pothole Cluster on Law College Square causing motorcycle skids"
              className="w-full px-3.5 py-2.5 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-[#1A1A1A] text-xs focus:outline-none focus:border-[#EA580C] focus:bg-white transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8A8A85] font-mono mb-1">
              3. Description & Context <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the exact location, time observed, hazard severity, and impact on pedestrians/traffic..."
              className="w-full px-3.5 py-2.5 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-[#1A1A1A] text-xs focus:outline-none focus:border-[#EA580C] focus:bg-white transition leading-relaxed resize-none"
            />
          </div>

          {/* Location & GIS Coordinates */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#8A8A85] font-mono flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>4. Nagpur GIS Location</span>
              </label>
              <button
                type="button"
                onClick={handleGetCurrentLocation}
                disabled={isLocating}
                className="text-[#EA580C] hover:underline font-mono text-[11px] flex items-center space-x-1 cursor-pointer"
              >
                <Compass className="w-3 h-3" />
                <span>{isLocating ? 'Acquiring GPS...' : 'Use My GPS'}</span>
              </button>
            </div>

            <input
              type="text"
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              placeholder="Address / Landmark in Nagpur"
              className="w-full px-3.5 py-2 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-[#1A1A1A] text-xs focus:outline-none focus:border-[#EA580C]"
            />

            {/* Quick Landmark Buttons */}
            <div>
              <span className="text-[10px] font-mono text-[#8A8A85] block mb-1">Quick Select Ward / Landmark:</span>
              <div className="flex flex-wrap gap-1">
                {NAGPUR_POPULAR_LANDMARKS.slice(0, 6).map((lm) => (
                  <button
                    key={lm.name}
                    type="button"
                    onClick={() => handleSelectLandmark(lm)}
                    className="px-2 py-0.5 rounded bg-[#F4F3EE] hover:bg-orange-100 text-[#595959] hover:text-[#EA580C] text-[10px] font-mono transition cursor-pointer"
                  >
                    {lm.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Evidence Photo Uploader */}
          <div>
            <CivicPhotoUploader
              mediaUrl={mediaUrl}
              onChange={(url) => setMediaUrl(url)}
              label="5. Photo or Video Evidence Proof"
            />
          </div>

          {/* Tag Official / Department (Optional) */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8A8A85] font-mono mb-1">
              6. Tag NMC Official / Department (Optional)
            </label>
            <input
              type="text"
              value={taggedOfficial}
              onChange={(e) => setTaggedOfficial(e.target.value)}
              placeholder="@Er. Rajesh Kulkarni, @NMC Road Division, @Water Works"
              className="w-full px-3.5 py-2 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-[#1A1A1A] text-xs focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          {/* AI Notice Banner */}
          <div className="p-3 rounded-2xl bg-orange-50 border border-orange-200 flex items-start space-x-2 text-xs text-orange-950">
            <Sparkles className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Automated Triage:</strong> Upon submission, SmartSetu evaluates severity, urgency, and citizen engagement to compute the Civic Priority Score (0–100) for municipal engineering queues.
            </p>
          </div>

          {/* Submit Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-[#E5E3DD]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full border border-[#E5E3DD] text-[#595959] hover:bg-[#F4F3EE] font-bold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] text-white font-bold rounded-full shadow-md transition flex items-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting & Triaging...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Publish Civic Report</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
