'use client'

import dynamic from 'next/dynamic'

// Leaflet relies on window, so we must disable SSR
const MapComponent = dynamic(() => import('@/components/MapComponent'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen flex items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-500 font-medium">Memuat Peta Ragunan...</p>
      </div>
    </div>
  )
})

export default function Home() {
  return (
    <main className="w-full h-screen overflow-hidden bg-gray-50">
      <MapComponent />
    </main>
  )
}
