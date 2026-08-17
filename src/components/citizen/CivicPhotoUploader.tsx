import React, { useRef, useState } from 'react';
import { UploadCloud, Image as ImageIcon, CheckCircle2, X, Sparkles, Camera } from 'lucide-react';

interface CivicPhotoUploaderProps {
  mediaUrl?: string;
  onChange: (url: string) => void;
  label?: string;
  required?: boolean;
}

const SAMPLE_NAGPUR_EVIDENCE = [
  {
    name: 'Road / Pothole Hazard',
    url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=80',
  },
  {
    name: 'Garbage Dumping',
    url: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800&auto=format&fit=crop&q=80',
  },
  {
    name: 'Water Pipeline Leak',
    url: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?w=800&auto=format&fit=crop&q=80',
  },
  {
    name: 'Open Manhole',
    url: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=800&auto=format&fit=crop&q=80',
  },
  {
    name: 'Streetlight / Pole',
    url: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop&q=80',
  },
];

export const CivicPhotoUploader: React.FC<CivicPhotoUploaderProps> = ({
  mediaUrl,
  onChange,
  label = 'Geotagged Photo or Video Evidence',
  required = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);

  const handleFile = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <label className="font-bold text-[#1A1A1A] flex items-center space-x-1">
          <span>{label}</span>
          {required && <span className="text-red-500">*</span>}
        </label>
        <button
          type="button"
          onClick={() => setShowUrlField(!showUrlField)}
          className="text-[#EA580C] hover:underline font-mono text-[11px] cursor-pointer"
        >
          {showUrlField ? 'Upload file' : 'Paste web URL'}
        </button>
      </div>

      {showUrlField ? (
        <div className="flex space-x-2">
          <input
            type="url"
            value={customUrlInput}
            onChange={(e) => setCustomUrlInput(e.target.value)}
            placeholder="https://example.com/civic-proof.jpg"
            className="flex-1 px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-[#1A1A1A] focus:outline-none focus:border-[#EA580C]"
          />
          <button
            type="button"
            onClick={() => {
              if (customUrlInput.trim()) {
                onChange(customUrlInput.trim());
                setCustomUrlInput('');
              }
            }}
            className="px-3 py-2 bg-[#EA580C] text-white text-xs font-bold rounded-xl cursor-pointer hover:bg-[#C2410C] transition"
          >
            Apply
          </button>
        </div>
      ) : mediaUrl ? (
        <div className="relative rounded-xl overflow-hidden border border-[#E5E3DD] bg-[#FAF9F5] group">
          <img src={mediaUrl} alt="Uploaded Civic Evidence" className="w-full h-44 object-cover" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center space-x-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-white text-[#1A1A1A] text-xs font-bold rounded-lg shadow-sm cursor-pointer hover:bg-orange-50"
            >
              Replace Photo
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="p-1.5 bg-red-600 text-white rounded-lg shadow-sm cursor-pointer hover:bg-red-700"
              title="Remove"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-emerald-600/90 text-white text-[10px] font-mono flex items-center space-x-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>Evidence Attached</span>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center transition cursor-pointer flex flex-col items-center justify-center space-y-2 ${
            isDragging
              ? 'border-[#EA580C] bg-orange-50/50'
              : 'border-[#E5E3DD] hover:border-[#D1CECE] bg-[#FAF9F5]'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-orange-100 text-[#EA580C] flex items-center justify-center">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div className="text-xs text-[#595959]">
            <span className="font-bold text-[#EA580C]">Click to browse</span> or drag and drop photo
          </div>
          <p className="text-[10px] text-[#8A8A85]">PNG, JPG, WebP up to 10MB</p>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
          }
        }}
      />

      {/* Preset Nagpur Civic Evidence Chips */}
      <div className="pt-1">
        <span className="text-[10px] font-mono font-bold text-[#8A8A85] uppercase block mb-1">
          Or pick demo Nagpur incident snapshot:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_NAGPUR_EVIDENCE.map((sample) => (
            <button
              key={sample.name}
              type="button"
              onClick={() => onChange(sample.url)}
              className="text-[10px] font-medium px-2 py-1 bg-white hover:bg-orange-50 text-[#595959] hover:text-[#EA580C] border border-[#E5E3DD] hover:border-orange-300 rounded-md transition cursor-pointer flex items-center space-x-1"
            >
              <Camera className="w-3 h-3 text-[#8A8A85]" />
              <span>{sample.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
