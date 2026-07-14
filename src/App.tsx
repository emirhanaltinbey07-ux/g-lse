/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  Search, 
  Instagram, 
  FileSpreadsheet, 
  Upload, 
  Download, 
  RotateCcw, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  HelpCircle, 
  Plus, 
  Edit, 
  Trash, 
  X, 
  ExternalLink, 
  Copy, 
  Check, 
  Filter, 
  ArrowUpDown,
  BookOpen,
  Phone,
  Mail,
  FileText,
  BarChart2,
  ListFilter,
  CheckSquare,
  Square,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { initialUniversities, UniversityRecord } from "./data/universities";

// Status definitions and metadata
const STATUS_META = {
  ARANMADI: { label: "Aranmadı", bg: "bg-gray-100 text-gray-700 border-gray-200", dot: "bg-gray-400" },
  ARANDI_ULASILDI: { label: "Arandı & Ulaşıldı", bg: "bg-green-100 text-green-800 border-green-200", dot: "bg-green-500" },
  ARANDI_CEVAP_BEKLIYOR: { label: "Cevap Bekliyor", bg: "bg-amber-100 text-amber-800 border-amber-200", dot: "bg-amber-500" },
  ULA_SILAMADI: { label: "Ulaşılamadı", bg: "bg-rose-100 text-rose-800 border-rose-200", dot: "bg-rose-500" },
  GORUSULDU_OLUMLU: { label: "Görüşüldü (Olumlu)", bg: "bg-teal-100 text-teal-800 border-teal-200", dot: "bg-teal-500" },
  GORUSULDU_OLUMSU: { label: "Görüşüldü (Olumsuz)", bg: "bg-slate-100 text-slate-700 border-slate-200", dot: "bg-slate-500" },
};

type StatusType = keyof typeof STATUS_META;

