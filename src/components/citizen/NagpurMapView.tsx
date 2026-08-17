import React, { useEffect, useRef, useState } from 'react';
import { Issue } from '../../types';
import { CATEGORY_METADATA, STATUS_METADATA } from '../../utils/categoryUtils';
import {
  MapPin,
  Sparkles,
  AlertCircle,
  Layers,
  Filter,
  Eye,
  Search,
  Flame,
  ArrowUpRight,
  TrendingUp,
  Map as MapIcon,
  Navigation,
  Crosshair,
  Plus,
  ChevronUp,
  Bookmark,
  Share2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Compass
} from 'lucide-react';
import L from 'leaflet';

interface NagpurMapViewProps {
  issues: Issue[];
  onSelectIssue: (issue: Issue) => void;
  onOpenCreateModal?: (initialLoc?: { address?: string; lat?: number; lng?: number }) => void;
  onToggleLike?: (issueId: string, e: React.MouseEvent) => void;
  onTogglePin?: (issueId: string, e: React.MouseEvent) => void;
  focusedIssueId?: string | null;
}

const POPULAR_NAGPUR_LOCALITIES = [
  { name: 'Zero Mile (Central)', lat: 21.1458, lng: 79.0882, zone: 'Nagpur Central' },
  { name: 'Dharampeth', lat: 21.1432, lng: 79.0621, zone: 'Zone 2' },
  { name: 'Sitabuldi', lat: 21.1465, lng: 79.0815, zone: 'Zone 4' },
  { name: 'Laxmi Nagar', lat: 21.1215, lng: 79.0645, zone: 'Zone 1' },
  { name: 'Dhantoli', lat: 21.1352, lng: 79.0825, zone: 'Zone 4' },
  { name: 'Medical Square', lat: 21.1285, lng: 79.0985, zone: 'Zone 3' },
  { name: 'Wardha Road', lat: 21.1085, lng: 79.0685, zone: 'Zone 1' },
  { name: 'Gandhibagh', lat: 21.1555, lng: 79.1125, zone: 'Zone 5' },
];

