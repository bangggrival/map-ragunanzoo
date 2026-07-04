'use client'

import { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, Polyline, useMapEvents, useMap, Marker } from 'react-leaflet'
import { Play, Pause, Square, MapPin, Layers } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fix default icon issue for react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapClickHandler({ onMapClick }: { onMapClick: (e: any) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e)
    }
  })
  return null
}

function RecenterAutomatically({ lat, lng }: { lat: number, lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng]);
  }, [lat, lng, map]);
  return null;
}

export default function AdminMap({ onSave, existingPaths }: { onSave: any, existingPaths: any[] }) {
  const [currentPath, setCurrentPath] = useState<[number, number][]>([])
  const [pathName, setPathName] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  
  // GPS Tracking State
  const [trackingState, setTrackingState] = useState<'idle' | 'recording' | 'paused'>('idle')
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null)
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null)
  
  // Map Type State
  const [mapType, setMapType] = useState<'default' | 'satellite'>('default')
  
  const watchId = useRef<number | null>(null)
  const trackingStateRef = useRef(trackingState)
  // For low-pass smoothing filter: stores the last smoothed lat/lng
  const smoothedPos = useRef<{ lat: number; lng: number } | null>(null)
  // For minimum distance filter: stores the last RECORDED (saved) lat/lng
  const lastRecordedPos = useRef<{ lat: number; lng: number } | null>(null)

  // Haversine distance in meters between two lat/lng points
  const haversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371000
    const φ1 = lat1 * Math.PI / 180
    const φ2 = lat2 * Math.PI / 180
    const Δφ = (lat2 - lat1) * Math.PI / 180
    const Δλ = (lon2 - lon1) * Math.PI / 180
    const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  }

  useEffect(() => {
    trackingStateRef.current = trackingState
  }, [trackingState])

  const handleMapClick = (e: any) => {
    // Only allow manual drawing if not actively recording GPS
    if (trackingState === 'recording') return;
    setCurrentPath([...currentPath, [e.latlng.lng, e.latlng.lat]])
  }

  const handleSave = async () => {
    if (currentPath.length < 2) return alert('Jalur minimal butuh 2 titik!')
    if (!pathName) return alert('Silakan masukkan nama jalur!')
    
    setIsSaving(true)
    try {
      const res = await fetch('/api/paths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: pathName, coordinates: currentPath })
      })
      if (res.ok) {
        const data = await res.json()
        onSave(data)
        setCurrentPath([])
        setPathName('')
        smoothedPos.current = null
        lastRecordedPos.current = null
        if (trackingState !== 'idle') stopGps();
      } else {
        const errText = await res.text()
        alert(`Gagal dari server (Status ${res.status}): ${errText.substring(0, 100)}`)
      }
    } catch (e: any) {
      alert(`Gagal menyimpan jalur (Koneksi/JSON Error): ${e.message}`)
    }
    setIsSaving(false)
  }

  const undoLast = () => {
    setCurrentPath(prev => {
      const next = prev.slice(0, -1)
      // Reset lastRecordedPos to the new last point
      if (next.length > 0) {
        const last = next[next.length - 1]
        lastRecordedPos.current = { lat: last[1], lng: last[0] }
      } else {
        lastRecordedPos.current = null
      }
      return next
    })
  }

  const startGps = () => {
    if (!navigator.geolocation) {
       alert("Geolokasi tidak didukung oleh browser ini.");
       return;
    }
    
    setTrackingState('recording');
    
    if (watchId.current === null) {
      watchId.current = navigator.geolocation.watchPosition(
        (position) => {
           const { latitude, longitude, accuracy } = position.coords;

           // --- Layer 1: Accuracy Filter ---
           // Reject readings that are too inaccurate (> 20 meters).
           // This is tighter than before to prevent wild jumps.
           setGpsAccuracy(Math.round(accuracy))
           if (accuracy > 20) return;

           // --- Layer 2: Low-Pass Smoothing Filter ---
           // Blend the new GPS reading with the previous smoothed position.
           // Alpha = 0.25 means 75% old, 25% new → very smooth, slow to react.
           // This damps out the random noise / jitter from the GPS chip.
           const ALPHA = 0.25
           let smoothLat = latitude
           let smoothLng = longitude
           if (smoothedPos.current) {
             smoothLat = smoothedPos.current.lat + ALPHA * (latitude - smoothedPos.current.lat)
             smoothLng = smoothedPos.current.lng + ALPHA * (longitude - smoothedPos.current.lng)
           }
           smoothedPos.current = { lat: smoothLat, lng: smoothLng }

           // Update live marker with smoothed position
           setCurrentLocation([smoothLat, smoothLng]);

           if (trackingStateRef.current !== 'recording') return;

           // --- Layer 3: Minimum Distance Gate ---
           // Only record a new waypoint if we've physically moved at least 3 meters
           // from the last recorded point. This is the primary fix for drift-while-stationary.
           const MIN_DISTANCE_METERS = 3
           if (lastRecordedPos.current) {
             const dist = haversineDistance(
               lastRecordedPos.current.lat,
               lastRecordedPos.current.lng,
               smoothLat,
               smoothLng
             )
             if (dist < MIN_DISTANCE_METERS) return;
           }

           // All filters passed — record the smoothed point
           lastRecordedPos.current = { lat: smoothLat, lng: smoothLng }
           setCurrentPath(prev => [...prev, [smoothLng, smoothLat]])
        },
        (error) => {
           console.error("GPS Error:", error);
           alert("Gagal mendapatkan lokasi GPS: " + error.message);
           stopGps();
        },
        { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
      );
    }
  }

  const pauseGps = () => {
    setTrackingState('paused');
  }

  const stopGps = () => {
    if (watchId.current !== null) {
       navigator.geolocation.clearWatch(watchId.current);
       watchId.current = null;
    }
    setTrackingState('idle');
    setCurrentLocation(null);
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    }
  }, [])

  return (
    <div className="relative w-full h-full">
      <MapContainer 
        center={[-6.3115, 106.8202]} 
        zoom={16} 
        minZoom={15}
        maxZoom={19}
        maxBounds={[[-6.320, 106.810], [-6.300, 106.830]]}
        maxBoundsViscosity={1.0}
        className="w-full h-full z-0"
      >
      <TileLayer
        attribution='&copy; Ragunan Zoo & Esri'
        url="/tiles/{z}/{x}/{y}.jpg"
        minZoom={15}
        maxZoom={19}
      />
        
        <MapClickHandler onMapClick={handleMapClick} />

        {/* Existing Paths */}
        {existingPaths.map(p => (
          <Polyline 
            key={p.id} 
            positions={p.coordinates.map((c: any) => [c[1], c[0]])} 
            color="#94a3b8" 
            weight={4}
            opacity={0.6}
          />
        ))}

        {/* Current Drawing Path */}
        {currentPath.length > 0 && (
          <Polyline 
            positions={currentPath.map(c => [c[1], c[0]])} 
            color="#8b5cf6" 
            weight={5} 
          />
        )}

        {/* Current Location Marker & Auto Panning */}
        {currentLocation && trackingState !== 'idle' && (
          <>
            <Marker position={currentLocation} />
            <RecenterAutomatically lat={currentLocation[0]} lng={currentLocation[1]} />
          </>
        )}
      </MapContainer>

      {/* GPS Tracking Controls */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[1000] bg-white p-2 rounded-2xl shadow-xl flex items-center gap-2 border border-slate-200">
        
        <button 
          onClick={() => setMapType(m => m === 'default' ? 'satellite' : 'default')}
          className="flex items-center gap-2 px-3 py-2 bg-gray-50 text-gray-700 hover:bg-gray-100 font-medium rounded-xl border border-gray-200"
          title="Ganti Tampilan Peta"
        >
          <Layers size={18} />
          <span className="hidden sm:inline">{mapType === 'default' ? 'Satelit' : 'Peta Biasa'}</span>
        </button>
        <div className="w-px h-6 bg-slate-200 mx-1"></div>
        {trackingState === 'idle' ? (
          <button 
            onClick={startGps}
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 font-medium rounded-xl"
          >
            <MapPin size={18} />
            Mulai Rekam GPS
          </button>
        ) : (
          <>
            {trackingState === 'paused' ? (
              <button 
                onClick={startGps}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 font-medium rounded-xl"
              >
                <Play size={18} />
                Lanjutkan
              </button>
            ) : (
              <button 
                onClick={pauseGps}
                className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 hover:bg-amber-100 font-medium rounded-xl"
              >
                <Pause size={18} />
                Jeda
              </button>
            )}
            <button 
              onClick={stopGps}
              className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 font-medium rounded-xl"
            >
              <Square size={18} />
              Berhenti
            </button>
            
            <div className="flex items-center gap-2 px-3 text-sm font-medium text-slate-500">
              {trackingState === 'recording' ? (
                <span className="flex items-center gap-1.5 text-blue-600">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
                  </span>
                  Merekam
                </span>
              ) : (
                <span className="text-amber-600">Dijeda</span>
              )}
              {gpsAccuracy !== null && (
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  gpsAccuracy <= 10 ? 'bg-emerald-100 text-emerald-700' :
                  gpsAccuracy <= 20 ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-600'
                }`}>
                  ±{gpsAccuracy}m
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Editor Controls */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] bg-white p-3 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-200">
        <input 
          type="text" 
          value={pathName}
          onChange={e => setPathName(e.target.value)}
          placeholder="Nama Jalur (mis: Jl. Danau)" 
          className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 w-64"
        />
        
        <div className="flex items-center gap-2 font-medium text-sm text-slate-500 bg-slate-100 px-3 py-2 rounded-xl">
          <span>{currentPath.length} Titik</span>
        </div>

        <button 
          onClick={undoLast}
          disabled={currentPath.length === 0}
          className="px-4 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 font-medium rounded-xl disabled:opacity-50"
        >
          Undo
        </button>

        <button 
          onClick={handleSave}
          disabled={isSaving || currentPath.length < 2 || !pathName}
          className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl shadow-sm disabled:opacity-50"
        >
          {isSaving ? 'Menyimpan...' : 'Simpan Jalur'}
        </button>
      </div>
    </div>
  )
}