interface Toast {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

export default function App() {
  // Main state - preloaded from localStorage if exists, else defaults to initial 175 universities
  const [universities, setUniversities] = useState<UniversityRecord[]>(() => {
    try {
      const saved = localStorage.getItem("uni_quality_records");
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Local storage parse error: ", e);
    }
    return initialUniversities;
  });

  // Persist to localStorage on state change
  useEffect(() => {
    localStorage.setItem("uni_quality_records", JSON.stringify(universities));
  }, [universities]);

  // UI state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [igFilter, setIgFilter] = useState<string>("ALL"); // ALL, HAS_IG, NO_IG
  const [sortField, setSortField] = useState<keyof UniversityRecord>("id");
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number | "HEPSI">(50);

  // Modal / Editing states
  const [editingRecord, setEditingRecord] = useState<UniversityRecord | null>(null);
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<UniversityRecord | null>(null);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [isImportDragging, setIsImportDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New Record state
  const [showAddNewModal, setShowAddNewModal] = useState(false);
  const [newUniName, setNewUniName] = useState("");
  const [newClubName, setNewClubName] = useState("");
  const [newInstagram, setNewInstagram] = useState("");

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Copy helper
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const handleCopyText = (text: string, id: number) => {
    if (text === "-") return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast(`"${text}" kopyalandı!`, "success");
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Stats calculation
  const stats = useMemo(() => {
    const total = universities.length;
    const calledCount = universities.filter(u => u.called).length;
    const notCalledCount = total - calledCount;
    const percentCalled = total > 0 ? Math.round((calledCount / total) * 100) : 0;
    
    const hasIG = universities.filter(u => u.instagram !== "-").length;
    const noIG = total - hasIG;

    const breakdown = {
      ARANMADI: universities.filter(u => u.status === "ARANMADI").length,
      ARANDI_ULASILDI: universities.filter(u => u.status === "ARANDI_ULASILDI").length,
      ARANDI_CEVAP_BEKLIYOR: universities.filter(u => u.status === "ARANDI_CEVAP_BEKLIYOR").length,
      ULA_SILAMADI: universities.filter(u => u.status === "ULA_SILAMADI").length,
      GORUSULDU_OLUMLU: universities.filter(u => u.status === "GORUSULDU_OLUMLU").length,
      GORUSULDU_OLUMSU: universities.filter(u => u.status === "GORUSULDU_OLUMSU").length,
    };

    return { total, calledCount, notCalledCount, percentCalled, hasIG, noIG, breakdown };
  }, [universities]);

  // Handle simple checkbox quick toggle
  const handleToggleCalled = (id: number) => {
    setUniversities(prev => prev.map(u => {
      if (u.id === id) {
        const nextCalled = !u.called;
        // Automatically sync detailed status
        let nextStatus: StatusType = nextCalled ? "ARANDI_ULASILDI" : "ARANMADI";
        const nowStr = new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
        
        showToast(
          nextCalled 
            ? `"${u.university}" arandı olarak işaretlendi.` 
            : `"${u.university}" aranmadı olarak işaretlendi.`, 
          "info"
        );

        return {
          ...u,
          called: nextCalled,
          status: nextStatus,
          lastCalledAt: nextCalled ? nowStr : undefined
        };
      }
      return u;
    }));
  };

  // Handle direct status change from table dropdown
  const handleStatusChange = (id: number, nextStatus: StatusType) => {
    setUniversities(prev => prev.map(u => {
      if (u.id === id) {
        const isCalled = nextStatus !== "ARANMADI";
        const nowStr = new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
        return {
          ...u,
          status: nextStatus,
          called: isCalled,
          lastCalledAt: isCalled ? (u.lastCalledAt || nowStr) : undefined
        };
      }
      return u;
    }));
    showToast("Arama durumu güncellendi.", "success");
  };

  // Save edits of detailed drawer
  const handleSaveEdit = (record: UniversityRecord) => {
    setUniversities(prev => prev.map(u => u.id === record.id ? record : u));
    setEditingRecord(null);
    if (selectedRecordForDetail?.id === record.id) {
      setSelectedRecordForDetail(record);
    }
    showToast(`"${record.university}" başarıyla güncellendi.`, "success");
  };

  // Delete custom record
  const handleDeleteRecord = (id: number) => {
    if (confirm("Bu üniversite kaydını listeden silmek istediğinize emin misiniz?")) {
      setUniversities(prev => prev.filter(u => u.id !== id));
      setSelectedRecordForDetail(null);
      showToast("Kayıt listeden silindi.", "error");
    }
  };

  // Add new university record
  const handleAddNewRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUniName.trim()) {
      showToast("Lütfen üniversite adını girin.", "error");
      return;
    }

    const nextId = universities.length > 0 ? Math.max(...universities.map(u => u.id)) + 1 : 1;
    const newRec: UniversityRecord = {
      id: nextId,
      university: newUniName.trim(),
      club: newClubName.trim() || "Kalite Topluluğu",
      instagram: newInstagram.trim() ? (newInstagram.trim().startsWith("@") ? newInstagram.trim() : "@" + newInstagram.trim()) : "-",
      called: false,
      status: "ARANMADI",
      notes: ""
    };

    setUniversities(prev => [newRec, ...prev]);
    setNewUniName("");
    setNewClubName("");
    setNewInstagram("");
    setShowAddNewModal(false);
    showToast(`"${newRec.university}" listeye başarıyla eklendi!`, "success");
  };

  // Reset database to initial values
  const handleResetData = () => {
    if (confirm("Tüm değişiklikleri sıfırlayıp orijinal 175 üniversite listesine geri dönmek istiyor musunuz? Girdiğiniz tüm arama durumları ve notlar silinecektir!")) {
      setUniversities(initialUniversities);
      localStorage.removeItem("uni_quality_records");
      setCurrentPage(1);
      showToast("Veritabanı başarıyla orijinal haline sıfırlandı.", "info");
    }
  };

  // Excel (CSV) Export
  const handleExportCSV = () => {
    // Columns to export
    const headers = ["Sira No", "Yuksekogretim Kurumu", "Resmi Topluluk/Kulup", "Instagram Adresi", "Arama Durumu", "Tikli (Arandi mi?)", "Son Arama Tarihi", "Notlar", "Ek Telefon", "Ek E-posta"];
    
    const rows = universities.map(u => [
      u.id,
      u.university,
      u.club,
      u.instagram,
      STATUS_META[u.status]?.label || u.status,
      u.called ? "Arandi" : "Aranmadi",
      u.lastCalledAt || "-",
      u.notes ? u.notes.replace(/\r?\n/g, " | ") : "",
      u.extraPhone || "",
      u.extraEmail || ""
    ]);

    // Build CSV content with semicolon delimiter for perfect Excel alignment
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
      .join("\n");

    // Prepend UTF-8 BOM so Excel opens Turkish characters correctly without scrambling
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `universiteler_kalite_kulup_takip_listesi_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Excel uyumlu takip listesi (CSV) başarıyla indirildi!", "success");
  };

  // CSV Import handling
  const handleCSVImportText = (text: string) => {
    const lines = text.split(/\r?\n/);
    if (lines.length < 2) {
      showToast("Seçilen dosya boş veya geçersiz.", "error");
      return;
    }

    // Detect separator (semicolon or comma)
    const firstLine = lines[0];
    const separator = firstLine.includes(";") ? ";" : ",";

    const updatedList = [...universities];
    let updateCount = 0;
    let createCount = 0;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Quote-aware splitting
      const tokens: string[] = [];
      let current = "";
      let inQuotes = false;
      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === separator && !inQuotes) {
          tokens.push(current.trim());
          current = "";
        } else {
          current += char;
        }
      }
      tokens.push(current.trim());

      const cleanTokens = tokens.map(t => {
        let val = t;
        if (val.startsWith('"') && val.endsWith('"')) {
          val = val.substring(1, val.length - 1);
        }
        return val.replace(/""/g, '"');
      });

      if (cleanTokens.length >= 4) {
        const parsedId = parseInt(cleanTokens[0]);
        const uniName = cleanTokens[1];
        const clubName = cleanTokens[2];
        const igHandle = cleanTokens[3];
        const statusText = cleanTokens[4];
        const calledText = cleanTokens[5];
        const dateText = cleanTokens[6];
        const notesText = cleanTokens[7];
        const phoneText = cleanTokens[8];
        const emailText = cleanTokens[9];

        if (!uniName) continue;

        // Try to match standard statuses from Excel text label
        let matchedStatus: StatusType = "ARANMADI";
        if (statusText) {
          const matched = Object.entries(STATUS_META).find(([_, value]) => value.label.toLowerCase() === statusText.toLowerCase());
          if (matched) {
            matchedStatus = matched[0] as StatusType;
          } else if (statusText.toUpperCase() in STATUS_META) {
            matchedStatus = statusText.toUpperCase() as StatusType;
          }
        }

        const isCalled = calledText === "Arandi" || calledText === "Evet" || calledText === "true" || matchedStatus !== "ARANMADI";

        const recordIndex = isNaN(parsedId) ? -1 : updatedList.findIndex(u => u.id === parsedId);

        if (recordIndex !== -1) {
          // Update existing
          updatedList[recordIndex] = {
            ...updatedList[recordIndex],
            university: uniName,
            club: clubName || updatedList[recordIndex].club,
            instagram: igHandle || updatedList[recordIndex].instagram,
            status: matchedStatus,
            called: isCalled,
            lastCalledAt: dateText && dateText !== "-" ? dateText : updatedList[recordIndex].lastCalledAt,
            notes: notesText ? notesText.replace(/ \| /g, "\n") : updatedList[recordIndex].notes,
            extraPhone: phoneText || updatedList[recordIndex].extraPhone,
            extraEmail: emailText || updatedList[recordIndex].extraEmail,
          };
          updateCount++;
        } else {
          // Create new record
          const newId = updatedList.length > 0 ? Math.max(...updatedList.map(u => u.id)) + 1 : 1;
          updatedList.push({
            id: newId,
            university: uniName,
            club: clubName || "Kalite Topluluğu",
            instagram: igHandle || "-",
            status: matchedStatus,
            called: isCalled,
            lastCalledAt: dateText && dateText !== "-" ? dateText : undefined,
            notes: notesText ? notesText.replace(/ \| /g, "\n") : "",
            extraPhone: phoneText || undefined,
            extraEmail: emailText || undefined,
          });
          createCount++;
        }
      }
    }

    if (updateCount > 0 || createCount > 0) {
      setUniversities(updatedList);
      showToast(`${updateCount} kayıt güncellendi, ${createCount} yeni kayıt eklendi!`, "success");
    } else {
      showToast("Dosya yapısı çözümlenemedi. Lütfen geçerli bir CSV yükleyin.", "error");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      handleCSVImportText(text);
    };
    reader.readAsText(file, "UTF-8");
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsImportDragging(true);
  };

  const handleDragLeave = () => {
    setIsImportDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsImportDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      handleCSVImportText(text);
    };
    reader.readAsText(file, "UTF-8");
  };

  // Sorting Handler
  const handleSort = (field: keyof UniversityRecord) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Filtering + Searching logic
  const filteredUniversities = useMemo(() => {
    return universities
      .filter(u => {
        // Search query
        const query = searchQuery.toLowerCase().trim();
        if (query) {
          const matchId = u.id.toString() === query;
          const matchUni = u.university.toLowerCase().includes(query);
          const matchClub = u.club.toLowerCase().includes(query);
          const matchIg = u.instagram.toLowerCase().includes(query);
          const matchNote = u.notes?.toLowerCase().includes(query);
          if (!matchId && !matchUni && !matchClub && !matchIg && !matchNote) {
            return false;
          }
        }

        // Status Filter
        if (statusFilter !== "ALL") {
          if (statusFilter === "TICKED" && !u.called) return false;
          if (statusFilter === "UNTICKED" && u.called) return false;
          if (statusFilter !== "TICKED" && statusFilter !== "UNTICKED" && u.status !== statusFilter) return false;
        }

        // Instagram Filter
        if (igFilter !== "ALL") {
          if (igFilter === "HAS_IG" && u.instagram === "-") return false;
          if (igFilter === "NO_IG" && u.instagram !== "-") return false;
        }

        return true;
      })
      .sort((a, b) => {
        let fieldA = a[sortField];
        let fieldB = b[sortField];

        if (fieldA === undefined) fieldA = "";
        if (fieldB === undefined) fieldB = "";

        if (typeof fieldA === "string" && typeof fieldB === "string") {
          return sortAsc 
            ? fieldA.localeCompare(fieldB, "tr") 
            : fieldB.localeCompare(fieldA, "tr");
        }

        if (typeof fieldA === "boolean" && typeof fieldB === "boolean") {
          return sortAsc
            ? (fieldA === fieldB ? 0 : fieldA ? -1 : 1)
            : (fieldA === fieldB ? 0 : fieldA ? 1 : -1);
        }

        // Numbers (id)
        return sortAsc
          ? (fieldA as number) - (fieldB as number)
          : (fieldB as number) - (fieldA as number);
      });
  }, [universities, searchQuery, statusFilter, igFilter, sortField, sortAsc]);

  // Pagination logic
  const paginatedUniversities = useMemo(() => {
    if (itemsPerPage === "HEPSI") return filteredUniversities;
    const start = (currentPage - 1) * itemsPerPage;
    return filteredUniversities.slice(start, start + itemsPerPage);
  }, [filteredUniversities, currentPage, itemsPerPage]);

  const totalPages = useMemo(() => {
    if (itemsPerPage === "HEPSI") return 1;
    return Math.ceil(filteredUniversities.length / itemsPerPage) || 1;
  }, [filteredUniversities, itemsPerPage]);

  // Adjust page if it exceeds bounds
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-gray-900 font-sans flex flex-col selection:bg-blue-100 selection:text-blue-950">
      
      {/* Dynamic Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
              className={`p-4 rounded-xl shadow-lg border flex items-center gap-3 bg-white pointer-events-auto ${
                t.type === "success" ? "border-green-200 shadow-green-100/50" :
                t.type === "error" ? "border-rose-200 shadow-rose-100/50" :
                "border-blue-200 shadow-blue-100/50"
              }`}
            >
              {t.type === "success" && <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />}
              {t.type === "error" && <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />}
              {t.type === "info" && <Info className="w-5 h-5 text-blue-500 shrink-0" />}
              <span className="text-sm font-medium text-slate-700">{t.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* HEADER SECTION */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
              <FileSpreadsheet className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight text-gray-800">
                  Kalite Kulüpleri Takip Masası
                </h1>
                <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> 2026/07
                </span>
              </div>
              <p className="text-xs text-gray-500 font-medium">
                Yükseköğretim Kalite Toplulukları & Instagram Erişim ve Arama Takip Sistemi
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Quick Help Guide */}
            <button
              onClick={() => setShowHelpModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-md text-xs font-medium text-gray-700 transition cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
              <span>Nasıl Kullanılır?</span>
            </button>

            {/* Reset Database */}
            <button
              onClick={handleResetData}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 rounded-md text-xs font-medium text-rose-700 border border-rose-100 transition cursor-pointer"
              title="Değişiklikleri sıfırla"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sıfırla</span>
            </button>

            {/* Add New University */}
            <button
              onClick={() => setShowAddNewModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-md text-xs font-medium text-white shadow-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni Üniversite Ekle</span>
            </button>

            {/* Excel Export */}
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-gray-50 rounded-md text-xs font-medium text-gray-700 border border-gray-300 shadow-xs transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-gray-500" />
              <span>Excel'e Aktar (CSV)</span>
            </button>

            {/* CSV Import */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-gray-50 rounded-md text-xs font-medium text-gray-700 border border-gray-300 shadow-xs transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-gray-500" />
              <span>Excel'den Yükle</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".csv"
              className="hidden"
            />
          </div>

        </div>
      </header>

      {/* STATISTICS DASHBOARD - HIGH DENSITY BAR */}
      <section className="bg-gray-50 border-b border-gray-200 px-6 py-2.5 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-6 text-sm text-gray-700">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Toplam Kayıt</span>
            <span className="text-xl font-mono font-semibold text-gray-900">{stats.total}</span>
          </div>
          <div className="w-px h-8 bg-gray-200 hidden sm:block"></div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-green-600 tracking-wider">Arananlar</span>
            <span className="text-xl font-mono font-semibold text-green-600">
              {stats.calledCount} <span className="text-xs text-gray-400">({stats.percentCalled}%)</span>
            </span>
          </div>
          <div className="w-px h-8 bg-gray-200 hidden sm:block"></div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-rose-600 tracking-wider">Aranmayanlar</span>
            <span className="text-xl font-mono font-semibold text-rose-600">{stats.notCalledCount}</span>
          </div>
          <div className="w-px h-8 bg-gray-200 hidden md:block"></div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-blue-600 tracking-wider">Instagram Var / Eksik</span>
            <span className="text-xl font-mono font-semibold text-blue-600">
              {stats.hasIG} <span className="text-xs text-gray-400">/ {stats.noIG}</span>
            </span>
          </div>
          <div className="w-px h-8 bg-gray-200 hidden lg:block"></div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-teal-600 tracking-wider">Görüşme Olumlu</span>
            <span className="text-xl font-mono font-semibold text-teal-600">{stats.breakdown.GORUSULDU_OLUMLU}</span>
          </div>
          <div className="w-px h-8 bg-gray-200 hidden xl:block"></div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">Cevap Bekliyor</span>
            <span className="text-xl font-mono font-semibold text-amber-600">{stats.breakdown.ARANDI_CEVAP_BEKLIYOR}</span>
          </div>
          <div className="w-px h-8 bg-gray-200 hidden xl:block"></div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-gray-600 tracking-wider">Ulaşılamayan</span>
            <span className="text-xl font-mono font-semibold text-gray-700">{stats.breakdown.ULA_SILAMADI}</span>
          </div>
        </div>
      </section>

      {/* MAIN SPREADSHEET AREA */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">

        {/* CONTROLS BAR (SEARCH, FILTERING, SORTING) */}
        <section className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Üniversite, kulüp adı veya instagram arayın..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-gray-200 rounded-md text-xs bg-gray-50 focus:bg-white focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Actions */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Status Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5 text-gray-400" /> Arama:
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs font-medium border border-gray-200 rounded-md bg-gray-50 hover:bg-white px-2.5 py-1.5 focus:outline-hidden focus:border-blue-500 transition cursor-pointer"
              >
                <option value="ALL">Hepsi (Tümü)</option>
                <option value="TICKED">✓ Sadece Tikliler (Arananlar)</option>
                <option value="UNTICKED">✗ Sadece Tiksizler (Aranmayanlar)</option>
                <option value="ARANMADI">Arama Yapılmayanlar (Durum)</option>
                <option value="ARANDI_ULASILDI">Arandı & Ulaşılanlar</option>
                <option value="ARANDI_CEVAP_BEKLIYOR">Cevap Bekleyenler</option>
                <option value="ULA_SILAMADI">Ulaşılamayanlar</option>
                <option value="GORUSULDU_OLUMLU">Olumlu Görüşülenler</option>
                <option value="GORUSULDU_OLUMSU">Olumsuz Görüşülenler</option>
              </select>
            </div>

            {/* Instagram Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-gray-500">Instagram:</span>
              <select
                value={igFilter}
                onChange={(e) => setIgFilter(e.target.value)}
                className="text-xs font-medium border border-gray-200 rounded-md bg-gray-50 hover:bg-white px-2.5 py-1.5 focus:outline-hidden focus:border-blue-500 transition cursor-pointer"
              >
                <option value="ALL">Hepsi</option>
                <option value="HAS_IG">Hesabı Olanlar</option>
                <option value="NO_IG">Hesabı Olmayanlar (-)</option>
              </select>
            </div>

            {/* Items Per Page */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-gray-500">Satır:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  const val = e.target.value;
                  setItemsPerPage(val === "HEPSI" ? "HEPSI" : Number(val));
                  setCurrentPage(1);
                }}
                className="text-xs font-medium border border-gray-200 rounded-md bg-gray-50 hover:bg-white px-2 py-1.5 focus:outline-hidden focus:border-blue-500 transition cursor-pointer"
              >
                <option value={25}>25 satır</option>
                <option value={50}>50 satır</option>
                <option value={100}>100 satır</option>
                <option value="HEPSI">Tüm Liste</option>
              </select>
            </div>

            {/* Reset Filters button */}
            {(statusFilter !== "ALL" || igFilter !== "ALL" || searchQuery) && (
              <button
                onClick={() => {
                  setStatusFilter("ALL");
                  igFilter !== "ALL" && setIgFilter("ALL");
                  setSearchQuery("");
                  showToast("Filtreler temizlendi.", "info");
                }}
                className="text-xs text-blue-600 hover:text-blue-700 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Filtreleri Temizle
              </button>
            )}

          </div>

        </section>

        {/* CSV Import Drag and Drop Alert */}
        {isImportDragging && (
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="p-8 border-2 border-dashed border-emerald-500 rounded-xl bg-emerald-50 text-emerald-800 text-center flex flex-col items-center justify-center gap-2 animate-pulse"
          >
            <Upload className="w-10 h-10 text-emerald-600" />
            <span className="font-bold text-lg">Excel CSV Dosyasını Buraya Bırakın</span>
            <span className="text-sm">Bıraktığınızda veritabanı otomatik olarak güncellenecektir.</span>
          </div>
        )}

        {/* TABLE WRAPPER */}
        <section 
          className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col"
          onDragOver={handleDragOver}
        >
          
          {/* Table Container */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-auto">
              
              {/* Table Headers */}
              <thead className="bg-gray-100 border-b border-gray-300 text-[11px] text-gray-600 font-bold uppercase tracking-tight sticky top-0 backdrop-blur-xs select-none">
                <tr>
                  
                  {/* Tikleme Column */}
                  <th className="p-2 w-16 text-center border-r border-gray-200">
                    <div className="flex items-center justify-center" title="Arama Tamamlandı mı?">
                      <span className="text-gray-500 text-[10px] font-extrabold uppercase">Arandı</span>
                    </div>
                  </th>

                  {/* Sıra No */}
                  <th 
                    onClick={() => handleSort("id")}
                    className="p-2 w-20 text-center cursor-pointer hover:bg-gray-200 hover:text-gray-900 transition border-r border-gray-200"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>No</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Yükseköğretim Kurumu */}
                  <th 
                    onClick={() => handleSort("university")}
                    className="p-2 min-w-[280px] cursor-pointer hover:bg-gray-200 hover:text-gray-900 transition border-r border-gray-200"
                  >
                    <div className="flex items-center gap-1">
                      <span>Yükseköğretim Kurumu (Üniversite)</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Resmi Topluluk / Kulüp */}
                  <th 
                    onClick={() => handleSort("club")}
                    className="p-2 min-w-[220px] cursor-pointer hover:bg-gray-200 hover:text-gray-900 transition border-r border-gray-200"
                  >
                    <div className="flex items-center gap-1">
                      <span>Resmi Topluluk / Kulüp</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Instagram Adresi */}
                  <th 
                    onClick={() => handleSort("instagram")}
                    className="p-2 w-[200px] cursor-pointer hover:bg-gray-200 hover:text-gray-900 transition border-r border-gray-200"
                  >
                    <div className="flex items-center gap-1">
                      <span>Instagram Adresi</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Arama Durumu */}
                  <th 
                    onClick={() => handleSort("status")}
                    className="p-2 w-[190px] cursor-pointer hover:bg-gray-200 hover:text-gray-900 transition border-r border-gray-200"
                  >
                    <div className="flex items-center gap-1">
                      <span>Arama Durumu</span>
                      <ArrowUpDown className="w-3 h-3 text-gray-400" />
                    </div>
                  </th>

                  {/* Son Arama Tarihi */}
                  <th className="p-2 w-[160px] text-gray-500 border-r border-gray-200">
                    <span>Son Arama</span>
                  </th>

                  {/* Notlar */}
                  <th className="p-2 min-w-[150px] text-gray-500 border-r border-gray-200">
                    <span>Özel Notlar</span>
                  </th>

                  {/* Aksiyonlar */}
                  <th className="p-2 w-[110px] text-center text-gray-500">
                    <span>İşlemler</span>
                  </th>

                </tr>
              </thead>

              {/* Table Body */}
              <tbody className="divide-y divide-gray-200 text-xs">
                
                {paginatedUniversities.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-6 text-center text-gray-400 font-medium bg-gray-50/50">
                      <div className="flex flex-col items-center gap-2">
                        <AlertCircle className="w-8 h-8 text-gray-300" />
                        <span>Arama kriterlerinize uyan üniversite bulunamadı.</span>
                        <button
                          onClick={() => {
                            setSearchQuery("");
                            setStatusFilter("ALL");
                            setIgFilter("ALL");
                          }}
                          className="text-xs text-blue-600 hover:underline font-semibold mt-1 cursor-pointer"
                        >
                          Filtreleri Temizle
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedUniversities.map((uni, idx) => {
                    const meta = STATUS_META[uni.status] || STATUS_META.ARANMADI;
                    return (
                      <tr 
                        key={uni.id} 
                        className={`hover:bg-gray-100/75 transition-colors ${
                          uni.called ? "bg-green-50/60" : ""
                        }`}
                      >
                        
                        {/* Quick Checkbox Arama Tikleme */}
                        <td className="p-2 text-center align-middle border-r border-gray-200">
                          <button
                            onClick={() => handleToggleCalled(uni.id)}
                            className="inline-flex items-center justify-center p-1 rounded hover:bg-gray-200 text-gray-400 hover:text-blue-600 transition cursor-pointer"
                            title={uni.called ? "Aranmadı yap" : "Arandı yap"}
                          >
                            {uni.called ? (
                              <motion.div
                                initial={{ scale: 0.8 }}
                                animate={{ scale: 1 }}
                                className="text-blue-600"
                              >
                                <CheckSquare className="w-5 h-5" />
                              </motion.div>
                            ) : (
                              <Square className="w-5 h-5 text-gray-300 hover:text-gray-400" />
                            )}
                          </button>
                        </td>

                        {/* Sıra No */}
                        <td className="p-2 text-center font-mono text-xs font-semibold text-gray-400 align-middle border-r border-gray-200">
                          {uni.id}
                        </td>

                        {/* Üniversite Adı */}
                        <td className="p-2 font-semibold text-gray-900 max-w-[340px] truncate align-middle border-r border-gray-200">
                          <span 
                            onClick={() => setSelectedRecordForDetail(uni)}
                            className="hover:text-blue-700 hover:underline cursor-pointer"
                          >
                            {uni.university}
                          </span>
                        </td>

                        {/* Resmi Topluluk / Kulüp */}
                        <td className="p-2 text-gray-600 max-w-[280px] truncate align-middle border-r border-gray-200">
                          {uni.club}
                        </td>

                        {/* Instagram Adresi */}
                        <td className="p-2 align-middle border-r border-gray-200">
                          {uni.instagram === "-" ? (
                            <span className="text-gray-300 text-xs italic">Hesap Yok</span>
                          ) : (
                            <div className="flex items-center gap-1.5 group">
                              <a
                                href={`https://instagram.com/${uni.instagram.replace("@", "")}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 hover:text-blue-800 font-medium hover:underline flex items-center gap-0.5"
                              >
                                <Instagram className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                <span className="truncate max-w-[130px]">{uni.instagram}</span>
                              </a>
                              
                              {/* Quick Copy Action */}
                              <button
                                onClick={() => handleCopyText(uni.instagram, uni.id)}
                                className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition cursor-pointer"
                                title="Kopyala"
                              >
                                {copiedId === uni.id ? (
                                  <Check className="w-3 h-3 text-blue-500 animate-bounce" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Status Select dropdown */}
                        <td className="p-2 align-middle border-r border-gray-200">
                          <div className="flex items-center gap-1">
                            <select
                              value={uni.status}
                              onChange={(e) => handleStatusChange(uni.id, e.target.value as StatusType)}
                              className={`text-[11px] font-semibold rounded-md px-2 py-0.5 border focus:outline-hidden focus:ring-1 focus:ring-blue-500 transition cursor-pointer ${meta.bg}`}
                            >
                              <option value="ARANMADI">Aranmadı</option>
                              <option value="ARANDI_ULASILDI">Arandı & Ulaşıldı</option>
                              <option value="ARANDI_CEVAP_BEKLIYOR">Cevap Bekliyor</option>
                              <option value="ULA_SILAMADI">Ulaşılamadı</option>
                              <option value="GORUSULDU_OLUMLU">Görüşüldü (Olumlu)</option>
                              <option value="GORUSULDU_OLUMSU">Görüşüldü (Olumsuz)</option>
                            </select>
                          </div>
                        </td>

                        {/* Son Arama Tarihi */}
                        <td className="p-2 text-xs text-gray-500 font-medium align-middle border-r border-gray-200">
                          {uni.lastCalledAt ? (
                            <div className="flex items-center gap-1 text-gray-600">
                              <Clock className="w-3 h-3 text-gray-400" />
                              <span>{uni.lastCalledAt.split(',')[0]}</span>
                            </div>
                          ) : (
                            <span className="text-gray-300 font-light italic">Hiç Aranmadı</span>
                          )}
                        </td>

                        {/* Notlar */}
                        <td className="p-2 text-xs text-gray-500 max-w-[200px] truncate align-middle border-r border-gray-200">
                          {uni.notes ? (
                            <span className="text-gray-700 bg-gray-100 px-1.5 py-0.5 rounded" title={uni.notes}>
                              {uni.notes}
                            </span>
                          ) : (
                            <span className="text-gray-300 italic font-light">-</span>
                          )}
                        </td>

                        {/* Aksiyonlar (Edit / Detail) */}
                        <td className="p-2 text-center align-middle">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => setSelectedRecordForDetail(uni)}
                              className="p-1 rounded text-gray-500 hover:text-blue-700 hover:bg-blue-50 transition cursor-pointer"
                              title="Detayları Görüntüle / Not Ekle"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setEditingRecord(uni)}
                              className="p-1 rounded text-gray-500 hover:text-blue-700 hover:bg-blue-50 transition cursor-pointer"
                              title="Kaydı Düzenle"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteRecord(uni.id)}
                              className="p-1 rounded text-gray-400 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                              title="Kaydı Sil"
                            >
                              <Trash className="w-4 h-4" />
                            </button>
                          </div>
                        </td>

