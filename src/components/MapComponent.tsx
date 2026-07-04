'use client'

import { useEffect, useState, useRef, useCallback, memo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
// Note: leaflet-routing-machine CSS only — JS routing is done via /api/route proxy
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css'
import { Navigation, MapPin, X, Users, Share2, Info } from 'lucide-react'

// Fix Leaflet default icon issue in Next.js
const customIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

// Dynamic user location icon (Triangle with heading or blue circle fallback)
const getUserIcon = (heading: number | null) => {
  if (heading !== null && heading !== undefined) {
    return new L.DivIcon({
      html: `<div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; transform: rotate(${heading}deg); transform-origin: center; transition: transform 0.3s ease;">
               <div style="position: absolute; width: 100%; height: 100%; background: #3b82f6; border-radius: 50%; opacity: 0.2; animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;"></div>
               <svg viewBox="0 0 24 24" fill="#2563eb" stroke="white" stroke-width="2" style="width: 24px; height: 24px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4)); position: relative; z-index: 10;">
                 <path d="M12 2L22 22L12 18L2 22L12 2Z" />
               </svg>
             </div>`,
      className: 'bg-transparent',
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    })
  }

  return new L.DivIcon({
    html: `<div style="position: relative; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
             <div style="position: absolute; width: 100%; height: 100%; background: #3b82f6; border-radius: 50%; opacity: 0.3; animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;"></div>
             <div style="width: 14px; height: 14px; background: #2563eb; border: 2px solid white; border-radius: 50%; box-shadow: 0 1px 4px rgba(0,0,0,0.4); z-index: 10;"></div>
           </div>`,
    className: 'bg-transparent',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12]
  })
}

// Custom destination icon
const destIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

type Location = {
  id: string
  name: string
  description: string | null
  type: string
  latitude: number
  longitude: number
  iconUrl?: string
  imageUrl?: string
  audioUrl?: string
  feedingTime?: string
}

type GroupMember = {
  id: string
  name: string
  latitude: number
  longitude: number
}

// Function to calculate if feeding time is approaching (within 30 mins before or 15 mins after)
const isFeedingTimeApproaching = (timeStr?: string | null) => {
  if (!timeStr) return false;
  const now = new Date();
  const [hours, minutes] = timeStr.split(':').map(Number);
  const feedingDate = new Date();
  feedingDate.setHours(hours, minutes, 0, 0);
  const diffMinutes = (feedingDate.getTime() - now.getTime()) / (1000 * 60);
  return diffMinutes >= -15 && diffMinutes <= 30;
}

const getFeedingMessage = (timeStr: string) => {
  const now = new Date();
  const [hours, minutes] = timeStr.split(':').map(Number);
  const feedingDate = new Date();
  feedingDate.setHours(hours, minutes, 0, 0);
  const diffMinutes = Math.round((feedingDate.getTime() - now.getTime()) / (1000 * 60));

  if (diffMinutes > 0) return `Dimulai dalam ${diffMinutes} menit!`;
  if (diffMinutes <= 0 && diffMinutes >= -15) return `Sedang berlangsung!`;
  return `Jam: ${timeStr}`;
}

// Function to generate DivIcon from emoji
const getEmojiIcon = (emojiStr: string | undefined | null, timeStr?: string | null, type?: string) => {
  const isFeeding = isFeedingTimeApproaching(timeStr);
  const emoji = emojiStr || '📍';
  
  const isKandang = type === 'KANDANG';
  const bgColor = isFeeding ? '#ef4444' : (isKandang ? '#16a34a' : '#2563eb');
  
  const badgeHtml = isFeeding ? `<div style="position: absolute; top: -2px; right: -2px; background: #ef4444; border-radius: 50%; width: 12px; height: 12px; box-shadow: 0 0 0 2px white; animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;"></div>` : '';

  // Teardrop map pin shape using SVG
  const svgHtml = `
    <div class="group cursor-pointer" style="width: 36px; height: 44px;">
      <div class="transition-transform group-hover:scale-110 duration-300" style="position: relative; width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.3));">
        <svg viewBox="0 0 32 40" width="36" height="44" style="position: absolute; top: 0; left: 0;">
          <path d="M16 0C7.16 0 0 7.16 0 16c0 11.43 16 24 16 24s16-12.57 16-24C32 7.16 24.84 0 16 0z" fill="${bgColor}" stroke="white" stroke-width="2"/>
          <circle cx="16" cy="15" r="10" fill="white" />
        </svg>
        <div style="position: absolute; top: 6px; font-size: 14px; z-index: 10;">${emoji}</div>
        ${badgeHtml}
      </div>
    </div>
  `;

  return new L.DivIcon({
    html: svgHtml,
    className: 'bg-transparent',
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -44]
  });
}

