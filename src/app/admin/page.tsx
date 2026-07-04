'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, MapPin, ChevronLeft, ChevronRight, CheckSquare, Square, LogOut, Settings, Map as MapIcon, Save } from 'lucide-react'
import Link from 'next/link'
import { signOut } from 'next-auth/react'
import dynamic from 'next/dynamic'

// Dynamically import Map component to avoid SSR issues
const AdminMap = dynamic(() => import('@/components/AdminMap'), {
  ssr: false,
  loading: () => <div className="h-[600px] bg-slate-100 animate-pulse rounded-xl flex items-center justify-center">Memuat Peta...</div>
})

function PathsAdminTab() {
  const [paths, setPaths] = useState<any[]>([])
  
  useEffect(() => {
    fetch('/api/paths').then(res => res.json()).then(setPaths)
  }, [])

  const deletePath = async (id: string) => {
    if (!confirm('Hapus jalur ini?')) return
    await fetch(`/api/paths/${id}`, { method: 'DELETE' })
    setPaths(paths.filter(p => p.id !== id))
  }

  return (
    <div className="space-y-8">
      {/* Header Premium */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-6 sm:p-8 text-white shadow-lg shadow-blue-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold mb-2 flex items-center gap-3">
            <MapIcon className="w-8 h-8 opacity-90" />
            Editor Jalur Internal
          </h1>
          <p className="text-blue-100 font-medium max-w-2xl">
            Gambarkan rute jalan setapak di dalam kebun binatang. Garis biru ini akan menjadi acuan saat fitur navigasi jalan kaki (Mode Offline) digunakan oleh pengunjung.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Kolom Kiri: Peta Interaktif */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-4 relative overflow-hidden group">
            {/* Tooltip Mengambang */}
            <div className="absolute top-8 left-1/2 -translate-x-1/2 z-[1000] bg-white/90 backdrop-blur-md px-4 py-2 rounded-full shadow-lg border border-gray-100 pointer-events-none text-sm font-medium text-blue-700 flex items-center gap-2 transition-opacity duration-300">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
              </span>
              Klik pada peta berurutan untuk menggambar garis
            </div>
            
            <div className="h-[600px] rounded-2xl overflow-hidden border border-gray-100 bg-gray-50">
              <AdminMap onSave={(newPath: any) => setPaths([newPath, ...paths])} existingPaths={paths} />
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Daftar Jalur Tersimpan */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-emerald-500" />
            Jalur Tersimpan ({paths.length})
          </h2>
          
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-2 overflow-y-auto max-h-[600px]">
            {paths.length === 0 ? (
              <div className="p-10 text-center text-gray-400">
                <MapIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="font-medium text-gray-500">Belum ada jalur</p>
                <p className="text-sm mt-1">Mulai gambar rute di peta.</p>
              </div>
            ) : (
              <div className="space-y-2 p-2">
                {paths.map(p => (
                  <div key={p.id} className="group bg-slate-50 border border-slate-100 rounded-2xl p-4 hover:bg-blue-50 hover:border-blue-200 transition-all duration-200 flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-gray-900 group-hover:text-blue-700 transition-colors">{p.name}</h3>
                      <p className="text-xs text-gray-500 font-medium mt-1">{p.coordinates?.length || 0} Titik Koordinat</p>
                    </div>
                    <button 
                      onClick={() => deletePath(p.id)} 
                      className="w-10 h-10 rounded-xl bg-white border border-gray-200 text-gray-400 flex items-center justify-center hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all shadow-sm"
                      title="Hapus Jalur"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

type Location = {
  id: string
  name: string
  description: string
  type: string
  latitude: number
  longitude: number
  iconUrl?: string
  imageUrl?: string
  audioUrl?: string
  feedingTime?: string
}

const PREDEFINED_ICONS = [
  // Hewan
  '🐘', '🐅', '🐒', '🦒', '🦓', '🐊', '🦜', '🐍', '🐢', '🐻', '🦏', '🦛',
  '🦁', '🐆', '🐫', '🦘', '🦩', '🦚', '🦅', '🦆', '🦉', '🦍', '🦧', '🦌',
  // Fasilitas
  '🚽', '🚻', '🕌', '🍔', '☕', '🍦', '🍜', 'ℹ️', '🅿️', '🎟️', '🏥', '🚑',
  '🪑', '🚸', '🛒', '📸', '🚲', '🚮', '🚰'
]

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'PETA' | 'JALUR' | 'PENGATURAN'>('PETA')

  const [locations, setLocations] = useState<Location[]>([])
  
  // Settings State
  const [settings, setSettings] = useState({
    jamOperasional: "Selasa - Minggu: 07.00 - 16.00 WIB\n❌ Senin: TUTUP (Libur Satwa)",
    hargaTiket: "Dewasa: Rp 4.000 / orang\nAnak-anak: Rp 3.000 / orang",
    aturan: "- Dilarang memberi makan satwa apa pun alasannya.\n- Buanglah sampah pada tempatnya.\n- Dilarang membawa hewan peliharaan dari luar.",
    logoUrl: "/icon-192.png",
    faviconUrl: "/favicon.ico"
  })

  // Pagination & Selection State
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  
  // Form State
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formData, setFormData] = useState<Partial<Location>>({
    type: 'KANDANG'
  })

  useEffect(() => {
    fetchLocations()
    fetchSettings()
  }, [])

  const fetchLocations = async () => {
    const res = await fetch('/api/locations')
    const data = await res.json()
    setLocations(data)
  }

  const fetchSettings = async () => {
    const res = await fetch('/api/settings?key=INFO_TIKET')
    const data = await res.json()
    if (data?.value) {
      try {
        const parsed = JSON.parse(data.value)
        setSettings(prev => ({ ...prev, ...parsed }))
      } catch (e) {
        console.error("Failed to parse settings")
      }
    }
  }

  const handleLogout = async () => {
    await signOut({ callbackUrl: '/login' })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const url = formData.id ? `/api/locations/${formData.id}` : '/api/locations'
    const method = formData.id ? 'PUT' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    })

    if (res.ok) {
      setIsFormOpen(false)
      setFormData({ type: 'KANDANG' })
      fetchLocations()
    } else {
      alert('Gagal menyimpan data')
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'INFO_TIKET', value: JSON.stringify(settings) })
    })

    if (res.ok) {
      alert('Pengaturan berhasil disimpan!')
    } else {
      alert('Gagal menyimpan pengaturan')
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('Yakin ingin menghapus lokasi ini?')) {
      const res = await fetch(`/api/locations/${id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchLocations()
        setSelectedIds(prev => prev.filter(selId => selId !== id))
      }
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    if (confirm(`Yakin ingin menghapus ${selectedIds.length} lokasi terpilih?`)) {
      for (const id of selectedIds) {
        await fetch(`/api/locations/${id}`, { method: 'DELETE' })
      }
      setSelectedIds([])
      fetchLocations()
    }
  }

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(paginatedLocations.map(loc => loc.id))
    } else {
      setSelectedIds([])
    }
  }

  const handleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  // Pagination Logic
  const totalPages = Math.ceil(locations.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedLocations = locations.slice(startIndex, startIndex + itemsPerPage)



  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar (Desktop Fixed, Mobile Top Header + Horizontal Scroll) */}
      <aside className="w-full md:w-64 md:fixed md:h-screen bg-white border-b md:border-b-0 md:border-r border-gray-200 flex flex-col z-20 shadow-sm md:shadow-none">
        <div className="p-4 md:p-6 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <MapIcon className="text-blue-600" /> Ragunan
            </h2>
            <p className="text-xs text-gray-500 mt-1 hidden md:block">Admin Dashboard</p>
          </div>
          <button onClick={handleLogout} className="md:hidden text-red-600 p-2 bg-red-50 rounded-xl" title="Keluar">
            <LogOut size={20} />
          </button>
        </div>
        <nav className="flex flex-row md:flex-col overflow-x-auto md:overflow-visible p-3 md:p-4 gap-2 md:space-y-2 flex-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <button
            onClick={() => setActiveTab('PETA')}
            className={`flex-none w-auto md:w-full flex items-center gap-2 md:gap-3 px-4 py-2.5 md:py-3 rounded-xl transition-colors whitespace-nowrap text-sm md:text-base ${
              activeTab === 'PETA' ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <MapPin size={18} className="md:w-5 md:h-5" /> Kelola Titik
          </button>
          <button
            onClick={() => setActiveTab('JALUR')}
            className={`flex-none w-auto md:w-full flex items-center gap-2 md:gap-3 px-4 py-2.5 md:py-3 rounded-xl transition-colors whitespace-nowrap text-sm md:text-base ${
              activeTab === 'JALUR' ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <MapIcon size={18} className="md:w-5 md:h-5" /> Editor Jalur
          </button>
          <button
            onClick={() => setActiveTab('PENGATURAN')}
            className={`flex-none w-auto md:w-full flex items-center gap-2 md:gap-3 px-4 py-2.5 md:py-3 rounded-xl transition-colors whitespace-nowrap text-sm md:text-base ${
              activeTab === 'PENGATURAN' ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Settings size={18} className="md:w-5 md:h-5" /> Info & Pengaturan
          </button>
        </nav>
        <div className="hidden md:block p-4 border-t border-gray-100 mt-auto">
          <Link href="/" className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-50 text-gray-700 rounded-xl hover:bg-gray-100 font-medium transition-colors mb-2 text-sm">
            Lihat Peta Publik
          </Link>
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 font-medium transition-colors text-sm">
            <LogOut size={18} /> Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 sm:p-6 md:p-8 overflow-y-auto">
        {activeTab === 'PETA' && (
          <div className="max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Kelola Lokasi</h1>
                <p className="text-gray-500 text-sm">Atur titik kandang dan fasilitas umum</p>
              </div>
              <div className="flex gap-3 w-full sm:w-auto">
                {selectedIds.length > 0 && (
                  <button onClick={handleBulkDelete} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium shadow-lg shadow-red-200 transition-all text-sm sm:text-base">
                    <Trash2 size={18} /> <span>Hapus ({selectedIds.length})</span>
                  </button>
                )}
                <button onClick={() => { setFormData({ type: 'KANDANG' }); setIsFormOpen(true); }} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium shadow-lg shadow-blue-200 transition-all text-sm sm:text-base">
                  <Plus size={18} /> <span>Tambah Titik</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-100">
                      <th className="px-6 py-4 w-12 text-center">
                        <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-blue-600 cursor-pointer"
                          checked={paginatedLocations.length > 0 && paginatedLocations.every(loc => selectedIds.includes(loc.id))}
                          onChange={handleSelectAll} />
                      </th>
                      <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Detail Lokasi</th>
                      <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Kategori</th>
                      <th className="px-6 py-4 font-semibold text-gray-600 text-sm text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLocations.map(loc => (
                      <tr key={loc.id} className={`border-b border-gray-50 hover:bg-gray-50/50 transition-colors ${selectedIds.includes(loc.id) ? 'bg-blue-50/30' : ''}`}>
                        <td className="px-6 py-4 text-center">
                          <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-blue-600 cursor-pointer"
                            checked={selectedIds.includes(loc.id)} onChange={() => handleSelect(loc.id)} />
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-gray-900 flex items-center gap-3">
                            <span className="text-2xl bg-gray-100 w-11 h-11 rounded-xl flex items-center justify-center shadow-inner">{loc.iconUrl || '📍'}</span>
                            <div>
                              <div className="text-base flex items-center gap-2 flex-wrap">
                                {loc.name}
                                {loc.imageUrl && <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded flex items-center gap-1" title="Memiliki Foto"><span className="text-[10px]">📸</span> Foto</span>}
                                {loc.audioUrl && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded flex items-center gap-1" title="Memiliki Audio Edukasi"><span className="text-[10px]">🎵</span> Audio</span>}
                                {loc.feedingTime && <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded flex items-center gap-1" title="Jadwal Makan Aktif"><span className="text-[10px]">⏰</span> {loc.feedingTime}</span>}
                              </div>
                              <div className="text-sm text-gray-500 font-normal line-clamp-1 mt-0.5">{loc.description || 'Tidak ada deskripsi'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                            loc.type === 'KANDANG' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'
                          }`}>{loc.type}</span>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <button onClick={() => { setFormData(loc); setIsFormOpen(true); }} className="p-2 text-blue-600 hover:bg-blue-100 rounded-xl transition-colors mr-2">
                            <Edit2 size={18} />
                          </button>
                          <button onClick={() => handleDelete(loc.id)} className="p-2 text-red-600 hover:bg-red-100 rounded-xl transition-colors">
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {paginatedLocations.length === 0 && (
                      <tr><td colSpan={4} className="px-6 py-12 text-center text-gray-400">Belum ada data titik lokasi</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="bg-gray-50/50 border-t border-gray-100 px-6 py-4 flex items-center justify-between">
                  <div className="text-sm text-gray-500">
                    Hal <span className="font-bold text-gray-900">{currentPage}</span> dari <span className="font-bold text-gray-900">{totalPages}</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors">
                      <ChevronLeft size={20} />
                    </button>
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors">
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'JALUR' && (
          <div className="max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <PathsAdminTab />
          </div>
        )}

        {activeTab === 'PENGATURAN' && (
          <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Pengaturan Umum</h1>
              <p className="text-gray-500 text-sm">Sesuaikan teks informasi dan logo aplikasi</p>
            </div>
            
            <form onSubmit={handleSaveSettings} className="space-y-6 pb-20">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">Informasi & Tiket</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Jam Operasional</label>
                      <textarea rows={3} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 focus:bg-white transition-colors"
                        value={settings.jamOperasional} onChange={e => setSettings({...settings, jamOperasional: e.target.value})} placeholder="Contoh: Selasa - Minggu: 07.00 - 16.00 WIB..." />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Harga Tiket</label>
                      <textarea rows={3} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 focus:bg-white transition-colors"
                        value={settings.hargaTiket} onChange={e => setSettings({...settings, hargaTiket: e.target.value})} placeholder="Dewasa: Rp 4.000..." />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Aturan & Larangan</label>
                      <textarea rows={4} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 focus:bg-white transition-colors"
                        value={settings.aturan} onChange={e => setSettings({...settings, aturan: e.target.value})} placeholder="- Dilarang membuang sampah..." />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">Branding (Logo)</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">URL Logo Aplikasi (192px/512px)</label>
                      <input type="url" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 focus:bg-white transition-colors"
                        value={settings.logoUrl} onChange={e => setSettings({...settings, logoUrl: e.target.value})} placeholder="https://contoh.com/logo.png (Opsional)" />
                      <p className="text-xs text-gray-500 mt-1">Gunakan URL gambar absolut untuk mengganti logo PWA (contoh dari imgur.com). Kosongkan jika ingin memakai logo bawaan.</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">URL Favicon</label>
                      <input type="url" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 focus:bg-white transition-colors"
                        value={settings.faviconUrl} onChange={e => setSettings({...settings, faviconUrl: e.target.value})} placeholder="https://contoh.com/favicon.ico (Opsional)" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button type="submit" className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all">
                  <Save size={20} /> Simpan Pengaturan
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Form Modal Add/Edit Location */}
      {isFormOpen && (
        <div className="fixed inset-0 z-[100] flex md:items-center justify-center bg-gray-900/40 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
          <div className="bg-white md:rounded-3xl shadow-2xl max-w-lg w-full p-5 sm:p-8 overflow-y-auto h-full md:h-auto md:max-h-[90vh] animate-in slide-in-from-bottom-8 md:zoom-in-95 duration-300 flex flex-col">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">{formData.id ? 'Edit Titik Lokasi' : 'Tambah Titik Baru'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Nama Lokasi</label>
                <input required type="text" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500" 
                  value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Deskripsi Singkat</label>
                <textarea className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500" 
                  value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Kategori</label>
                <select className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                  value={formData.type || 'KANDANG'} onChange={e => setFormData({...formData, type: e.target.value})}>
                  <option value="KANDANG">Kandang Satwa</option>
                  <option value="FASILITAS">Fasilitas Umum</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Pilih Ikon</label>
                <div className="flex flex-wrap gap-2">
                  {PREDEFINED_ICONS.map(icon => (
                    <button key={icon} type="button" onClick={() => setFormData({...formData, iconUrl: icon === formData.iconUrl ? '' : icon})}
                      className={`w-12 h-12 text-2xl flex items-center justify-center rounded-2xl transition-all ${
                        formData.iconUrl === icon ? 'bg-blue-100 border-2 border-blue-500 shadow-md transform scale-110' : 'bg-gray-50 border border-gray-200 hover:bg-gray-100 hover:scale-105'
                      }`}>{icon}</button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Latitude</label>
                  <input required type="number" step="any" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500" 
                    value={formData.latitude || ''} onChange={e => setFormData({...formData, latitude: parseFloat(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Longitude</label>
                  <input required type="number" step="any" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500" 
                    value={formData.longitude || ''} onChange={e => setFormData({...formData, longitude: parseFloat(e.target.value)})} />
                </div>
              </div>

              <button type="button" onClick={() => {
                  navigator.geolocation?.getCurrentPosition(
                    (pos) => setFormData(prev => ({...prev, latitude: pos.coords.latitude, longitude: pos.coords.longitude})),
                    () => alert('Gagal mengambil lokasi.'),
                    { enableHighAccuracy: true }
                  )
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-50 text-blue-700 rounded-xl hover:bg-blue-100 font-semibold border border-blue-200 transition-colors">
                <MapPin size={18} /> Deteksi Koordinat Saya Saat Ini
              </button>

              {formData.type === 'KANDANG' && (
                <div className="space-y-4 pt-4 mt-2 border-t border-gray-100">
                  <h3 className="text-sm font-bold text-gray-900 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 inline-block">Data Multimedia (Opsional)</h3>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">URL Foto Satwa (imageUrl)</label>
                    <input type="url" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500" 
                      placeholder="https://imgur.com/contoh-foto.jpg"
                      value={formData.imageUrl || ''} onChange={e => setFormData({...formData, imageUrl: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">URL Audio Edukasi (audioUrl)</label>
                    <input type="url" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500" 
                      placeholder="https://contoh.com/suara-gajah.mp3"
                      value={formData.audioUrl || ''} onChange={e => setFormData({...formData, audioUrl: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Jadwal Makan (feedingTime)</label>
                    <input type="time" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500" 
                      value={formData.feedingTime || ''} onChange={e => setFormData({...formData, feedingTime: e.target.value})} />
                    <p className="text-xs text-gray-500 mt-1">Sistem akan menampilkan alarm merah berkedip saat waktu makan tiba.</p>
                  </div>
                </div>
              )}
              
              <div className="pt-4 flex gap-3 mt-auto md:mt-0">
                <button type="button" onClick={() => setIsFormOpen(false)} className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-bold transition-colors">
                  Batal
                </button>
                <button type="submit" className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-bold shadow-lg shadow-blue-200 transition-colors">
                  Simpan Titik
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