                      </tr>
                    );
                  })
                )}

              </tbody>

            </table>
          </div>

          {/* TABLE FOOTER & PAGINATION */}
          <div className="bg-gray-50 px-6 py-2 border-t border-gray-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 select-none">
            
            {/* Rows Count Details */}
            <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
              <span>Toplam {filteredUniversities.length} kayıttan </span>
              {itemsPerPage !== "HEPSI" ? (
                <span>
                  {Math.min(filteredUniversities.length, (currentPage - 1) * itemsPerPage + 1)}-
                  {Math.min(filteredUniversities.length, currentPage * itemsPerPage)} arası gösteriliyor.
                </span>
              ) : (
                <span>hepsi gösteriliyor.</span>
              )}
            </div>

            {/* Pagination Controls */}
            {itemsPerPage !== "HEPSI" && totalPages > 1 && (
              <div className="flex items-center justify-center gap-1.5">
                
                {/* Prev */}
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="p-1 rounded-md border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:pointer-events-none transition cursor-pointer shadow-xs"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                {/* Page numbers */}
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  // Calculate dynamic window of page numbers
                  let pageNum = i + 1;
                  if (currentPage > 3 && totalPages > 5) {
                    pageNum = currentPage - 3 + i;
                    if (pageNum + (4 - i) > totalPages) {
                      pageNum = totalPages - 4 + i;
                    }
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-2.5 py-1 text-xs rounded-md border transition cursor-pointer ${
                        currentPage === pageNum
                          ? "bg-blue-600 border-blue-600 text-white font-bold"
                          : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50 shadow-xs"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                {/* Next */}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1 rounded-md border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:pointer-events-none transition cursor-pointer shadow-xs"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>

              </div>
            )}

          </div>

        </section>

      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-400 font-medium">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 Üniversite Kalite Kulüpleri İletişim & Arama Takip Masası</p>
          <p className="mt-1">Verileriniz otomatik olarak tarayıcınızın yerel hafızasına (localStorage) kaydedilir.</p>
        </div>
      </footer>

      {/* MODAL: HELP / GUIDE */}
      <AnimatePresence>
        {showHelpModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHelpModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl border border-gray-200 w-full max-w-2xl overflow-hidden relative z-10"
            >
              <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-blue-600 text-white">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  <h3 className="font-bold text-base">Takip Masası Kullanım Kılavuzu</h3>
                </div>
                <button onClick={() => setShowHelpModal(false)} className="p-1 rounded hover:bg-blue-700 transition text-white/80 hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs text-gray-600 leading-relaxed">
                
                <div>
                  <h4 className="font-bold text-gray-900 mb-1 flex items-center gap-1.5 text-blue-600">
                    <CheckCircle className="w-4 h-4" /> 1. Arandı / Aranmadı Kolay Tikleme
                  </h4>
                  <p>Tablonun en solundaki kutucukları kullanarak bir üniversiteyi anında <b>"Arandı & Ulaşıldı"</b> veya <b>"Aranmadı"</b> olarak işaretleyebilirsiniz. Tiklediğinizde arama tarihi otomatik kaydedilir.</p>
                </div>

                <div>
                  <h4 className="font-bold text-gray-900 mb-1 flex items-center gap-1.5 text-blue-600">
                    <ListFilter className="w-4 h-4" /> 2. Detaylı Arama Durumları
                  </h4>
                  <p>Sadece arandı/aranmadı değil, daha gelişmiş durumlar da seçebilirsiniz: <i>"Cevap Bekliyor", "Ulaşılamadı", "Olumlu Görüşüldü", "Olumsuz Görüşüldü"</i>. Bu durumları seçtiğinizde de sistem otomatik olarak o üniversiteyi "Arandı" kabul eder.</p>
                </div>

                <div>
                  <h4 className="font-bold text-gray-900 mb-1 flex items-center gap-1.5 text-blue-600">
                    <Instagram className="w-4 h-4" /> 3. Instagram Erişim Kolaylıkları
                  </h4>
                  <p>Her instagram hesabının yanındaki linke tıklayarak doğrudan profili yeni sekmede açabilirsiniz. Yanındaki kopyalama ikonu ise hesabı panoya kopyalar, böylece hızlıca instagram arama çubuğuna yapıştırabilirsiniz.</p>
                </div>

                <div>
                  <h4 className="font-bold text-gray-900 mb-1 flex items-center gap-1.5 text-blue-600">
                    <FileSpreadsheet className="w-4 h-4" /> 4. Excel ile Senkronizasyon (İçe / Dışa Aktarım)
                  </h4>
                  <ul className="list-disc pl-5 space-y-1 mt-1 text-xs">
                    <li><b>Excel'e Aktar (CSV):</b> Tüm listeyi, yaptığınız aramaları, eklediğiniz telefon/e-posta ve özel notları Excel formatında indirir. Microsoft Excel ile tam uyumludur (Türkçe karakterler bozulmaz).</li>
                    <li><b>Excel'den Yükle:</b> İndirdiğiniz veya düzenlediğiniz CSV dosyasını geri yükleyerek listenizi güncelleyebilirsiniz. Hatta CSV dosyanızı tarayıcı penceresine sürükleyip bırakarak da yükleyebilirsiniz!</li>
                  </ul>
                </div>

                <div className="bg-amber-50 border border-amber-100 rounded-md p-4 text-xs text-amber-800 flex gap-2.5">
                  <Info className="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block mb-0.5">Yerel Veri Saklama</span>
                    Yaptığınız tüm değişiklikler doğrudan kullandığınız tarayıcının belleğine kaydedilir. Sayfayı yenileseniz dahi kaybolmaz. Başka cihazda kullanmak veya yedeklemek için <b>Excel'e Aktar (CSV)</b> özelliğini kullanmanız önerilir.
                  </div>
                </div>

              </div>

              <div className="p-3 bg-gray-50 border-t border-gray-200 flex justify-end">
                <button
                  onClick={() => setShowHelpModal(false)}
                  className="px-4 py-1.5 bg-gray-800 hover:bg-gray-900 rounded text-xs font-semibold text-white cursor-pointer"
                >
                  Anladım
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: ADD NEW RECORD */}
      <AnimatePresence>
        {showAddNewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddNewModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl border border-gray-200 w-full max-w-md overflow-hidden relative z-10"
            >
              <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-900 text-white">
                <span className="font-bold text-xs uppercase tracking-wider">Yeni Kayıt Ekle</span>
                <button onClick={() => setShowAddNewModal(false)} className="p-1 rounded hover:bg-slate-800 transition cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddNewRecord} className="p-5 space-y-4">
                
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Üniversite Adı *</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Akdeniz Üniversitesi"
                    value={newUniName}
                    onChange={(e) => setNewUniName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Resmi Kulüp / Topluluk Adı</label>
                  <input
                    type="text"
                    placeholder="Örn: Kalite Topluluğu"
                    value={newClubName}
                    onChange={(e) => setNewClubName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Instagram Adresi</label>
                  <input
                    type="text"
                    placeholder="Örn: @akdenizkalite"
                    value={newInstagram}
                    onChange={(e) => setNewInstagram(e.target.value)}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddNewModal(false)}
                    className="px-3 py-1.5 border border-gray-300 hover:bg-gray-50 rounded text-xs font-semibold text-gray-600 cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold shadow-xs cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: DETAIL & NOTE EDIT PANEL */}
      <AnimatePresence>
        {selectedRecordForDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-end">
            
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedRecordForDetail(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            {/* Side Drawer Panel */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="bg-white h-full w-full max-w-md shadow-2xl relative z-10 flex flex-col border-l border-gray-200"
            >
              
              {/* Drawer Header */}
              <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-900 text-white">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-400" />
                  <span className="font-bold text-xs uppercase tracking-wider">Kurum Detay Kartı</span>
                </div>
                <button 
                  onClick={() => setSelectedRecordForDetail(null)} 
                  className="p-1 rounded hover:bg-slate-800 text-white/80 hover:text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                
                {/* ID Badge & University */}
                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-bold bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                    SIRA NO: {selectedRecordForDetail.id}
                  </span>
                  <h2 className="text-base font-bold text-gray-900">{selectedRecordForDetail.university}</h2>
                </div>

                {/* Info Fields */}
                <div className="space-y-3 bg-gray-50 p-3 rounded border border-gray-200">
                  
                  <div>
                    <span className="block text-[9px] font-bold text-gray-400 uppercase">Resmi Topluluk / Kulüp</span>
                    <span className="text-xs text-gray-800 font-semibold">{selectedRecordForDetail.club}</span>
                  </div>

                  <div>
                    <span className="block text-[9px] font-bold text-gray-400 uppercase">Instagram Adresi</span>
                    {selectedRecordForDetail.instagram === "-" ? (
                      <span className="text-xs text-gray-400 italic">Eksik hesap</span>
                    ) : (
                      <div className="flex items-center gap-2 mt-1">
                        <a
                          href={`https://instagram.com/${selectedRecordForDetail.instagram.replace("@", "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 font-bold hover:underline text-xs flex items-center gap-1 bg-white border border-blue-100 px-2.5 py-1 rounded shadow-2xs"
                        >
                          <Instagram className="w-3.5 h-3.5 text-blue-500" />
                          <span>{selectedRecordForDetail.instagram}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          onClick={() => handleCopyText(selectedRecordForDetail.instagram, selectedRecordForDetail.id)}
                          className="p-1.5 border border-gray-300 bg-white rounded hover:bg-gray-100 transition text-gray-500 cursor-pointer"
                          title="Hesap adını kopyala"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                </div>

                {/* Edit Section Form (In-drawer) */}
                <div className="space-y-4 border-t border-gray-200 pt-4">
                  <h3 className="font-bold text-xs text-gray-800 flex items-center gap-1.5">
                    <Edit className="w-4 h-4 text-blue-600" /> İletişim & Arama Bilgilerini Düzenle
                  </h3>

                  {/* Status Dropdown */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Arama Durumu</label>
                    <select
                      value={selectedRecordForDetail.status}
                      onChange={(e) => {
                        const s = e.target.value as StatusType;
                        const isCalled = s !== "ARANMADI";
                        const nowStr = new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
                        
                        const nextRec = {
                          ...selectedRecordForDetail,
                          status: s,
                          called: isCalled,
                          lastCalledAt: isCalled ? (selectedRecordForDetail.lastCalledAt || nowStr) : undefined
                        };
                        handleSaveEdit(nextRec);
                      }}
                      className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs bg-white focus:outline-hidden focus:border-blue-500"
                    >
                      <option value="ARANMADI">Aranmadı</option>
                      <option value="ARANDI_ULASILDI">Arandı & Ulaşıldı</option>
                      <option value="ARANDI_CEVAP_BEKLIYOR">Cevap Bekliyor</option>
                      <option value="ULA_SILAMADI">Ulaşılamadı</option>
                      <option value="GORUSULDU_OLUMLU">Görüşüldü (Olumlu)</option>
                      <option value="GORUSULDU_OLUMSU">Görüşüldü (Olumsuz)</option>
                    </select>
                  </div>

                  {/* Extra Phone */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-gray-400" /> İletişim Telefon No
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: 0555 123 4567 veya Dahili"
                      value={selectedRecordForDetail.extraPhone || ""}
                      onChange={(e) => {
                        handleSaveEdit({ ...selectedRecordForDetail, extraPhone: e.target.value });
                      }}
                      className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-hidden focus:border-blue-500"
                    />
                  </div>

                  {/* Extra Email */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1 flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-gray-400" /> İletişim E-Posta
                    </label>
                    <input
                      type="email"
                      placeholder="Örn: kalite@universite.edu.tr"
                      value={selectedRecordForDetail.extraEmail || ""}
                      onChange={(e) => {
                        handleSaveEdit({ ...selectedRecordForDetail, extraEmail: e.target.value });
                      }}
                      className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-hidden focus:border-blue-500"
                    />
                  </div>

                  {/* Notes Area */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-gray-400" /> Görüşme / Arama Notları
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Görüşme detaylarını, ulaşılan kişinin adını veya geri dönüş tarihlerini buraya yazın..."
                      value={selectedRecordForDetail.notes || ""}
                      onChange={(e) => {
                        handleSaveEdit({ ...selectedRecordForDetail, notes: e.target.value });
                      }}
                      className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-hidden focus:border-blue-500 resize-none font-sans"
                    />
                  </div>

                  {/* Last Called timestamp */}
                  {selectedRecordForDetail.lastCalledAt && (
                    <div className="text-[11px] text-gray-500 flex items-center gap-1 bg-gray-50 p-2 rounded">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Son kayıt güncelleme: <b>{selectedRecordForDetail.lastCalledAt}</b></span>
                    </div>
                  )}

                </div>

              </div>

              {/* Drawer Footer Actions */}
              <div className="p-3 bg-gray-50 border-t border-gray-200 flex gap-2">
                <button
                  onClick={() => setEditingRecord(selectedRecordForDetail)}
                  className="flex-1 px-3 py-1.5 border border-gray-300 hover:bg-gray-100 rounded text-xs font-bold text-gray-700 flex items-center justify-center gap-1.5 cursor-pointer bg-white"
                >
                  <Edit className="w-3.5 h-3.5" />
                  İsmi & Kulübü Düzenle
                </button>
                <button
                  onClick={() => setSelectedRecordForDetail(null)}
                  className="px-4 py-1.5 bg-gray-900 hover:bg-gray-950 text-white rounded text-xs font-bold cursor-pointer"
                >
                  Kapat
                </button>
              </div>

            </motion.div>

          </div>
        )}
      </AnimatePresence>

      {/* MODAL: GENERAL RECORD EDITOR (FOR NAMES) */}
      <AnimatePresence>
        {editingRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingRecord(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl border border-gray-200 w-full max-w-md overflow-hidden relative z-10"
            >
              
              <div className="p-4 border-b border-gray-200 bg-gray-900 text-white flex items-center justify-between">
                <span className="font-bold text-xs uppercase tracking-wider">Bilgileri Düzenle (No: {editingRecord.id})</span>
                <button onClick={() => setEditingRecord(null)} className="p-1 rounded hover:bg-slate-800 text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Üniversite Adı</label>
                  <input
                    type="text"
                    value={editingRecord.university}
                    onChange={(e) => setEditingRecord({ ...editingRecord, university: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-hidden focus:border-blue-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Topluluk / Kulüp Adı</label>
                  <input
                    type="text"
                    value={editingRecord.club}
                    onChange={(e) => setEditingRecord({ ...editingRecord, club: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Instagram Adresi</label>
                  <input
                    type="text"
                    value={editingRecord.instagram}
                    onChange={(e) => setEditingRecord({ ...editingRecord, instagram: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setEditingRecord(null)}
                    className="px-3 py-1.5 border border-gray-300 hover:bg-gray-50 rounded text-xs font-semibold text-gray-600 cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    onClick={() => handleSaveEdit(editingRecord)}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold shadow-xs cursor-pointer"
                  >
                    Kaydet
                  </button>
                </div>

              </div>

            </motion.div>

          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