function RoutingMachine({ source, destination, map, setRouteInfo, routingMode }: { source: L.LatLng | null, destination: L.LatLng | null, map: L.Map | null, setRouteInfo: (info: {distance: number, time: number, isEstimated?: boolean} | null) => void, routingMode: 'path' | 'straight' }) {
  const routeLineRef = useRef<L.Polyline | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const lastSourceRef = useRef<L.LatLng | null>(null)
  const lastDestinationRef = useRef<L.LatLng | null>(null)

  useEffect(() => {
    if (!map || !source || !destination) {
      setRouteInfo(null)
      if (routeLineRef.current) {
        map?.removeLayer(routeLineRef.current)
        routeLineRef.current = null
      }
      return
    }

    // Check if destination changed (always recalculate when destination is new)
    const destinationChanged = !lastDestinationRef.current
      || lastDestinationRef.current.lat !== destination.lat
      || lastDestinationRef.current.lng !== destination.lng

    const routingModeChanged = (routeLineRef.current as any)?._routingMode !== routingMode

    // Only skip recalculation if source hasn't moved AND destination hasn't changed AND routing mode hasn't changed
    if (
      !destinationChanged &&
      !routingModeChanged &&
      lastSourceRef.current &&
      lastSourceRef.current.distanceTo(source) < 15 &&
      routeLineRef.current
    ) {
      return
    }

    lastSourceRef.current = source
    lastDestinationRef.current = destination

    // Cleanup old route line before fetching new one
    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current)
      routeLineRef.current = null
    }

    // Cancel previous fetch
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const drawRoute = (coords: L.LatLngExpression[], distance: number, duration: number) => {
      const routeLine = L.polyline(coords, {
        color: '#7C3AED',
        weight: 5,
        opacity: 0.85,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map)
      routeLineRef.current = routeLine
      ;(routeLineRef.current as any)._routingMode = 'path'
      setRouteInfo({ distance, time: duration })
    }

    const fetchRoute = async () => {
      // Calculate straight-line distance as baseline
      const straightLineDist = map.distance(source, destination)

      try {
        const url = `/api/route?start=${source.lng},${source.lat}&end=${destination.lng},${destination.lat}`
        if (controller.signal.aborted) return

        const res = await fetch(url, { signal: controller.signal })
        const data = await res.json()

        if (controller.signal.aborted) return

        if (res.ok && data.code === 'Ok' && data.routes && data.routes.length > 0) {
          const best = data.routes[0]

          const ratio = straightLineDist > 0 ? best.distance / straightLineDist : 1
          if (ratio > 25.0) {
            console.warn(`Route (${Math.round(best.distance)}m) is ${ratio.toFixed(1)}x longer than straight line. No route drawn.`)
            setRouteInfo(null)
            return
          }

          const coords: L.LatLngExpression[] = best.geometry.coordinates.map(
            (c: [number, number]) => [c[1], c[0]] as L.LatLngExpression
          )
          drawRoute(coords, best.distance, best.duration)
          return
        } else {
          console.warn('Routing API returned no route or error:', data.error || data.code)
        }
      } catch (err: any) {
        if (err.name === 'AbortError') return
        console.warn('Route fetch failed:', err)
      }

      // If routing fails, show nothing
      console.warn('Routing failed — no route drawn.')
      setRouteInfo(null)
    }

    fetchRoute()

    return () => {
      controller.abort()
    }
  }, [map, source, destination, setRouteInfo])

  // Cleanup effect when unmounting
  useEffect(() => {
    return () => {
      if (routeLineRef.current && map) {
        map.removeLayer(routeLineRef.current)
      }
    }
  }, [map])

  return null
}