export const NagpurMapView: React.FC<NagpurMapViewProps> = ({
  issues,
  onSelectIssue,
  onOpenCreateModal,
  onToggleLike,
  onTogglePin,
  focusedIssueId,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ id: string; marker: L.Marker }[]>([]);
  const clickMarkerRef = useRef<L.Marker | null>(null);
  const userGpsMarkerRef = useRef<L.Marker | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(focusedIssueId || null);
  const [clickedLocation, setClickedLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [isLocatingUser, setIsLocatingUser] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Filter issues based on query, category, status, and priority rating
  const filteredIssues = issues.filter((i) => {
    if (selectedCategory !== 'all' && i.category !== selectedCategory) return false;
    if (selectedStatus !== 'all' && i.status !== selectedStatus) return false;
    if (i.priority_score < minRating) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = i.title.toLowerCase().includes(q);
      const matchDesc = i.description.toLowerCase().includes(q);
      const matchAddress = (i.address_text || '').toLowerCase().includes(q);
      const matchCategory = (CATEGORY_METADATA[i.category]?.label || '').toLowerCase().includes(q);
      return matchTitle || matchDesc || matchAddress || matchCategory;
    }
    return true;
  });

  // Sort filtered issues by priority score (highest first)
  const sortedQueriedIssues = [...filteredIssues].sort((a, b) => b.priority_score - a.priority_score);

  // Focus and fly to a specific incident on the map
  const handleFlyToIssue = (issue: Issue) => {
    setSelectedIssueId(issue.id);
    setClickedLocation(null);
    if (clickMarkerRef.current) {
      clickMarkerRef.current.remove();
      clickMarkerRef.current = null;
    }

    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([issue.latitude, issue.longitude], 16, {
        duration: 1.2,
        easeLinearity: 0.25,
      });

      // Find and open marker popup
      const target = markersRef.current.find((m) => m.id === issue.id);
      if (target) {
        target.marker.openPopup();
      }
    }
  };

  // Fly to Nagpur Locality
  const handleFlyToLocality = (loc: typeof POPULAR_NAGPUR_LOCALITIES[0]) => {
    const map = mapInstanceRef.current;
    if (map) {
      map.flyTo([loc.lat, loc.lng], 15, {
        duration: 1.0,
      });
    }
  };

  // Locate User GPS
  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocatingUser(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingUser(false);
        const { latitude, longitude } = pos.coords;
        const map = mapInstanceRef.current;
        if (map) {
          map.flyTo([latitude, longitude], 16, { duration: 1.2 });

          // Add or update user location marker
          if (userGpsMarkerRef.current) {
            userGpsMarkerRef.current.remove();
          }

          const userIcon = L.divIcon({
            className: 'user-gps-marker',
            html: `
              <div style="
                width: 22px;
                height: 22px;
                background-color: #3b82f6;
                border: 3px solid #ffffff;
                border-radius: 50%;
                box-shadow: 0 0 16px rgba(59, 130, 246, 0.8), 0 2px 6px rgba(0,0,0,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div style="width: 6px; height: 6px; background-color: white; border-radius: 50%;"></div>
              </div>
            `,
            iconSize: [22, 22],
            iconAnchor: [11, 11],
          });

          const userMarker = L.marker([latitude, longitude], { icon: userIcon }).addTo(map);
          userMarker.bindPopup(`
            <div style="font-family: system-ui, sans-serif; padding: 6px; text-align: center;">
              <strong style="color: #1a1a1a; font-size: 12px;">📍 You Are Here</strong>
              <p style="font-size: 10px; color: #666; margin-top: 2px;">Nagpur Real-time GPS</p>
            </div>
          `).openPopup();

          userGpsMarkerRef.current = userMarker;
        }
      },
      (err) => {
        setIsLocatingUser(false);
        // Default to Nagpur Zero Mile if GPS is blocked or mock
        const map = mapInstanceRef.current;
        if (map) {
          map.flyTo([21.1458, 79.0882], 14);
        }
        setGpsError('GPS simulated to Nagpur Zero Mile Central.');
        setTimeout(() => setGpsError(null), 4000);
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Destroy existing instance if any
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Initialize Leaflet map centered on Nagpur Zero Mile (21.1458, 79.0882)
    const map = L.map(mapContainerRef.current, {
      center: [21.1458, 79.0882],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors | Nagpur Smart City GIS',
      maxZoom: 19,
    }).addTo(map);

    // Citizen click on map to report hazard at coordinate
    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      const formattedAddress = `Near Coordinate (${lat.toFixed(4)}, ${lng.toFixed(4)}), Nagpur`;
      
      setClickedLocation({
        lat,
        lng,
        address: formattedAddress,
      });
      setSelectedIssueId(null);

      // Place a custom dropped pin marker
      if (clickMarkerRef.current) {
        clickMarkerRef.current.remove();
      }

      const droppedIcon = L.divIcon({
        className: 'custom-dropped-pin',
        html: `
          <div style="
            background: linear-gradient(135deg, #ea580c, #f97316);
            width: 32px;
            height: 32px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 2px solid white;
            box-shadow: 0 4px 14px rgba(234, 88, 12, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <div style="
              width: 10px;
              height: 10px;
              background-color: white;
              border-radius: 50%;
              transform: rotate(45deg);
            "></div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
      });

      const clickMarker = L.marker([lat, lng], { icon: droppedIcon }).addTo(map);
      clickMarker.bindPopup(`
        <div style="font-family: system-ui, sans-serif; padding: 8px; text-align: center; max-width: 200px;">
          <div style="font-size: 10px; font-weight: 800; color: #ea580c; text-transform: uppercase;">
            📍 Selected Coordinate
          </div>
          <div style="font-size: 11px; color: #1a1a1a; font-weight: 700; margin: 4px 0;">
            ${lat.toFixed(4)}, ${lng.toFixed(4)}
          </div>
          <div style="font-size: 10px; color: #666; margin-bottom: 6px;">
            Click below to file a civic report at this spot.
          </div>
        </div>
      `).openPopup();

      clickMarkerRef.current = clickMarker;
    });

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update markers whenever filtered issues change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear old markers
    markersRef.current.forEach((m) => m.marker.remove());
    markersRef.current = [];

    const bounds = L.latLngBounds([]);

    filteredIssues.forEach((issue) => {
      // Choose color based on priority rating
      let colorHex = '#10b981'; // emerald
      let glowColor = 'rgba(16, 185, 129, 0.4)';
      if (issue.priority_score >= 85) {
        colorHex = '#ef4444'; // red
        glowColor = 'rgba(239, 68, 68, 0.6)';
      } else if (issue.priority_score >= 70) {
        colorHex = '#ea580c'; // orange
        glowColor = 'rgba(234, 88, 12, 0.5)';
      } else if (issue.priority_score >= 50) {
        colorHex = '#f59e0b'; // amber
        glowColor = 'rgba(245, 158, 11, 0.5)';
      }

      const isSelected = selectedIssueId === issue.id;

      const customIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div style="
            background-color: ${colorHex};
            width: ${isSelected ? '38px' : '32px'};
            height: ${isSelected ? '38px' : '32px'};
            border-radius: 50%;
            border: 3px solid ${isSelected ? '#ffffff' : '#ffffff'};
            box-shadow: 0 0 12px ${glowColor}, 0 4px 10px rgba(0,0,0,0.25);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: 900;
            font-size: 11px;
            font-family: monospace;
            cursor: pointer;
            transition: transform 0.2s, width 0.2s, height 0.2s;
            transform: ${isSelected ? 'scale(1.15)' : 'scale(1)'};
          ">
            ${Math.round(issue.priority_score)}
          </div>
        `,
        iconSize: isSelected ? [38, 38] : [32, 32],
        iconAnchor: isSelected ? [19, 19] : [16, 16],
      });

      const marker = L.marker([issue.latitude, issue.longitude], { icon: customIcon }).addTo(map);

      const categoryMeta = CATEGORY_METADATA[issue.category] || CATEGORY_METADATA.other;
      const statusMeta = STATUS_METADATA[issue.status] || STATUS_METADATA.reported;

      const popupContent = `
        <div style="font-family: system-ui, -apple-system, sans-serif; background: #ffffff; color: #1a1a1a; padding: 12px; border-radius: 12px; border: 1px solid #e5e3dd; min-width: 220px; max-width: 260px; box-shadow: 0 10px 25px rgba(0,0,0,0.1);">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px;">
            <span style="font-size: 10px; font-weight: 800; color: #ea580c; text-transform: uppercase; letter-spacing: 0.05em;">
              ${categoryMeta.label}
            </span>
            <span style="font-size: 10px; padding: 2px 6px; border-radius: 6px; background: #faf9f5; color: #595959; font-weight: 700; border: 1px solid #e5e3dd;">
              ${statusMeta.label}
            </span>
          </div>
          <div style="font-size: 13px; font-weight: 800; color: #1a1a1a; line-height: 1.3; margin-bottom: 4px;">
            ${issue.title}
          </div>
          <div style="font-size: 11px; color: #8a8a85; margin-bottom: 10px;">
            📍 ${issue.address_text || 'Nagpur'}
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #e5e3dd; padding-top: 8px;">
            <div>
              <div style="font-size: 9px; text-transform: uppercase; color: #8a8a85; font-weight: 700;">Priority Score</div>
              <div style="font-size: 14px; font-weight: 900; color: ${colorHex};">
                ${issue.priority_score}<span style="font-size: 10px; color: #8a8a85;">/100</span>
              </div>
            </div>
            <div style="font-size: 11px; color: #595959; font-weight: 600;">
              ${issue.pins_count} 📌 • ${issue.likes_count} 🔺
            </div>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        className: 'custom-light-popup',
      });

      marker.on('click', () => {
        setSelectedIssueId(issue.id);
        setClickedLocation(null);
      });

      bounds.extend([issue.latitude, issue.longitude]);
      markersRef.current.push({ id: issue.id, marker });
    });

    if (focusedIssueId) {
      const target = issues.find(i => i.id === focusedIssueId);
      if (target) {
        handleFlyToIssue(target);
      }
    } else if (filteredIssues.length > 0 && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [filteredIssues, selectedIssueId]);

  const selectedIssue = issues.find((i) => i.id === selectedIssueId);

  return (
    <div className="space-y-4 text-[#1A1A1A]">
      {/* Top Search & Interactive Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-[#E5E3DD] shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Header Title with Live Beacon */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#EA580C] to-[#F97316] flex items-center justify-center text-white shadow-xs shadow-orange-500/20 shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-black text-[#1A1A1A]">
                  Nagpur Zero-Mile GIS Radar
                </h2>
                <span className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-mono font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Public Spatial GIS</span>
                </span>
              </div>
              <p className="text-xs text-[#666666] mt-0.5">
                Real-time map of civic hazards, potholes, water leaks, and streetlight outages for all Nagpur citizens.
              </p>
            </div>
          </div>

          {/* Quick Action Buttons for Citizens (GPS + + Report at Spot) */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleLocateUser}
              disabled={isLocatingUser}
              className="px-3.5 py-2 bg-[#FAF9F5] hover:bg-[#F3F1EC] text-[#1A1A1A] border border-[#E5E3DD] rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-2xs active:scale-95 shrink-0"
              title="Locate my current position in Nagpur"
            >
              <Crosshair className={`w-3.5 h-3.5 text-[#EA580C] ${isLocatingUser ? 'animate-spin' : ''}`} />
              <span>{isLocatingUser ? 'Locating...' : 'My Live Location'}</span>
            </button>

            {onOpenCreateModal && (
              <button
                onClick={() => onOpenCreateModal(clickedLocation || undefined)}
                className="px-3.5 py-2 bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-xs shadow-orange-500/20 active:scale-95 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Report on Map</span>
              </button>
            )}
          </div>
        </div>

        {/* GPS notice if simulated/error */}
        {gpsError && (
          <div className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center justify-between animate-in">
            <span>{gpsError}</span>
            <button onClick={() => setGpsError(null)} className="text-amber-600 hover:text-amber-900 font-bold ml-2">✕</button>
          </div>
        )}

        {/* Nagpur Locality Jump Chips */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] font-bold text-[#666666] font-mono shrink-0 mr-1 flex items-center gap-1">
            <Navigation className="w-3 h-3 text-[#EA580C]" />
            <span>Wards:</span>
          </span>
          {POPULAR_NAGPUR_LOCALITIES.map((loc) => (
            <button
              key={loc.name}
              onClick={() => handleFlyToLocality(loc)}
              className="px-2.5 py-1 rounded-full bg-[#FAF9F5] hover:bg-[#F3F1EC] hover:text-[#EA580C] border border-[#E5E3DD] text-[#1A1A1A] font-semibold text-[11px] shrink-0 transition cursor-pointer"
            >
              {loc.name}
            </button>
          ))}
        </div>

        {/* Search Query & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#E5E3DD]">
          {/* Query input */}
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search map (e.g. Amravati Road, Pothole, Dharampeth)..."
              className="w-full pl-9 pr-8 py-2 bg-[#FAF9F5] border border-[#E5E3DD] rounded-xl text-xs text-[#1A1A1A] placeholder-[#888888] focus:outline-hidden focus:border-[#EA580C] transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#666666] hover:text-[#1A1A1A]"
              >
                ✕
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div className="sm:col-span-3 flex items-center space-x-1.5 bg-[#FAF9F5] px-3 py-2 rounded-xl border border-[#E5E3DD]">
            <Filter className="w-3.5 h-3.5 text-[#666666] shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent text-[#1A1A1A] font-medium text-xs w-full focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Departments</option>
              {Object.entries(CATEGORY_METADATA).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="sm:col-span-2 flex items-center space-x-1.5 bg-[#FAF9F5] px-3 py-2 rounded-xl border border-[#E5E3DD]">
            <Layers className="w-3.5 h-3.5 text-[#666666] shrink-0" />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-[#1A1A1A] font-medium text-xs w-full focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Statuses</option>
              {Object.entries(STATUS_METADATA).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          {/* Minimum Rating Filter */}
          <div className="sm:col-span-2 flex items-center space-x-1.5 bg-[#FAF9F5] px-3 py-2 rounded-xl border border-[#E5E3DD]">
            <Flame className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="bg-transparent text-[#1A1A1A] font-medium text-xs w-full focus:outline-hidden cursor-pointer"
            >
              <option value={0}>Rating: Any</option>
              <option value={50}>Rating &ge; 50</option>
              <option value={70}>Rating &ge; 70 (High)</option>
              <option value={85}>Rating &ge; 85 (Critical)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Spatial Grid: Map Stage + Queried Incidents Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Map Container */}
        <div className="lg:col-span-8 relative w-full h-[560px] rounded-3xl overflow-hidden border border-[#E5E3DD] bg-[#FAF9F5] shadow-xs">
          <div ref={mapContainerRef} className="w-full h-full z-0" />

          {/* Floating Priority Legend */}
          <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-[#E5E3DD] z-10 text-xs space-y-1.5 pointer-events-auto text-[#1A1A1A]">
            <div className="font-bold text-[#1A1A1A] text-[11px] uppercase tracking-wider mb-1 flex items-center space-x-1">
              <Sparkles className="w-3 h-3 text-[#EA580C]" />
              <span>Priority Rating Marker</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-red-500 shrink-0"></span>
              <span className="text-[#666666] text-[11px]">Critical Hazard (85+)</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-orange-500 shrink-0"></span>
              <span className="text-[#666666] text-[11px]">High Priority (70 - 84)</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-amber-500 shrink-0"></span>
              <span className="text-[#666666] text-[11px]">Moderate Civic (50 - 69)</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0"></span>
              <span className="text-[#666666] text-[11px]">Standard / Resolved</span>
            </div>
          </div>

          {/* Click to Report Spot Notification */}
          {clickedLocation && (
            <div className="absolute top-4 left-4 bg-white rounded-2xl shadow-xl border border-orange-200 p-3.5 z-10 max-w-sm text-[#1A1A1A] animate-in slide-in-from-top-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-[#EA580C]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Pinned Coordinate</span>
                </div>
                <button
                  onClick={() => setClickedLocation(null)}
                  className="text-[#888888] hover:text-[#1A1A1A] text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-[#1A1A1A] font-semibold mt-1 line-clamp-2">
                {clickedLocation.address}
              </p>
              {onOpenCreateModal && (
                <button
                  onClick={() => onOpenCreateModal(clickedLocation)}
                  className="mt-2 w-full py-1.5 bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3 h-3" />
                  <span>Report Hazard at this Pin</span>
                </button>
              )}
            </div>
          )}

          {/* Floating Citizen Action Inspector Card for Selected Issue */}
          {selectedIssue && (
            <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-md bg-white rounded-2xl shadow-xl border border-[#E5E3DD] p-4 z-10 animate-in slide-in-from-bottom-2 text-[#1A1A1A]">
              <div className="flex items-start justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#EA580C] flex items-center gap-1 font-mono">
                  <Navigation className="w-3 h-3" />
                  <span>Focused Nagpur Incident</span>
                </span>
                <button
                  onClick={() => setSelectedIssueId(null)}
                  className="text-[#888888] hover:text-[#1A1A1A] text-xs cursor-pointer p-0.5"
                >
                  ✕
                </button>
              </div>

              <h4 className="font-bold text-sm text-[#1A1A1A] mt-1 line-clamp-1">
                {selectedIssue.title}
              </h4>
              <p className="text-xs text-[#666666] mt-0.5 line-clamp-1">
                📍 {selectedIssue.address_text}
              </p>

              {/* Citizen Upvote & Interaction strip inside map - Equal sizing */}
              <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-[#E5E3DD] gap-2">
                <div className="flex items-center space-x-2">
                  {onToggleLike && (
                    <button
                      onClick={(e) => onToggleLike(selectedIssue.id, e)}
                      className={`h-8 px-3 rounded-full text-xs font-bold transition border cursor-pointer flex items-center space-x-1.5 active:scale-95 ${
                        selectedIssue.is_liked_by_me
                          ? 'bg-orange-50 text-[#EA580C] border-orange-300'
                          : 'bg-[#FAF9F5] text-[#1A1A1A] border-[#E5E3DD] hover:bg-[#F3F1EC]'
                      }`}
                    >
                      <ChevronUp className="w-4 h-4 text-[#EA580C]" />
                      <span>{selectedIssue.likes_count}</span>
                    </button>
                  )}

                  {onTogglePin && (
                    <button
                      onClick={(e) => onTogglePin(selectedIssue.id, e)}
                      className={`h-8 px-3 rounded-full text-xs font-bold border transition cursor-pointer flex items-center space-x-1.5 active:scale-95 ${
                        selectedIssue.is_pinned_by_me
                          ? 'bg-amber-50 text-amber-700 border-amber-300'
                          : 'bg-[#FAF9F5] text-[#666666] border-[#E5E3DD] hover:bg-[#F3F1EC]'
                      }`}
                      title="Save Pin"
                    >
                      <Bookmark className="w-4 h-4" />
                      <span>{selectedIssue.is_pinned_by_me ? 'Saved' : 'Save'}</span>
                    </button>
                  )}
                </div>

                <button
                  onClick={() => onSelectIssue(selectedIssue)}
                  className="h-8 px-4 bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-full text-xs font-bold flex items-center space-x-1 cursor-pointer transition active:scale-95 shadow-xs"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Inspect</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Queried Issues List on the Map with Rating Badges */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-[#E5E3DD] p-4 flex flex-col h-[560px] shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DD] shrink-0">
            <div>
              <h3 className="text-sm font-bold text-[#1A1A1A] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#EA580C]" />
                <span>Map Query Results</span>
              </h3>
              <p className="text-[11px] text-[#666666]">
                Click any issue to pan map & see rating
              </p>
            </div>
            <span className="px-2 py-1 rounded-lg bg-[#FAF9F5] border border-[#E5E3DD] text-[11px] font-mono text-[#1A1A1A] font-bold">
              {sortedQueriedIssues.length} items
            </span>
          </div>

          {/* Scrollable list */}
          <div className="overflow-y-auto flex-1 divide-y divide-[#E5E3DD]/60 pr-1 mt-2 space-y-1">
            {sortedQueriedIssues.length === 0 ? (
              <div className="text-center py-16 px-4 text-[#666666]">
                <AlertCircle className="w-8 h-8 mx-auto text-[#666666] mb-2 opacity-50" />
                <p className="text-xs font-semibold text-[#1A1A1A]">No query matches on the map</p>
                <p className="text-[11px] text-[#666666] mt-1">Try clearing search or lowering rating filter.</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setSelectedStatus('all');
                    setMinRating(0);
                  }}
                  className="mt-3 px-3 py-1 bg-[#FAF9F5] hover:bg-[#F3F1EC] border border-[#E5E3DD] text-xs text-[#1A1A1A] font-medium rounded-lg transition cursor-pointer"
                >
                  Reset Map Filters
                </button>
              </div>
            ) : (
              sortedQueriedIssues.map((issue) => {
                const isSelected = selectedIssueId === issue.id;
                const categoryMeta = CATEGORY_METADATA[issue.category] || CATEGORY_METADATA.other;
                const statusMeta = STATUS_METADATA[issue.status] || STATUS_METADATA.reported;

                let badgeColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
                if (issue.priority_score >= 85) badgeColor = 'text-red-700 bg-red-50 border-red-200';
                else if (issue.priority_score >= 70) badgeColor = 'text-orange-700 bg-orange-50 border-orange-200';
                else if (issue.priority_score >= 50) badgeColor = 'text-amber-700 bg-amber-50 border-amber-200';

                return (
                  <div
                    key={issue.id}
                    onClick={() => handleFlyToIssue(issue)}
                    className={`p-2.5 rounded-2xl cursor-pointer transition flex items-start justify-between gap-2.5 group ${
                      isSelected
                        ? 'bg-orange-50/70 border border-[#EA580C]/50'
                        : 'hover:bg-[#FAF9F5] border border-transparent'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-bold text-[#EA580C] uppercase font-mono">
                          {categoryMeta.label.split('&')[0]}
                        </span>
                        <span className="text-[10px] text-[#666666]">&bull;</span>
                        <span className="text-[10px] text-[#666666] truncate">
                          {issue.address_text ? issue.address_text.split(',')[0] : 'Nagpur'}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-[#1A1A1A] line-clamp-1 group-hover:text-[#EA580C] transition">
                        {issue.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[10px] text-[#666666] mt-1 font-mono">
                        <span>{issue.pins_count} 📌</span>
                        <span>{issue.likes_count} 🔺</span>
                        <span>{issue.comments_count} 💬</span>
                      </div>
                    </div>

                    {/* Priority Rating Badge */}
                    <div className="flex flex-col items-end shrink-0">
                      <div className={`px-2 py-1 rounded-xl border text-center font-mono ${badgeColor}`}>
                        <div className="text-[9px] uppercase font-bold tracking-tight opacity-75">
                          Rating
                        </div>
                        <div className="text-xs font-black">
                          {issue.priority_score}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