export default function MapComponent() {
  const [locations, setLocations] = useState<Location[]>([])
  const [userPos, setUserPos] = useState<L.LatLng | null>(null)
  const [userHeading, setUserHeading] = useState<number | null>(null)
  const [userAccuracy, setUserAccuracy] = useState<number | null>(null)
  const [targetPos, setTargetPos] = useState<L.LatLng | null>(null)
  const [isTracking, setIsTracking] = useState(false)
  const [map, setMap] = useState<L.Map | null>(null)

  const [isFollowingUser, setIsFollowingUser] = useState(false)
  const isFollowingRef = useRef(false)

  const setFollowing = useCallback((val: boolean) => {
    setIsFollowingUser(val)
    isFollowingRef.current = val
  }, [])

  // Handle Map Drag to disable Follow Mode
  useEffect(() => {
    if (!map) return
    const onDragStart = () => {
      if (isFollowingRef.current) {
        setFollowing(false)
      }
    }
    map.on('dragstart', onDragStart)
    return () => {
      map.off('dragstart', onDragStart)
    }
  }, [map, setFollowing])

  // Handle Compass Heading
  useEffect(() => {
    if (!isTracking) return
    
    const handleOrientation = (e: DeviceOrientationEvent) => {
      // iOS webkitCompassHeading
      if ('webkitCompassHeading' in e && (e as any).webkitCompassHeading !== undefined) {
        setUserHeading((e as any).webkitCompassHeading)
      } else if (e.absolute && e.alpha !== null) {
        // Android / Standard absolute orientation
        setUserHeading(360 - e.alpha)
      }
    }

    window.addEventListener('deviceorientationabsolute', handleOrientation)
    window.addEventListener('deviceorientation', handleOrientation)
    
    return () => {
      window.removeEventListener('deviceorientationabsolute', handleOrientation)
      window.removeEventListener('deviceorientation', handleOrientation)
    }
  }, [isTracking])

  // Auto-redirect to HTTPS if accessed via insecure HTTP IP
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.isSecureContext && window.location.protocol === 'http:') {
      // Only redirect in production (not localhost dev)
      if (!window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1')) {
        window.location.href = 'https://yaninfo.tail14acf1.ts.net'
      }
    }
  }, [])
  const [search, setSearch] = useState('')
  const [activeFilterId, setActiveFilterId] = useState<string>('all')
  const [selectedLoc, setSelectedLoc] = useState<Location | null>(null)
  const [routeInfo, setRouteInfo] = useState<{distance: number, time: number, isEstimated?: boolean} | null>(null)
  
  const [groupId, setGroupId] = useState<string | null>(null)
  const [memberId, setMemberId] = useState<string | null>(null)
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([])
  const [showJoinModal, setShowJoinModal] = useState(false)
  const [joinName, setJoinName] = useState('')
  const [isCreatingGroup, setIsCreatingGroup] = useState(false)
  const [showInfoModal, setShowInfoModal] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [infoData, setInfoData] = useState<any>(null)
  const [dataUpdateAvailable, setDataUpdateAvailable] = useState(false)
  const [offlineStatus, setOfflineStatus] = useState<'idle'|'downloading'|'done'|'error'>('idle')
  const [offlineLastSynced, setOfflineLastSynced] = useState<string|null>(null)
  const [locationsLoaded, setLocationsLoaded] = useState(false)

  // Track viewport height for mobile browsers (address bar changes)
  const [viewportH, setViewportH] = useState<string>('100svh')

  // Check for data version updates on mount
  useEffect(() => {
    const lastSynced = localStorage.getItem('mapOfflineLastSynced')
    setOfflineLastSynced(lastSynced)
    if (!lastSynced) return // never downloaded, no update check needed

    fetch('/api/data-version')
      .then(r => r.json())
      .then(data => {
        if (data.ok && data.version && new Date(data.version) > new Date(lastSynced)) {
          setDataUpdateAvailable(true)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const updateVH = () => {
      const vh = window.innerHeight
      setViewportH(`${vh}px`)
      document.documentElement.style.setProperty('--app-height', `${vh}px`)
    }
    updateVH()
    window.addEventListener('resize', updateVH)
    window.addEventListener('orientationchange', updateVH)
    return () => {
      window.removeEventListener('resize', updateVH)
      window.removeEventListener('orientationchange', updateVH)
    }
  }, [])

  useEffect(() => {
    fetch('/api/settings?key=INFO_TIKET')
      .then(res => res.json())
      .then(data => {
        if (data?.value) {
          try {
            setInfoData(JSON.parse(data.value))
          } catch (e) {
            console.error('Failed to parse INFO_TIKET')
          }
        }
      })
      .catch(err => console.error(err))
  }, [])

  // Screen Wake Lock to prevent screen from sleeping
  useEffect(() => {
    let wakeLock: any = null

    const requestWakeLock = async () => {
      if (!('wakeLock' in navigator)) return
      try {
        wakeLock = await (navigator as any).wakeLock.request('screen')
        console.log('Screen Wake Lock acquired')
        
        wakeLock.addEventListener('release', () => {
          console.log('Screen Wake Lock released')
        })
      } catch (err: any) {
        console.error(`Wake Lock error: ${err.name}, ${err.message}`)
      }
    }

    requestWakeLock()

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock()
      }
    }

    const handleUserInteraction = () => {
      if (!wakeLock || wakeLock.released) {
        requestWakeLock()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    document.addEventListener('click', handleUserInteraction)
    document.addEventListener('touchstart', handleUserInteraction, { passive: true })

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      document.removeEventListener('click', handleUserInteraction)
      document.removeEventListener('touchstart', handleUserInteraction)
      if (wakeLock !== null) {
        wakeLock.release().catch(() => {})
      }
    }
  }, [])

  const watchIdRef = useRef<number | null>(null)

  useEffect(() => {
    fetch(`/api/locations?t=${Date.now()}`, { next: { revalidate: 300 } })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setLocations(data)
          setLocationsLoaded(true)
        }
      })
      .catch(() => setLocationsLoaded(true))

    // Check URL for group ID
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search)
      const gId = urlParams.get('group')
      if (gId) {
        setGroupId(gId)
        if (!memberId) {
          setShowJoinModal(true)
        }
      }
    }
  }, [])

  // Sync group data every 5 seconds — pauses when tab is hidden (battery-aware)
  useEffect(() => {
    if (!groupId || !memberId || !userPos) return
    
    const syncData = async () => {
      // Skip syncing if the tab/app is in the background to save battery & data
      if (document.visibilityState === 'hidden') return

      try {
        const res = await fetch('/api/group/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            groupId,
            memberId,
            latitude: userPos.lat,
            longitude: userPos.lng
          })
        })
        const data = await res.json()
        if (Array.isArray(data)) {
          setGroupMembers(data.filter((m: any) => m.id !== memberId))
        }
      } catch (err) {
        console.error('Sync failed', err)
      }
    }

    syncData() // run immediately once
    const intervalId = setInterval(syncData, 5000)

    // When user comes back to the tab, sync immediately
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') syncData()
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [groupId, memberId, userPos])

  const createAndJoinGroup = async () => {
    try {
      setIsCreatingGroup(true)
      const res = await fetch('/api/group/create', { method: 'POST' })
      const data = await res.json()
      setGroupId(data.id)
      setShowJoinModal(true)
      // Update URL without reloading
      const url = new URL(window.location.href)
      url.searchParams.set('group', data.id)
      window.history.pushState({}, '', url)
    } catch (err) {
      alert('Gagal membuat grup')
    } finally {
      setIsCreatingGroup(false)
    }
  }

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!joinName.trim() || !groupId) return
    
    if (!userPos) {
       startTracking()
       alert('Sedang mencari lokasi GPS Anda... Silakan klik Gabung lagi dalam beberapa detik.')
       return
    }

    try {
      const res = await fetch('/api/group/join', {
        method: 'POST',
        body: JSON.stringify({
          groupId,
          name: joinName,
          latitude: userPos.lat,
          longitude: userPos.lng
        })
      })
      const data = await res.json()
      setMemberId(data.id)
      setShowJoinModal(false)
      alert('Berhasil bergabung! Silakan bagikan link URL saat ini ke keluarga Anda.')
    } catch (err) {
      alert('Gagal bergabung ke grup')
    }
  }

  const leaveGroup = () => {
    if (window.confirm('Apakah Anda yakin ingin keluar/batal dari grup keluarga ini?')) {
      setGroupId(null)
      setMemberId(null)
      setGroupMembers([])
      setShowJoinModal(false)
      
      // Remove ?group= from URL
      const url = new URL(window.location.href)
      url.searchParams.delete('group')
      window.history.replaceState({}, '', url)
    }
  }

  const startTracking = () => {
    if (!navigator.geolocation) {
      alert('Geolocation tidak didukung di browser Anda.')
      return
    }

    setIsTracking(true)
    setFollowing(true)
    
    // Watch position continuously (this will also trigger immediately for the first location)
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const newPos = new L.LatLng(pos.coords.latitude, pos.coords.longitude)
        
        let newHeading = pos.coords.heading;
        setUserAccuracy(pos.coords.accuracy)

        setUserPos((prevPos) => {
          // Optimization: Skip updating state if moved less than 5 meters to prevent excessive re-renders
          if (prevPos && prevPos.distanceTo(newPos) < 5) {
            return prevPos;
          }

          if (newHeading === null && prevPos && prevPos.distanceTo(newPos) > 2) {
            // Calculate bearing manually if moved more than 2 meters
            const lat1 = prevPos.lat * Math.PI / 180;
            const lat2 = newPos.lat * Math.PI / 180;
            const lng1 = prevPos.lng * Math.PI / 180;
            const lng2 = newPos.lng * Math.PI / 180;
            const dLng = lng2 - lng1;

            const y = Math.sin(dLng) * Math.cos(lat2);
            const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
            let bearing = Math.atan2(y, x) * 180 / Math.PI;
            newHeading = (bearing + 360) % 360;
          }
          
          if (newHeading !== null) {
            setUserHeading(newHeading)
          }

          // Initial setup for userPos (flyTo) vs continuous tracking (panTo)
          if (!prevPos && map) {
            map.flyTo(newPos, 18, { animate: true })
          } else if (map && isFollowingRef.current) {
            map.panTo(newPos, { animate: true })
          }
          return newPos
        })
      },
      (err) => {
        console.error('GPS Error:', err)
        if (err.message?.includes('secure origins')) {
          alert('GPS memerlukan koneksi HTTPS.\n\nAnda akan dialihkan ke URL yang aman...')
          window.location.href = 'https://yaninfo.tail14acf1.ts.net'
          return
        }
        
        let errorMsg = 'Gagal mendapatkan lokasi GPS.'
        if (err.code === 1) {
          errorMsg = 'Akses GPS ditolak! Mohon izinkan lokasi di pengaturan browser/HP Anda untuk menggunakan fitur ini.'
        } else if (err.code === 2) {
          errorMsg = 'Sinyal GPS hilang atau tidak tersedia (Mungkin Anda di dalam gedung tertutup).'
        } else if (err.code === 3) {
          errorMsg = 'Waktu permintaan GPS habis (Timeout).'
        }
        
        alert(errorMsg)
        setIsTracking(false)
        stopTracking()
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    )
  }

  const stopTracking = () => {
    setIsTracking(false)
    setFollowing(false)
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
  }

  const toggleTracking = async () => {
    if (isTracking) {
      if (!isFollowingUser) {
        // If tracking is active but we are not following, just re-center
        setFollowing(true)
        if (userPos && map) {
          map.flyTo(userPos, 18, { animate: true })
        }
        return
      }
      stopTracking()
    } else {
      // Request orientation permission if needed (iOS)
      if (typeof (DeviceOrientationEvent as any) !== 'undefined' && typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        try {
          const permission = await (DeviceOrientationEvent as any).requestPermission()
          if (permission !== 'granted') {
             console.warn('Device orientation permission denied')
          }
        } catch (e) {
          console.error('Error requesting orientation permission', e)
        }
      }
      startTracking()
    }
  }

  const routeTo = (loc: Location) => {
    setSearch('')
    setIsFilterOpen(false)
    setSelectedLoc(loc)
    const pos = L.latLng(loc.latitude, loc.longitude)
    setTargetPos(pos)
    setRouteInfo(null)
    
    if (map) {
      map.closePopup()
      // Fly to the destination so user can see what they searched for
      map.flyTo(pos, 17, { animate: true })
    }
  }

  const routeToNearest = (keyword: string) => {
    if (!userPos) {
      alert("Harap aktifkan GPS Anda (Tombol Lokasi Saya di kanan bawah) terlebih dahulu untuk mencari fasilitas terdekat.")
      startTracking()
      return
    }

    // Filter based on keyword (toilet, masjid, pintu)
    const facilities = locations.filter(l => 
      l.name.toLowerCase().includes(keyword.toLowerCase()) || 
      (l.description && l.description.toLowerCase().includes(keyword.toLowerCase())) ||
      l.type.toLowerCase().includes(keyword.toLowerCase())
    )

    if (facilities.length === 0) {
      alert(`Maaf, tidak ada ${keyword} yang ditemukan di data peta saat ini.`)
      return
    }

    let nearest = facilities[0]
    let minDistance = userPos.distanceTo(new L.LatLng(nearest.latitude, nearest.longitude))

    for (let i = 1; i < facilities.length; i++) {
      const loc = facilities[i]
      const dist = userPos.distanceTo(new L.LatLng(loc.latitude, loc.longitude))
      if (dist < minDistance) {
        minDistance = dist
        nearest = loc
      }
    }

    // Give visual feedback before routing
    alert(`Ditemukan ${keyword} terdekat: ${nearest.name}\nJarak garis lurus: ${Math.round(minDistance)} meter. Mengarahkan rute...`)
    routeTo(nearest)
  }

  // Smart search: map common animal keywords → location name keywords
  const ANIMAL_ALIASES: Record<string, string[]> = {
    'harimau': ['harimau', 'tiger'],
    'singa': ['singa', 'lion'],
    'gajah': ['gajah', 'elephant'],
    'jerapah': ['jerapah', 'giraffe'],
    'zebra': ['zebra'],
    'orang utan': ['orang utan', 'orangutan'],
    'buaya': ['buaya', 'crocodile', 'reptil'],
    'ular': ['ular', 'python', 'reptil'],
    'komodo': ['komodo', 'biawak'],
    'beruang': ['beruang', 'bear'],
    'kuda nil': ['kuda nil', 'hippo'],
    'rusa': ['rusa', 'deer'],
    'kancil': ['kancil'],
    'merak': ['merak', 'peacock', 'burung'],
    'flamingo': ['flamingo', 'burung'],
    'penguin': ['penguin'],
    'lumba': ['lumba', 'dolphin'],
    'kura': ['kura', 'turtle'],
    'toilet': ['toilet', 'wc', 'kamar kecil'],
    'masjid': ['masjid', 'mushola', 'sholat'],
    'pintu': ['pintu', 'gerbang', 'keluar', 'masuk'],
    'kantor': ['kantor', 'informasi', 'pelayanan'],
    'klinik': ['klinik', 'kesehatan', 'p3k'],
    'parkir': ['parkir', 'parking'],
    'restoran': ['restoran', 'makan', 'warung', 'kantin'],
  }

  const smartSearch = (q: string, locs: Location[]) => {
    const q2 = q.toLowerCase().trim()
    if (!q2) return []

    // Expand query using aliases
    const keywords: string[] = [q2]
    for (const [alias, variants] of Object.entries(ANIMAL_ALIASES)) {
      if (variants.some(v => q2.includes(v) || v.includes(q2))) {
        keywords.push(alias, ...variants)
      }
    }

    return locs.filter(l => {
      const haystack = `${l.name} ${l.type} ${l.description ?? ''}`.toLowerCase()
      return keywords.some(kw => haystack.includes(kw))
    })
  }

  const filteredLocations = search ? smartSearch(search, locations) : []

  const quickFilters = [
    { id: 'all', label: 'Semua', filterFn: () => true },
    { id: 'kandang', label: '🐾 Satwa', filterFn: (l: Location) => l.type === 'KANDANG' },
    { id: 'fasilitas', label: 'ℹ️ Fasilitas', filterFn: (l: Location) => l.type === 'FASILITAS' },
    { id: 'toilet', label: '🚽 Toilet', filterFn: (l: Location) => l.name.toLowerCase().includes('toilet') || l.name.toLowerCase().includes('wc') },
    { id: 'masjid', label: '🕌 Masjid', filterFn: (l: Location) => l.name.toLowerCase().includes('masjid') || l.name.toLowerCase().includes('mushola') },
  ]

  const activeFilterFn = quickFilters.find(f => f.id === activeFilterId)?.filterFn || (() => true)
  const mapLocations = locations.filter(activeFilterFn)

  const copyGroupLink = () => {
    const url = new URL(window.location.href)
    if (groupId) {
      url.searchParams.set('group', groupId)
      navigator.clipboard.writeText(url.toString())
      alert('Tautan grup berhasil disalin! Kirimkan ke WhatsApp keluarga Anda.')
    }
  }

  return (
    <div className="relative w-full overflow-hidden" style={{ height: viewportH }}>
      {/* ─── INITIAL LOADING OVERLAY ─── */}
      {!locationsLoaded && (
        <div className="absolute inset-0 z-[3000] bg-gray-50 flex flex-col items-center justify-center animate-out fade-out duration-500 fill-mode-forwards" style={{ animationDelay: '200ms' }}>
          <div className="w-16 h-16 mb-4 relative">
            <div className="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center text-2xl">🗺️</div>
          </div>
          <h2 className="text-gray-800 font-bold text-lg mb-1">Memuat Peta...</h2>
          <p className="text-gray-500 text-sm animate-pulse">Menyiapkan data satwa & fasilitas</p>
        </div>
      )}

      {/* ─── TOP: Search Bar Only ─── */}
      <div
        className="absolute left-0 right-0 z-[1000] px-3 pointer-events-none"
        style={{
          top: 0,
          paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
          maxWidth: '480px',
          margin: '0 auto',
        }}
      >
        <div className="bg-white/80 backdrop-blur-2xl shadow-2xl rounded-2xl p-3 pointer-events-auto border border-white/60 animate-in slide-in-from-top-4 duration-500 ease-out">
          {/* Search + Info button */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Cari kandang atau fasilitas..."
              className="w-full bg-white/50 backdrop-blur-sm rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-all text-gray-800 text-sm border border-white/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              onClick={() => setShowInfoModal(true)}
              className="flex-shrink-0 bg-blue-50 text-blue-600 rounded-xl w-11 h-11 flex items-center justify-center hover:bg-blue-100 transition-colors border border-blue-100"
              title="Informasi & Tiket"
            >
              <Info size={22} />
            </button>
          </div>

          {/* Filter toggle */}
          <div className="mt-2">
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-2 text-xs font-semibold text-gray-600 bg-gray-100/80 px-3 py-1.5 rounded-full hover:bg-gray-200 transition-colors"
            >
              <span>Kategori & Filter</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transform transition-transform ${isFilterOpen ? 'rotate-180' : ''}`}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {isFilterOpen && (
              <div className="flex gap-2 mt-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                {quickFilters.map(filter => (
                  <button
                    key={filter.id}
                    onClick={() => setActiveFilterId(filter.id)}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      activeFilterId === filter.id
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search results */}
          {search && (
            <div className="mt-2 max-h-48 overflow-y-auto">
              {filteredLocations.map(loc => (
                <button
                  key={loc.id}
                  onClick={() => routeTo(loc)}
                  className="w-full text-left px-3 py-2.5 hover:bg-blue-50/50 rounded-xl transition-colors border-b border-gray-100 last:border-0"
                >
                  <div className="font-semibold text-gray-800 text-sm">{loc.name}</div>
                  <div className="text-xs text-gray-500">{loc.type}</div>
                </button>
              ))}
              {filteredLocations.length === 0 && (
                <div className="p-3 text-center text-gray-500 text-sm">Tidak ditemukan</div>
              )}
            </div>
          )}
        </div>
      </div>
      
      {/* ═══════════════════════════════════════════════
           UNIFIED BOTTOM PANEL — everything stacked, no overlap
          ═══════════════════════════════════════════════ */}
      <div
        className="absolute left-0 right-0 z-[1000]"
        style={{ bottom: 0 }}
      >
        {/* ── Row 1: Control Bar (Grup left / Offline+GPS right) ── */}
        <div className="flex justify-between items-center px-3 py-2 gap-3">
          {/* Left: Grup / Share buttons */}
          <div className="flex items-center gap-2">
            {!groupId ? (
              <button
                onClick={createAndJoinGroup}
                disabled={isCreatingGroup}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 active:scale-95 transition-all border border-indigo-500/50 text-xs font-bold backdrop-blur-md"
              >
                <Users size={14} />
                {isCreatingGroup ? 'Membuat...' : 'Grup'}
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={copyGroupLink}
                  className="flex items-center gap-1.5 px-3 py-2 bg-white/85 text-indigo-700 rounded-full shadow-md hover:bg-white active:scale-95 transition-all border border-indigo-200 text-xs font-bold backdrop-blur-md"
                >
                  <Share2 size={13} />
                  Bagikan
                </button>
                <button
                  onClick={leaveGroup}
                  className="flex items-center gap-1 px-2.5 py-2 bg-white/85 text-red-500 rounded-full shadow-md hover:bg-red-50 active:scale-95 transition-all border border-red-200 backdrop-blur-md"
                  title="Keluar Grup"
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>

          {/* Right: Offline + GPS */}
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                if (offlineStatus === 'downloading') return
                setOfflineStatus('downloading')
                setDataUpdateAvailable(false)
                try {
                  const res = await fetch('/tiles_list.json')
                  const urls = await res.json()
                  const cache = await caches.open('internal-tiles')
                  let count = 0
                  for(const url of urls) {
                    await cache.add(url).catch(()=>{})
                    count++
                    if (count % 50 === 0) {
                      setOfflineStatus('downloading')
                    }
                  }
                  const now = new Date().toISOString()
                  localStorage.setItem('mapOfflineLastSynced', now)
                  setOfflineLastSynced(now)
                  setOfflineStatus('done')
                  setTimeout(() => setOfflineStatus('idle'), 3000)
                } catch {
                  setOfflineStatus('error')
                  setTimeout(() => setOfflineStatus('idle'), 3000)
                }
              }}
              className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-full shadow-md backdrop-blur-md border text-xs font-bold transition-all active:scale-95 ${
                offlineStatus === 'downloading'
                  ? 'bg-violet-100 text-violet-500 border-violet-200 cursor-wait'
                  : offlineStatus === 'done'
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                  : offlineStatus === 'error'
                  ? 'bg-red-100 text-red-600 border-red-300'
                  : dataUpdateAvailable
                  ? 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
                  : 'bg-white/85 text-violet-600 border-violet-200 hover:bg-violet-50'
              }`}
            >
              {/* Red update badge */}
              {dataUpdateAvailable && offlineStatus === 'idle' && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse" />
              )}
              <span>
                {offlineStatus === 'downloading' ? '⏳ Unduh...' :
                 offlineStatus === 'done' ? '✅ Tersimpan' :
                 offlineStatus === 'error' ? '❌ Gagal' :
                 dataUpdateAvailable ? '🔄 Ada Update' :
                 offlineLastSynced ? '✓ Offline' : '⬇ Offline'}
              </span>
            </button>
            <button
              onClick={toggleTracking}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full shadow-md backdrop-blur-md border active:scale-95 text-xs font-bold transition-all ${
                isTracking
                  ? isFollowingUser
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-white/85 text-blue-600 border-blue-400'
                  : 'bg-white/85 text-blue-600 border-blue-200 hover:bg-blue-50'
              }`}
            >
              <Navigation size={14} className={isTracking && isFollowingUser ? 'animate-pulse' : ''} />
              {isTracking ? (isFollowingUser ? 'Mengikuti' : 'Re-center') : 'Lokasi'}
            </button>
          </div>
        </div>

        {/* ── Row 2: Quick Actions (Toilet/Masjid/Pintu) — only when no active route ── */}
        {!selectedLoc && (
          <div className="flex gap-2 px-3 pb-2.5">
            <button onClick={() => routeToNearest('toilet')} className="flex-1 flex flex-col items-center justify-center py-2 bg-white/90 text-blue-700 rounded-2xl border border-white/60 shadow-lg backdrop-blur-md hover:bg-white active:scale-95 transition-all">
              <span className="text-lg">🚽</span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-center leading-tight mt-0.5">Toilet<br/>Terdekat</span>
            </button>
            <button onClick={() => routeToNearest('masjid')} className="flex-1 flex flex-col items-center justify-center py-2 bg-white/90 text-emerald-700 rounded-2xl border border-white/60 shadow-lg backdrop-blur-md hover:bg-white active:scale-95 transition-all">
              <span className="text-lg">🕌</span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-center leading-tight mt-0.5">Masjid<br/>Terdekat</span>
            </button>
            <button onClick={() => routeToNearest('pintu')} className="flex-1 flex flex-col items-center justify-center py-2 bg-white/90 text-red-700 rounded-2xl border border-white/60 shadow-lg backdrop-blur-md hover:bg-white active:scale-95 transition-all">
              <span className="text-lg">🚪</span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-center leading-tight mt-0.5">Pintu<br/>Keluar</span>
            </button>
          </div>
        )}

        {/* ── Row 3: Bottom Sheet (Route + Location) — only when active route ── */}
        {selectedLoc && (
          <div className="bg-white/95 backdrop-blur-2xl border-t border-gray-200/60 shadow-2xl px-4 pt-3 animate-in slide-in-from-bottom-2 duration-300"
               style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom, 16px))' }}
          >
            {routeInfo && (
              <div className="flex items-center justify-between gap-2 mb-2.5 px-3 py-2.5 rounded-xl text-white text-sm bg-blue-600">
                <div className="flex items-center gap-2">
                  <span className="text-base">🗺️</span>
                  <div>
                    <div className="font-bold leading-tight text-sm">
                      {routeInfo.distance > 1000
                        ? (routeInfo.distance / 1000).toFixed(1) + ' km'
                        : Math.round(routeInfo.distance) + ' m'}
                    </div>
                    <div className="text-[11px] text-white/80 leading-tight">Lewat jalur</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold leading-tight text-sm">~{Math.ceil(routeInfo.time / 60)} mnt</div>
                  <div className="text-[11px] text-white/80 leading-tight">jalan kaki</div>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-900 text-sm leading-tight truncate">{selectedLoc.name}</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">{selectedLoc.type}</p>
              </div>
              <button
                onClick={() => { setSelectedLoc(null); setTargetPos(null); setRouteInfo(null) }}
                className="flex-shrink-0 flex items-center gap-1.5 bg-red-50 text-red-600 border border-red-100 rounded-full px-3 py-1.5 text-xs font-bold hover:bg-red-100 active:scale-95 transition-all"
              >
                <X size={12} /> Tutup
              </button>
            </div>
          </div>
        )}

        {/* Safe area spacer when no bottom sheet */}
        {!selectedLoc && (
          <div style={{ height: 'max(0px, env(safe-area-inset-bottom, 0px))' }} />
        )}
      </div>

      {/* Join Group Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-[2000] bg-black/40 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-300">
          <form onSubmit={handleJoinGroup} className="bg-white/95 backdrop-blur-2xl border border-white/50 rounded-t-3xl sm:rounded-3xl p-6 w-full sm:max-w-sm shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-500 ease-out">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Users className="text-indigo-600" size={20} />
                Gabung Grup
              </h2>
              <button type="button" onClick={leaveGroup} className="text-gray-400 hover:text-red-500 transition-colors p-1 bg-gray-100 rounded-full">
                <X size={22} />
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-4">Masukkan nama panggilan Anda agar keluarga mudah mengenali di peta.</p>
            <input 
              type="text" 
              required
              placeholder="Contoh: Ayah, Ibu, Adik"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 mb-4 text-sm"
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
            />
            <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 text-sm">
              Mulai Bagikan Lokasi
            </button>
          </form>
        </div>
      )}

      {/* Info Modal */}
      {showInfoModal && (
        <div className="fixed inset-0 z-[2000] bg-black/40 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-300">
          <div className="bg-white/95 backdrop-blur-2xl border border-white/50 rounded-t-3xl sm:rounded-3xl p-5 w-full sm:max-w-md shadow-2xl overflow-y-auto animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-500 ease-out" style={{ maxHeight: '80dvh' }}>
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Info className="text-blue-600" size={20} />
                Info & Tiket Ragunan
              </h2>
              <button type="button" onClick={() => setShowInfoModal(false)} className="text-gray-400 hover:text-gray-600 bg-gray-100 rounded-full p-1 transition-colors">
                <X size={22} />
              </button>
            </div>
            
            <div className="space-y-4 text-sm text-gray-700">
              {/* Jam Operasional */}
              <div className="bg-blue-50/50 rounded-2xl p-4 border border-blue-100">
                <h3 className="font-bold text-gray-900 mb-2 flex items-center gap-2">🕒 Jam Operasional</h3>
                <div className="text-gray-700 whitespace-pre-wrap text-sm">
                  {infoData?.jamOperasional || "Selasa - Minggu: 07.00 - 16.00 WIB\n❌ Senin: TUTUP (Libur Satwa)"}
                </div>
              </div>

              {/* Harga Tiket */}
              <div className="bg-green-50/50 rounded-2xl p-4 border border-green-100">
                <h3 className="font-bold text-gray-900 mb-2 flex items-center gap-2">🎫 Harga Tiket Masuk</h3>
                <div className="text-gray-700 whitespace-pre-wrap text-sm">
                  {infoData?.hargaTiket || "Dewasa: Rp 4.000 / orang\nAnak-anak: Rp 3.000 / orang"}
                </div>
                <p className="text-xs text-gray-500 mt-2 italic">*Pembayaran menggunakan JakCard Bank DKI</p>
              </div>

              {/* Aturan & Larangan */}
              <div className="bg-red-50/50 rounded-2xl p-4 border border-red-100">
                <h3 className="font-bold text-gray-900 mb-2 flex items-center gap-2">⚠️ Aturan & Larangan</h3>
                <div className="text-gray-700 whitespace-pre-wrap text-sm">
                  {infoData?.aturan || "- Dilarang memberi makan satwa apa pun alasannya.\n- Buanglah sampah pada tempatnya.\n- Dilarang membawa hewan peliharaan dari luar."}
                </div>
              </div>
            </div>
            
            <button onClick={() => setShowInfoModal(false)} className="w-full mt-5 bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-colors text-sm">
              Tutup
            </button>
          </div>
        </div>
      )}



      <MapContainer 
        center={[-6.3115, 106.8202]} // Ragunan default center
        zoom={16} 
        minZoom={15}
        maxZoom={19}
        maxBounds={[[-6.320, 106.810], [-6.300, 106.830]]}
        maxBoundsViscosity={1.0}
        className="w-full h-full z-0"
        zoomControl={false}
        attributionControl={false}
        ref={setMap}
      >
        <TileLayer
          attribution='&copy; Ragunan Zoo & Esri'
          url="/tiles/{z}/{x}/{y}.jpg"
          minZoom={15}
          maxZoom={19}
        />
        
        {/* User Location Marker & Accuracy */}
        {userPos && (
          <>
            {userAccuracy && userAccuracy > 15 && (
              <Circle center={userPos} radius={userAccuracy} pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.15, weight: 1, dashArray: '5, 5' }} />
            )}
            <Marker position={userPos} icon={getUserIcon(userHeading)}>
              <Popup>Posisi Anda Saat Ini (Akurasi: {Math.round(userAccuracy || 0)}m)</Popup>
            </Marker>
          </>
        )}

        {/* Family Member Markers */}
        {groupMembers.map(member => (
          <Marker 
            key={member.id} 
            position={[member.latitude, member.longitude]} 
            icon={new L.DivIcon({
              html: `<div style="background: #4f46e5; color: white; width: auto; min-width: 40px; padding: 4px 8px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; box-shadow: 0 4px 6px rgba(0,0,0,0.2); border: 2px solid white; white-space: nowrap;">👦 ${member.name}</div>`,
              className: 'bg-transparent',
              iconAnchor: [20, 12],
            })}
          >
            <Popup>
              <div className="font-bold text-center">👦 {member.name}</div>
            </Popup>
          </Marker>
        ))}

        {/* Database Locations */}
        {mapLocations.map(loc => (
          <Marker 
            key={loc.id} 
            position={[loc.latitude, loc.longitude]} 
            icon={targetPos?.lat === loc.latitude ? destIcon : getEmojiIcon(loc.iconUrl, loc.feedingTime, loc.type)}
          >
            <Popup>
              <div className="text-center p-1 w-44">
                {loc.imageUrl && (
                  <img src={loc.imageUrl} alt={loc.name} className="w-full h-28 object-cover rounded-lg mb-2 shadow-sm" />
                )}
                <h3 className="font-bold text-gray-900 mb-1 text-sm">{loc.name}</h3>
                
                {loc.type === 'KANDANG' && loc.feedingTime && (
                  <div className={`mt-2 text-xs font-semibold px-2 py-1 rounded-md mb-2 ${isFeedingTimeApproaching(loc.feedingTime) ? 'bg-red-100 text-red-700 animate-pulse' : 'bg-blue-50 text-blue-700'}`}>
                    Waktu Makan: {getFeedingMessage(loc.feedingTime)}
                  </div>
                )}
                
                {loc.description && <p className="text-xs text-gray-600 mb-2 leading-relaxed">{loc.description}</p>}
                
                <button 
                  onClick={(e) => { e.stopPropagation(); routeTo(loc) }}
                  className="w-full bg-blue-600 text-white font-bold py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-md active:scale-95 text-xs"
                >
                  Rute ke sini
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Selected Destination Pin Overlay */}
        {targetPos && (
          <Marker position={targetPos} icon={destIcon} zIndexOffset={1000} />
        )}

        {/* Routing Machine */}
        {userPos && targetPos && (
          <RoutingMachine source={userPos} destination={targetPos} map={map} setRouteInfo={setRouteInfo} routingMode="path" />
        )}
      </MapContainer>
    </div>
  )
}
