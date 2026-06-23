import React, { useState, useEffect, useRef } from 'react';
import { 
  Handshake, 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  X, 
  Search, 
  Filter, 
  Calendar, 
  Download, 
  Trash2,
  Info,
  ChevronRight,
  Plus,
  Eye,
  Edit2,
  FileCheck,
  AlertCircle,
  Hash,
  Globe,
  MapPin,
  Users,
  Briefcase,
  DollarSign,
  ExternalLink,
  ArrowUpDown
} from 'lucide-react';
import { MoU, User } from '../types';

interface MoUManagementProps {
  currentUser: User;
  isSuperAdmin: boolean;
  onRefreshNotifications?: () => void;
}

export default function MoUManagement({ currentUser, isSuperAdmin, onRefreshNotifications }: MoUManagementProps) {
  const [mous, setMous] = useState<MoU[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isAdmin = currentUser.role === 'admin' || isSuperAdmin || currentUser.mouRole === 'admin';

  // Active sub-page tab: List of MoUs or Upload Form
  const [activeSubTab, setActiveSubTab] = useState<'directory' | 'upload'>('directory');

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [fundingFilter, setFundingFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expiring_soon' | 'expired'>('all');

  // Detail preview state
  const [selectedMoU, setSelectedMoU] = useState<MoU | null>(null);

  // Sorting & Layout states
  const [sortBy, setSortBy] = useState<string>('expiration_soonest');
  const [viewLayout, setViewLayout] = useState<'split' | 'comprehensive'>('comprehensive');

  // Form Field States
  const [title, setTitle] = useState('');
  const [refNumber, setRefNumber] = useState('');
  const [party1, setParty1] = useState('iDE Bangladesh');
  const [party2, setParty2] = useState('');
  const [authorizedSignatories, setAuthorizedSignatories] = useState('');
  
  const [effectiveDate, setEffectiveDate] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [terminationNoticePeriod, setTerminationNoticePeriod] = useState('');

  const [summary, setSummary] = useState('');
  const [region, setRegion] = useState('');
  const [beneficiaries, setBeneficiaries] = useState('');

  const [cooperationAreas, setCooperationAreas] = useState('');
  const [associatedProjects, setAssociatedProjects] = useState('');

  const [fundingStatus, setFundingStatus] = useState('Non-Funded (Strategic/Technical)');
  const [ipBranding, setIpBranding] = useState('');

  // PDF File Upload states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileBase64, setFileBase64] = useState<string>('');
  const [fileSize, setFileSize] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  
  // Drag and drop state
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Editing state
  const [editingMoUId, setEditingMoUId] = useState<string | null>(null);

  // Load MoUs from API
  const fetchMoUs = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('shq_token');
      const response = await fetch('/api/mous', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setMous(data);
      } else {
        const errJson = await response.json().catch(() => ({}));
        setError(errJson.error || 'Failed to retrieve Memorandum of Understanding list.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred while fetching MoUs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMoUs();
  }, []);

  // Handle Drag-and-Drop behaviors
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    setFileError(null);
    
    // Strict requirement: PDF format only
    if (file.type !== 'application/pdf') {
      setFileError('File type must be a valid PDF format document.');
      setSelectedFile(null);
      setFileBase64('');
      return;
    }

    // Limit to 4MB for high fidelity MoU uploads
    if (file.size > 4 * 1024 * 1024) {
      setFileError('MoU upload restricted to 4MB max file size.');
      setSelectedFile(null);
      setFileBase64('');
      return;
    }

    setSelectedFile(file);
    setFileSize(file.size);

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const base64 = uploadEvent.target?.result as string;
      setFileBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const downloadPDF = (fileData: string, fileName: string) => {
    try {
      if (fileData.startsWith('/uploads/')) {
        const link = document.createElement('a');
        link.href = fileData;
        link.download = fileName || 'MoU_Document.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }
      const binaryString = window.atob(fileData.split(',')[1] || fileData);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName || 'MoU_Document.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e: any) {
      alert('Fail to extract binary file. Base64 decording error: ' + e.message);
    }
  };

  const openPDFInBrowser = (fileData: string) => {
    try {
      if (fileData.startsWith('/uploads/')) {
        window.open(fileData, '_blank');
        return;
      }
      const base64Clean = fileData.split(',')[1] || fileData;
      const binaryString = window.atob(base64Clean);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (e: any) {
      alert('Failed to display PDF in browser: ' + e.message);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Mandatory fields check
    if (
      !title.trim() ||
      !refNumber.trim() ||
      !party1.trim() ||
      !party2.trim() ||
      !effectiveDate ||
      !expirationDate ||
      !summary.trim() ||
      !region.trim() ||
      !cooperationAreas.trim() ||
      !fundingStatus.trim()
    ) {
      setError('Please fill in all mandatory (*) fields.');
      return;
    }

    if (!editingMoUId && !fileBase64) {
      setError('Please upload the actual MoU document in PDF format.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        refNumber: refNumber.trim(),
        party1: party1.trim(),
        party2: party2.trim(),
        authorizedSignatories: authorizedSignatories.trim() || undefined,
        effectiveDate,
        expirationDate,
        terminationNoticePeriod: terminationNoticePeriod.trim() || undefined,
        summary: summary.trim(),
        region: region.trim(),
        beneficiaries: beneficiaries.trim() || undefined,
        cooperationAreas: cooperationAreas.trim(),
        associatedProjects: associatedProjects.trim() || undefined,
        fundingStatus: fundingStatus.trim(),
        ipBranding: ipBranding.trim() || undefined,
        uploadedFileName: selectedFile ? selectedFile.name : undefined,
        fileSize,
        fileData: fileBase64 || undefined,
        contentType: 'application/pdf'
      };

      const token = localStorage.getItem('shq_token');
      const url = editingMoUId ? `/api/mous/${editingMoUId}` : '/api/mous';
      const method = editingMoUId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setSuccess(editingMoUId ? 'MoU agreement updated successfully!' : 'Memorandum of Understanding registered successfully!');
        resetForm();
        fetchMoUs();
        setActiveSubTab('directory');
        if (onRefreshNotifications) {
          onRefreshNotifications();
        }
      } else {
        const errJson = await response.json().catch(() => ({}));
        setError(errJson.error || 'Failed to submit MoU payload.');
      }
    } catch (err: any) {
      setError(err.message || 'Network failure when uploading data.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (mou: MoU) => {
    setEditingMoUId(mou.id);
    setTitle(mou.title);
    setRefNumber(mou.refNumber);
    setParty1(mou.party1);
    setParty2(mou.party2);
    setAuthorizedSignatories(mou.authorizedSignatories || '');
    setEffectiveDate(mou.effectiveDate);
    setExpirationDate(mou.expirationDate);
    setTerminationNoticePeriod(mou.terminationNoticePeriod || '');
    setSummary(mou.summary);
    setRegion(mou.region);
    setBeneficiaries(mou.beneficiaries || '');
    setCooperationAreas(mou.cooperationAreas);
    setAssociatedProjects(mou.associatedProjects || '');
    setFundingStatus(mou.fundingStatus);
    setIpBranding(mou.ipBranding || '');
    
    setSelectedFile(null);
    setFileBase64('');
    setFileSize(mou.fileSize || 0);
    setFileError(null);

    setActiveSubTab('upload');
  };

  const handleDeleteClick = async (mouId: string) => {
    if (!window.confirm('Are you absolutely sure you want to retract and delete this MoU from the portal? This operation is irreversible.')) {
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      const token = localStorage.getItem('shq_token');
      const response = await fetch(`/api/mous/${mouId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setSuccess('MoU record removed successfully.');
        fetchMoUs();
        if (selectedMoU?.id === mouId) {
          setSelectedMoU(null);
        }
      } else {
        const errJson = await response.json().catch(() => ({}));
        setError(errJson.error || 'Could not delete MoU.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error.');
    }
  };

  const resetForm = () => {
    setEditingMoUId(null);
    setTitle('');
    setRefNumber('');
    setParty1('iDE Bangladesh');
    setParty2('');
    setAuthorizedSignatories('');
    setEffectiveDate('');
    setExpirationDate('');
    setTerminationNoticePeriod('');
    setSummary('');
    setRegion('');
    setBeneficiaries('');
    setCooperationAreas('');
    setAssociatedProjects('');
    setFundingStatus('Non-Funded (Strategic/Technical)');
    setIpBranding('');

    setSelectedFile(null);
    setFileError(null);
    setFileBase64('');
    setFileSize(0);
  };

  // Filter MoUs
  const filteredMoUs = mous.filter(m => {
    const p1 = m.title.toLowerCase();
    const p2 = m.refNumber.toLowerCase();
    const p3 = m.party1.toLowerCase();
    const p4 = m.party2.toLowerCase();
    const p5 = m.summary.toLowerCase();
    const p6 = m.region.toLowerCase();
    const query = searchQuery.toLowerCase();

    const matchesSearch = p1.includes(query) || p2.includes(query) || p3.includes(query) || p4.includes(query) || p5.includes(query) || p6.includes(query);
    const matchesRegion = regionFilter === 'all' || m.region.toLowerCase() === regionFilter.toLowerCase();
    
    let matchesFunding = true;
    if (fundingFilter !== 'all') {
      if (fundingFilter === 'funded') {
        matchesFunding = m.fundingStatus.toLowerCase().includes('budget') || m.fundingStatus.toLowerCase().includes('funded') && !m.fundingStatus.toLowerCase().includes('non');
      } else {
        matchesFunding = m.fundingStatus.toLowerCase().includes('non');
      }
    }

    // Process statusFilter
    const isExpired = new Date(m.expirationDate) < new Date();
    const now = new Date();
    const sixtyDaysFromNow = new Date();
    sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);
    const expDate = new Date(m.expirationDate);
    const isExpiringSoon = expDate >= now && expDate <= sixtyDaysFromNow;

    let matchesStatus = true;
    if (statusFilter === 'active') {
      matchesStatus = !isExpired;
    } else if (statusFilter === 'expiring_soon') {
      matchesStatus = isExpiringSoon;
    } else if (statusFilter === 'expired') {
      matchesStatus = isExpired;
    }

    return matchesSearch && matchesRegion && matchesFunding && matchesStatus;
  });

  // Sort MoUs based on selected criteria
  const sortedMoUs = [...filteredMoUs].sort((a, b) => {
    switch (sortBy) {
      case 'title_asc':
        return a.title.localeCompare(b.title);
      case 'title_desc':
        return b.title.localeCompare(a.title);
      case 'ref_asc':
        return a.refNumber.localeCompare(b.refNumber);
      case 'expiration_soonest':
        return new Date(a.expirationDate).getTime() - new Date(b.expirationDate).getTime();
      case 'expiration_furthest':
        return new Date(b.expirationDate).getTime() - new Date(a.expirationDate).getTime();
      case 'effective_newest':
        return new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime();
      case 'effective_oldest':
        return new Date(a.effectiveDate).getTime() - new Date(b.effectiveDate).getTime();
      case 'created_newest':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      default:
        return 0;
    }
  });

  // Unique regions helper
  const uniqueRegions = Array.from(new Set(mous.map(m => m.region).filter(Boolean)));

  // Live Dashboard Statistics
  const today = new Date();
  const sixtyDaysBuffer = new Date();
  sixtyDaysBuffer.setDate(sixtyDaysBuffer.getDate() + 60);

  const statTotal = mous.length;
  const statActive = mous.filter(m => new Date(m.expirationDate) >= today).length;
  const statExpiringSoon = mous.filter(m => {
    const exp = new Date(m.expirationDate);
    return exp >= today && exp <= sixtyDaysBuffer;
  }).length;
  const statExpired = mous.filter(m => new Date(m.expirationDate) < today).length;
  const statBudgetFunded = mous.filter(m => {
    return m.fundingStatus.toLowerCase().includes('budget') || 
           (m.fundingStatus.toLowerCase().includes('funded') && !m.fundingStatus.toLowerCase().includes('non'));
  }).length;

  return (
    <div className="space-y-6 text-slate-800">
      
      {/* HEADER BAR */}
      <div className="bg-white rounded border border-gray-200/80 p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-3xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#f37021]/10 rounded text-[#f37021]">
            <Handshake className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#004851] tracking-tight flex items-center gap-1.5 font-sans">
              Partnership &amp; MoU Registry Portal
            </h2>
            <p className="text-[10px] text-zinc-500 font-medium">
              Browse Memorandums of Understanding for iDE Bangladesh country operations, track validity periods, and review operational clauses.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setActiveSubTab('directory');
              resetForm();
            }}
            className={`px-3.5 py-1.5 text-[10px] font-bold font-mono uppercase tracking-wider rounded transition-all cursor-pointer ${
              activeSubTab === 'directory'
                ? 'bg-[#004851] text-white shadow-xs'
                : 'bg-white hover:bg-slate-50 text-[#004851] border border-gray-250'
            }`}
          >
            MoU Directory
          </button>
          
          {isAdmin && (
            <button
              onClick={() => {
                setActiveSubTab('upload');
                resetForm();
              }}
              className={`px-3.5 py-1.5 text-[10px] font-bold font-mono uppercase tracking-wider rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                activeSubTab === 'upload'
                  ? 'bg-[#f37021] text-white shadow-xs animate-shimmer'
                  : 'bg-white hover:bg-slate-50 text-[#f37021] border border-orange-200'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingMoUId ? 'Editing agreement' : 'Register MoU'}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-250 text-rose-800 rounded px-4 py-3 flex items-start gap-2 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <div className="font-semibold">{error}</div>
        </div>
      )}

      {success && (
        <div className="bg-brand-success/10 border border-brand-success/30 text-emerald-800 rounded px-4 py-3 flex items-start gap-2 text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-brand-success" />
          <div className="font-semibold">{success}</div>
        </div>
      )}

      {/* LIVE STATISTICS DASHBOARD */}
      {activeSubTab === 'directory' && (
        <div className="bg-white rounded border border-gray-200/80 p-5 shadow-3xs space-y-4 animate-fade-in text-xs select-none">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-[11px] font-extrabold uppercase text-[#004851] tracking-wider font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#f37021] animate-pulse"></span>
                Strategic Agreement Live Performance Indicators &amp; Insights
              </h3>
              <p className="text-[10px] text-zinc-500 font-medium">
                Click any metric card below to quickly filter the agreement directory table. Clicked state will remain highlighted.
              </p>
            </div>
            {(statusFilter !== 'all' || fundingFilter === 'funded') && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setFundingFilter('all');
                }}
                className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[9px] font-black font-mono uppercase tracking-wider rounded border border-rose-200 transition-all cursor-pointer flex items-center gap-1"
              >
                Reset Insights Filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
            {/* CARD 1: TOTAL MEMORANDUMS */}
            <div
              onClick={() => {
                setStatusFilter('all');
                setFundingFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none text-left flex flex-col justify-between min-h-[92px] relative group ${
                statusFilter === 'all' && fundingFilter === 'all'
                  ? 'bg-slate-50 border-[#004851] ring-2 ring-[#004851]/10 shadow-3xs'
                  : 'bg-white border-gray-250/70 hover:border-slate-350 hover:bg-slate-50/50'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500">Total Partnerships</span>
                <div className={`p-1 rounded ${statusFilter === 'all' && fundingFilter === 'all' ? 'bg-[#004851]/10 text-[#004851]' : 'bg-slate-105 text-slate-450 group-hover:bg-[#004851]/5 group-hover:text-[#004851]'} transition-colors`}>
                  <Handshake className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-lg font-black tracking-tight font-mono text-slate-900 block leading-none">
                  {statTotal}
                </span>
                <span className="text-[9.5px] text-slate-400 mt-1 font-semibold block leading-none">
                  All Joint Operations
                </span>
              </div>
              {statusFilter === 'all' && fundingFilter === 'all' && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#004851]"></span>
              )}
            </div>

            {/* CARD 2: ACTIVE REQUISITIONS / VALID MOUS */}
            <div
              onClick={() => {
                setStatusFilter('active');
                if (fundingFilter === 'funded') setFundingFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none text-left flex flex-col justify-between min-h-[92px] relative group ${
                statusFilter === 'active'
                  ? 'bg-teal-50/40 border-teal-500 ring-2 ring-teal-500/10 shadow-3xs'
                  : 'bg-white border-gray-250/70 hover:border-teal-500/40 hover:bg-teal-50/10'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-teal-800">Active &amp; Enforced</span>
                <div className={`p-1 rounded ${statusFilter === 'active' ? 'bg-teal-500/10 text-teal-600' : 'bg-slate-105 text-slate-450 group-hover:bg-teal-500/10 group-hover:text-teal-600'} transition-colors`}>
                  <FileCheck className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-lg font-black tracking-tight font-mono text-teal-900 block leading-none">
                  {statActive}
                </span>
                <span className="text-[9px] text-teal-700 mt-1 font-semibold block leading-none flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse"></span>
                  Currently Valid
                </span>
              </div>
              {statusFilter === 'active' && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-teal-500"></span>
              )}
            </div>

            {/* CARD 3: EXPIRING SOON (60 DAYS) */}
            <div
              onClick={() => {
                setStatusFilter('expiring_soon');
                if (fundingFilter === 'funded') setFundingFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none text-left flex flex-col justify-between min-h-[92px] relative group ${
                statusFilter === 'expiring_soon'
                  ? 'bg-amber-50/40 border-amber-500 ring-2 ring-amber-500/10 shadow-3xs'
                  : 'bg-white border-gray-250/70 hover:border-amber-500/40 hover:bg-amber-50/10'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-amber-800">Expiring Soon</span>
                <div className={`p-1 rounded ${statusFilter === 'expiring_soon' ? 'bg-amber-400/15 text-amber-600' : 'bg-slate-105 text-slate-450 group-hover:bg-amber-400/10 group-hover:text-amber-600'} transition-colors`}>
                  <Calendar className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-lg font-black tracking-tight font-mono text-amber-900 block leading-none flex items-center gap-1.5">
                  {statExpiringSoon}
                  {statExpiringSoon > 0 && (
                    <span className="bg-amber-500 text-white text-[8px] font-mono font-bold py-0.5 px-1 rounded animate-bounce">60d</span>
                  )}
                </span>
                <span className="text-[9px] text-amber-600 mt-1 font-semibold block leading-none">
                  Within 2 Months
                </span>
              </div>
              {statusFilter === 'expiring_soon' && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              )}
            </div>

            {/* CARD 4: INACTIVE / EXPIRED */}
            <div
              onClick={() => {
                setStatusFilter('expired');
                if (fundingFilter === 'funded') setFundingFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none text-left flex flex-col justify-between min-h-[92px] relative group ${
                statusFilter === 'expired'
                  ? 'bg-rose-50/40 border-rose-500 ring-2 ring-rose-500/10 shadow-3xs'
                  : 'bg-white border-gray-250/70 hover:border-rose-500/40 hover:bg-rose-50/10'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-rose-800">Lapsed/Inactive</span>
                <div className={`p-1 rounded ${statusFilter === 'expired' ? 'bg-rose-400/15 text-rose-600' : 'bg-slate-105 text-slate-450 group-hover:bg-rose-400/10 group-hover:text-rose-600'} transition-colors`}>
                  <AlertCircle className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-lg font-black tracking-tight font-mono text-rose-900 block leading-none">
                  {statExpired}
                </span>
                <span className="text-[9px] text-rose-600 mt-1 font-semibold block leading-none">
                  Lapsed Validity Period
                </span>
              </div>
              {statusFilter === 'expired' && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-rose-500"></span>
              )}
            </div>

            {/* CARD 5: BUDGET-ATTACHED / FUNDED */}
            <div
              onClick={() => {
                setFundingFilter(fundingFilter === 'funded' ? 'all' : 'funded');
                setStatusFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none text-left flex flex-col justify-between min-h-[92px] relative group ${
                fundingFilter === 'funded'
                  ? 'bg-indigo-50/40 border-indigo-500 ring-2 ring-indigo-500/10 shadow-3xs'
                  : 'bg-white border-gray-250/70 hover:border-indigo-500/40 hover:bg-indigo-50/10'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-indigo-850">Budget Attached</span>
                <div className={`p-1 rounded ${fundingFilter === 'funded' ? 'bg-indigo-400/15 text-indigo-600' : 'bg-slate-105 text-slate-450 group-hover:bg-indigo-400/10 group-hover:text-indigo-650'} transition-colors`}>
                  <DollarSign className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-lg font-black tracking-tight font-mono text-indigo-90 block leading-none">
                  {statBudgetFunded}
                </span>
                <span className="text-[9px] text-indigo-600 mt-1 font-semibold block leading-none">
                  Funded Partnerships
                </span>
              </div>
              {fundingFilter === 'funded' && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-PAGES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* ======================= DIRECTORY TAB ======================= */}
        {activeSubTab === 'directory' && (
          <>
            {/* DIRECTORY PANEL (Takes 7/12 width or 12/12 width depending on viewLayout) */}
            <div className={`${viewLayout === 'split' ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4`}>
              
              {/* ADVANCED MULTI-CRITERIA FINDING & SORTING CABINET */}
              <div className="bg-white border border-gray-200 rounded p-4 shadow-3xs space-y-3">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search MoUs by Title, Ref Number, partners, regions..."
                    className="w-full pl-9 pr-4 py-2 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5 items-center justify-between">
                  <div className="flex flex-wrap gap-2 items-center">
                    <div className="flex items-center gap-1 border border-slate-200 rounded px-2.5 py-1.5 bg-slate-50">
                      <Filter className="w-3 h-3 text-slate-500" />
                      <span className="text-[9px] font-bold font-mono uppercase text-slate-500">Region:</span>
                      <select
                        value={regionFilter}
                        onChange={(e) => setRegionFilter(e.target.value)}
                        className="border-none bg-transparent py-0 pl-1 pr-4 text-[10px] font-bold text-slate-705 outline-hidden cursor-pointer"
                      >
                        <option value="all">All geographic zones</option>
                        {uniqueRegions.map(reg => (
                          <option key={reg} value={reg}>{reg}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1 border border-slate-200 rounded px-2.5 py-1.5 bg-slate-50">
                      <DollarSign className="w-3 h-3 text-slate-500" />
                      <span className="text-[9px] font-bold font-mono uppercase text-slate-500">Funds:</span>
                      <select
                        value={fundingFilter}
                        onChange={(e) => setFundingFilter(e.target.value)}
                        className="border-none bg-transparent py-0 pl-1 pr-4 text-[10px] font-bold text-slate-705 outline-hidden cursor-pointer"
                      >
                        <option value="all">Funde &amp; non-funded</option>
                        <option value="funded">Budget Attached</option>
                        <option value="non-funded">Non-Funded (Strategic)</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1 border border-slate-200 rounded px-2.5 py-1.5 bg-slate-50">
                      <ArrowUpDown className="w-3 h-3 text-slate-500" />
                      <span className="text-[9px] font-bold font-mono uppercase text-slate-500">Sort By:</span>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="border-none bg-transparent py-0 pl-1 pr-4 text-[10px] font-bold text-slate-705 outline-hidden cursor-pointer"
                      >
                        <option value="expiration_soonest">Soonest Expiring</option>
                        <option value="expiration_furthest">Furthest Expiring</option>
                        <option value="effective_newest">Newest Effective Date</option>
                        <option value="effective_oldest">Oldest Effective Date</option>
                        <option value="title_asc">Title (A to Z)</option>
                        <option value="title_desc">Title (Z to A)</option>
                        <option value="ref_asc">Reference Number</option>
                        <option value="created_newest">Newest Registered</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono text-slate-400 font-bold hidden sm:inline uppercase">Layout:</span>
                    <div className="inline-flex rounded border border-slate-200 p-0.5 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => setViewLayout('split')}
                        className={`px-2 py-1 rounded text-[8px] font-bold font-mono uppercase transition-all tracking-wider ${
                          viewLayout === 'split'
                            ? 'bg-[#004851] text-white shadow-3xs'
                            : 'text-slate-500 hover:bg-slate-250 cursor-pointer'
                        }`}
                      >
                        Split Pane
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewLayout('comprehensive')}
                        className={`px-2 py-1 rounded text-[8px] font-bold font-mono uppercase transition-all tracking-wider ${
                          viewLayout === 'comprehensive'
                            ? 'bg-[#004851] text-white shadow-3xs'
                            : 'text-slate-500 hover:bg-slate-250 cursor-pointer'
                        }`}
                      >
                        Full List
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* LIST WATERFALL */}
              {loading ? (
                <div className="bg-white border border-gray-200 rounded p-8 text-center shadow-3xs">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#004851] mx-auto mb-2"></div>
                  <p className="text-xs text-slate-450 font-mono font-medium">Synchronizing MoU Registry...</p>
                </div>
              ) : sortedMoUs.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded p-12 text-center text-slate-400 space-y-2 shadow-3xs">
                  <FileText className="w-12 h-12 stroke-1 opacity-45 mx-auto text-[#004851]" />
                  <p className="font-semibold text-sm">No agreements found</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">There are no registered Memorandum of Understanding (MoU) records matches your search filters.</p>
                </div>
              ) : viewLayout === 'split' ? (
                /* ================= COMPACT SPLIT LIST LAYOUT ================= */
                <div className="space-y-3 overflow-y-auto max-h-[560px] pr-1">
                  {sortedMoUs.map(mou => {
                    const isExpired = new Date(mou.expirationDate) < new Date();
                    const isCurrent = selectedMoU?.id === mou.id;

                    return (
                      <div
                        key={mou.id}
                        onClick={() => setSelectedMoU(mou)}
                        className={`p-4 border rounded text-left transition-all cursor-pointer relative group flex justify-between gap-4 ${
                          isCurrent
                            ? 'bg-slate-50 border-[#004851] shadow-xs'
                            : 'bg-white hover:bg-slate-50 border-gray-200/80 hover:border-slate-350'
                        }`}
                      >
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9px] font-mono font-extrabold uppercase bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded tracking-wide max-w-max">
                              Ref: {mou.refNumber}
                            </span>
                            {isExpired ? (
                              <span className="text-[8px] font-mono font-extrabold uppercase bg-rose-50 border border-rose-200 text-rose-700 px-1.5 py-0.2 rounded">
                                Expired
                              </span>
                            ) : (
                              <span className="text-[8px] font-mono font-extrabold uppercase bg-teal-50 border border-teal-200 text-teal-800 px-1.5 py-0.2 rounded">
                                Valid/Active
                              </span>
                            )}
                            
                            {mou.fundingStatus.toLowerCase().includes('budget') || mou.fundingStatus.toLowerCase().includes('funded') && !mou.fundingStatus.toLowerCase().includes('non') ? (
                              <span className="text-[8px] font-mono font-black uppercase bg-amber-50 border border-amber-200 text-amber-800 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                <DollarSign className="w-2.5 h-2.5" /> Budget attached
                              </span>
                            ) : null}
                          </div>

                          <h4 className="font-extrabold text-xs text-slate-900 group-hover:text-[#004851] transition-colors leading-tight truncate">
                            {mou.title}
                          </h4>

                          <p className="text-[10px] text-zinc-600 font-medium">
                            <span className="font-bold text-slate-500">{mou.party1}</span>
                            <span className="mx-1.5 italic text-slate-400">with</span>
                            <span className="font-bold text-indigo-700">{mou.party2}</span>
                          </p>

                          <div className="flex items-center gap-4 text-[9.5px] text-zinc-400 font-mono pt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-450" />
                              Exp: {new Date(mou.expirationDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-450" />
                              {mou.region}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between items-end shrink-0 py-0.5">
                          <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${isCurrent ? 'translate-x-1.5 text-[#004851]' : ''}`} />
                          
                          <div className="flex items-center gap-1.5 mt-4" onClick={e => e.stopPropagation()}>
                            <button
                              onClick={() => openPDFInBrowser(mou.fileData)}
                              title="Open PDF directly in browser window"
                              className="p-1 hover:bg-slate-100 text-[#004851] hover:bg-[#004851]/10 rounded cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                            
                            {isAdmin && (
                              <>
                                <button
                                  onClick={() => handleEditClick(mou)}
                                  title="Edit Agreement Metadata"
                                  className="p-1 hover:bg-slate-100 text-slate-400 hover:text-indigo-600 rounded cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteClick(mou.id)}
                                  title="Delete Agreement Record"
                                  className="p-1 hover:bg-rose-50 text-slate-450 hover:text-rose-600 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* ================= COMPREHENSIVE FULL DIRECTORY LIST (Expanded Wide View) ================= */
                <div className="space-y-4">
                  <div className="bg-slate-100 text-[#004851] font-mono text-[9px] font-extrabold uppercase px-4 py-2.5 rounded border border-slate-200 grid grid-cols-12 gap-2 text-left hidden lg:grid select-none">
                    <div className="col-span-4">Agreement Document</div>
                    <div className="col-span-3">Cooperators / Parties</div>
                    <div className="col-span-2">Geographic Scope</div>
                    <div className="col-span-2">Term Timeline</div>
                    <div className="col-span-1 text-right">Actions</div>
                  </div>

                  <div className="space-y-3 overflow-y-auto max-h-[620px] pr-1">
                    {sortedMoUs.map(mou => {
                      const isExpired = new Date(mou.expirationDate) < new Date();
                      const daysRemaining = Math.ceil((new Date(mou.expirationDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
                      const isBudget = mou.fundingStatus.toLowerCase().includes('budget') || mou.fundingStatus.toLowerCase().includes('funded') && !mou.fundingStatus.toLowerCase().includes('non');
                      const isCurrent = selectedMoU?.id === mou.id;

                      return (
                        <div
                          key={mou.id}
                          onClick={() => setSelectedMoU(mou)}
                          className={`p-5 bg-white border rounded text-left transition-all hover:shadow-xs cursor-pointer relative group ${
                            isCurrent ? 'border-[#004851] bg-[#004851]/5' : 'border-gray-200/80 hover:border-slate-350'
                          }`}
                        >
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                            
                            {/* Document Details Column */}
                            <div className="col-span-12 lg:col-span-4 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[9px] font-mono font-bold uppercase bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded border border-slate-200">
                                  {mou.refNumber}
                                </span>
                                {isBudget && (
                                  <span className="text-[8px] font-mono font-bold uppercase bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.2 rounded flex items-center gap-0.5">
                                    <DollarSign className="w-2.5 h-2.5" /> Budget attached
                                  </span>
                                )}
                              </div>
                              <h4 className="font-extrabold text-xs text-[#002d33] group-hover:text-[#004851] transition-colors leading-snug">
                                {mou.title}
                              </h4>
                              {mou.uploadedFileName && (
                                <p className="text-[9.5px] text-gray-400 font-mono flex items-center gap-1 truncate">
                                  <FileText className="w-3 h-3 text-[#f37021]" />
                                  {mou.uploadedFileName} ({(mou.fileSize / 1024).toFixed(1)} KB)
                                </p>
                              )}
                            </div>

                            {/* Cooperators/Parties Column */}
                            <div className="col-span-12 sm:col-span-6 lg:col-span-3 space-y-1">
                              <span className="text-[8px] font-mono uppercase text-[#004851] font-bold block opacity-70">Contracting Partners:</span>
                              <p className="text-[10px] text-zinc-700 font-bold leading-tight">
                                <span className="text-[#004851]">{mou.party1}</span>
                                <span className="mx-1 text-gray-400 font-normal block sm:inline">with</span>
                                <span className="text-indigo-700">{mou.party2}</span>
                              </p>
                              {mou.authorizedSignatories && (
                                <p className="text-[9px] font-mono text-slate-400 truncate">
                                  Signatories: {mou.authorizedSignatories}
                                </p>
                              )}
                            </div>

                            {/* Geographic Scope Column */}
                            <div className="col-span-12 sm:col-span-3 lg:col-span-2 space-y-1">
                              <span className="text-[8px] font-mono uppercase text-[#004851] font-bold block opacity-70">Operational Zones:</span>
                              <p className="text-[10.5px] font-semibold text-slate-700 flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#f37021] shrink-0" />
                                {mou.region}
                              </p>
                              {mou.associatedProjects && (
                                <p className="text-[9px] text-slate-400 truncate" title={mou.associatedProjects}>
                                  Prog: {mou.associatedProjects}
                                </p>
                              )}
                            </div>

                            {/* Term Duration Column */}
                            <div className="col-span-12 sm:col-span-3 lg:col-span-2 space-y-1">
                              <span className="text-[8px] font-mono uppercase text-[#004851] font-bold block opacity-70">Validity Duration:</span>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {isExpired ? (
                                  <span className="text-[8.5px] font-mono font-extrabold uppercase bg-rose-50 border border-rose-200 text-rose-700 px-1.5 py-0.2 rounded">
                                    Expired {Math.abs(daysRemaining)}d ago
                                  </span>
                                ) : (
                                  <span className="text-[8.5px] font-mono font-extrabold uppercase bg-teal-50 border border-teal-200 text-teal-800 px-1.5 py-0.2 rounded">
                                    Active ({daysRemaining}d left)
                                  </span>
                                )}
                              </div>
                              <p className="text-[9px] text-zinc-500 font-mono">
                                Exp: {new Date(mou.expirationDate).toISOString().substring(0,10)}
                              </p>
                            </div>

                            {/* Quick Action Column */}
                            <div className="col-span-12 lg:col-span-1 flex lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-1.5 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100" onClick={e => e.stopPropagation()}>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => openPDFInBrowser(mou.fileData)}
                                  title="Open PDF directly in browser standard window"
                                  className="p-1 px-2.5 bg-slate-100 hover:bg-[#004851]/10 rounded border border-gray-200 hover:border-[#004851]/30 text-slate-750 hover:text-[#004851] transition-all flex items-center gap-1 cursor-pointer text-[9px] font-mono font-bold uppercase"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span className="lg:hidden">Browser View</span>
                                </button>
                                
                                <button
                                  onClick={() => downloadPDF(mou.fileData, mou.uploadedFileName)}
                                  title="Download PDF archive"
                                  className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 rounded border border-gray-200 text-slate-705 transition-all flex items-center gap-1 cursor-pointer text-[9px] font-mono font-bold uppercase"
                                >
                                  <Download className="w-3 h-3" />
                                  <span className="lg:hidden">Download</span>
                                </button>
                              </div>

                              <div className="flex items-center gap-1 lg:mt-1.5">
                                {isAdmin && (
                                  <>
                                    <button
                                      onClick={() => handleEditClick(mou)}
                                      title="Edit MoU Details"
                                      className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-800 rounded border border-indigo-200 transition-all cursor-pointer"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteClick(mou.id)}
                                      title="Delete agreement from registry database"
                                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-[#e05252] rounded border border-rose-200 transition-all cursor-pointer shadow-3xs"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* SPLIT RENDER ONLY: DETAILED EXPLORER CARD (5 columns) */}
            {viewLayout === 'split' && (
              <div className="lg:col-span-5">
                {!selectedMoU ? (
                  <div className="bg-white border border-dashed border-gray-250 rounded-xl p-12 text-center text-slate-400 h-full flex flex-col justify-center items-center space-y-3 shadow-3xs">
                    <Handshake className="w-10 h-10 text-slate-300 stroke-1" />
                    <p className="font-bold text-xs text-slate-655">Agreement Explorer Panel</p>
                    <p className="text-[10px] text-slate-400 max-w-xs leading-relaxed">
                      Select any Memorandum of Understanding from the registry list on the left to review legal boundaries, operational regions, financial allocations, and download full physical documents in PDF format.
                    </p>
                  </div>
                ) : (
                  <div className="bg-white border border-gray-200 rounded-xl shadow-2xs divide-y divide-slate-100 transition-all text-xs text-left">
                    
                    {/* EXPLORER HEADER */}
                    <div className="p-4 bg-slate-50/60 space-y-2 rounded-t-xl">
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-[9px] font-bold font-mono uppercase bg-[#004851] text-white px-2 py-0.5 rounded">
                          Document Dossier
                        </span>
                        <button 
                          onClick={() => setSelectedMoU(null)}
                          className="p-1 text-slate-450 hover:text-slate-800 hover:bg-slate-200 rounded-full cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <h3 className="font-black text-sm text-[#002d33] leading-snug">
                        {selectedMoU.title}
                      </h3>
                      
                      <p className="text-[10px] font-mono text-zinc-550 font-semibold tracking-wider uppercase">
                        ID: {selectedMoU.id}
                      </p>
                    </div>

                    {/* DETAILS BODY */}
                    <div className="p-5 space-y-4 max-h-[500px] overflow-y-auto font-sans">
                      
                      {/* Section 1: Parties */}
                      <div className="space-y-2">
                        <h4 className="text-[9px] font-mono uppercase font-bold tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" /> High-Level Cooperators
                        </h4>
                        <div className="grid grid-cols-2 gap-3 text-slate-700">
                          <div className="bg-slate-50/80 p-2 rounded">
                            <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold">Primary Party:</span>
                            <span className="font-extrabold text-[#004851] text-[11px] block truncate">{selectedMoU.party1}</span>
                          </div>
                          <div className="bg-slate-50/80 p-2 rounded">
                            <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold">Secondary Party:</span>
                            <span className="font-extrabold text-indigo-700 text-[11px] block truncate">{selectedMoU.party2}</span>
                          </div>
                        </div>

                        {selectedMoU.authorizedSignatories && (
                          <div className="p-2 bg-slate-50 rounded">
                            <span className="text-[8.5px] font-mono uppercase text-slate-400 font-bold block">Authorized Signatories:</span>
                            <span className="font-bold text-gray-700">{selectedMoU.authorizedSignatories}</span>
                          </div>
                        )}
                      </div>

                      {/* Section 2: Temporal Boundaries */}
                      <div className="space-y-2">
                        <h4 className="text-[9px] font-mono uppercase font-bold tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" /> Timeline &amp; Expiry
                        </h4>
                        <div className="grid grid-cols-2 gap-3 text-slate-700">
                          <div className="bg-slate-50/80 p-2 rounded">
                            <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold">Effective Date:</span>
                            <span className="font-extrabold text-teal-800 text-[10.5px]">
                              {new Date(selectedMoU.effectiveDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                            </span>
                          </div>
                          <div className="bg-slate-50/80 p-2 rounded">
                            <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold">Expiry Date:</span>
                            <span className="font-extrabold text-rose-800 text-[10.5px]">
                              {new Date(selectedMoU.expirationDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                            </span>
                          </div>
                        </div>

                        {selectedMoU.terminationNoticePeriod && (
                          <div className="p-2 bg-slate-50 rounded">
                            <span className="text-[8.5px] font-mono uppercase text-slate-400 font-bold block">Notice of Termination Period:</span>
                            <span className="font-bold text-gray-700">{selectedMoU.terminationNoticePeriod}</span>
                          </div>
                        )}
                      </div>

                      {/* Section 3: Geographic Focus & Purpose */}
                      <div className="space-y-2">
                        <h4 className="text-[9px] font-mono uppercase font-bold tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5" /> Scope &amp; Purpose
                        </h4>
                        
                        <div className="space-y-2.5">
                          <div className="bg-slate-50 p-2.5 rounded">
                            <span className="text-[8.5px] font-mono uppercase text-slate-400 block font-bold mb-1">Executive Summary:</span>
                            <p className="text-zinc-700 leading-relaxed font-sans">{selectedMoU.summary}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-slate-50 p-2 rounded">
                              <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold">Geographic Focus:</span>
                              <span className="font-[#004851] font-bold text-emerald-800 text-[11px] block">{selectedMoU.region}</span>
                            </div>
                            {selectedMoU.beneficiaries && (
                              <div className="bg-slate-50 p-2 rounded">
                                <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold">Target Beneficiaries:</span>
                                <span className="font-bold text-indigo-700 text-[11px] block truncate">{selectedMoU.beneficiaries}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Section 4: Operational areas */}
                      <div className="space-y-2">
                        <h4 className="text-[9px] font-mono uppercase font-bold tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5" /> Operational Details
                        </h4>
                        <div className="bg-slate-50 p-2.5 rounded space-y-2">
                          <div>
                            <span className="text-[8.5px] font-mono uppercase text-slate-400 font-bold block">Key Cooperation Areas:</span>
                            <p className="text-zinc-700 leading-relaxed font-sans font-medium whitespace-pre-line">{selectedMoU.cooperationAreas}</p>
                          </div>
                          {selectedMoU.associatedProjects && (
                            <div>
                              <span className="text-[8.5px] font-mono uppercase text-slate-400 font-bold block">Associated Projects / Programs:</span>
                              <p className="text-zinc-700 leading-relaxed font-sans font-medium">{selectedMoU.associatedProjects}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Section 5: Legal & Financial Constraints */}
                      <div className="space-y-2">
                        <h4 className="text-[9px] font-mono uppercase font-bold tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                          <DollarSign className="w-3.5 h-3.5" /> Finance &amp; Intellectual Property
                        </h4>
                        <div className="bg-slate-50 p-2.5 rounded space-y-2">
                          <div>
                            <span className="text-[8.5px] font-mono uppercase text-slate-400 font-bold block">Financial Commitments &amp; Funding Status:</span>
                            <p className="text-zinc-700 font-bold font-sans">{selectedMoU.fundingStatus}</p>
                          </div>
                          {selectedMoU.ipBranding && (
                            <div>
                              <span className="text-[8.5px] font-mono uppercase text-slate-405 font-bold block">IP &amp; Branding Safeguards:</span>
                              <p className="text-zinc-750 font-sans leading-relaxed whitespace-pre-line">{selectedMoU.ipBranding}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Meta creation details */}
                      <div className="p-3 bg-slate-50/50 rounded-lg text-[9px] font-mono text-zinc-400 space-y-1 border border-slate-100">
                        <p>Registered By: <strong className="text-zinc-650">{selectedMoU.createdByUserName} ({selectedMoU.createdBy})</strong></p>
                        <p>Registered On: <strong className="text-zinc-650">{new Date(selectedMoU.createdAt).toUTCString()}</strong></p>
                      </div>

                    </div>

                    {/* FOOTER ACTIONS WITH DELETE FOR ADMINS, OPEN IN BROWSER, AND DOWNLOAD */}
                    <div className="p-4 bg-slate-50 flex flex-col gap-3 rounded-b-xl border-t border-slate-100">
                      <div className="flex items-center justify-between gap-2 overflow-hidden">
                        <div className="flex items-center gap-2 truncate">
                          <FileCheck className="w-5 h-5 text-[#f37021] shrink-0" />
                          <p className="text-[10px] text-zinc-500 font-medium truncate">
                            {selectedMoU.uploadedFileName} ({(selectedMoU.fileSize / 1024).toFixed(1)} KB)
                          </p>
                        </div>
                        
                        {isAdmin && (
                          <span className="text-[8px] font-bold font-mono py-0.5 px-2 rounded uppercase bg-rose-50 text-rose-700 border border-rose-100 shrink-0 select-none">
                            Admin authorized
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 text-right">
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(selectedMoU.id)}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 rounded font-bold font-mono text-[9px] uppercase tracking-wider transition-all cursor-pointer border border-rose-200 flex items-center gap-1 mr-auto shadow-2xs"
                            title="Permanently remove and delete this agreement from registry database"
                          >
                            <Trash2 className="w-3 h-3 text-rose-600 animate-pulse" />
                            <span>Delete MoU</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openPDFInBrowser(selectedMoU.fileData)}
                          className="px-3 py-1.5 bg-white hover:bg-slate-100 text-[#004851] rounded font-bold font-mono text-[9px] uppercase tracking-wider transition-all cursor-pointer border border-slate-250 flex items-center gap-1"
                          title="Open PDF directly in browser window"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open Browser</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadPDF(selectedMoU.fileData, selectedMoU.uploadedFileName)}
                          className="px-3 py-1.5 bg-[#004851] hover:bg-[#00363d] text-white rounded font-bold font-mono text-[9px] uppercase tracking-wider transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                          title="Download document as PDF file"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download PDF</span>
                        </button>
                      </div>
                    </div>

                  </div>
                )}
              </div>
            )}

            {/* FULL COMPREHENSIVE MODAL FOR DETAIL INSPECTIONS IN EXPANDED VIEW LAYOUT */}
            {viewLayout === 'comprehensive' && selectedMoU && (
              <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-xs animate-fade-in">
                <div className="bg-white rounded-xl border border-gray-300 shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col divide-y divide-slate-150 overflow-hidden text-left font-sans text-xs">
                  
                  {/* MODAL HEADER */}
                  <div className="p-4 bg-slate-50 flex justify-between items-start gap-4">
                    <div>
                      <span className="text-[9px] font-bold font-mono uppercase bg-[#004851] text-white px-2 py-0.5 rounded mr-2">
                        Strategic Partnership Dossier
                      </span>
                      <span className="text-[9px] font-mono text-zinc-400 font-bold">
                        REF: {selectedMoU.refNumber}
                      </span>
                      <h3 className="font-extrabold text-base text-[#002d33] mt-1 leading-snug">
                        {selectedMoU.title}
                      </h3>
                    </div>
                    <button
                      onClick={() => setSelectedMoU(null)}
                      className="p-1 text-slate-450 hover:text-slate-800 hover:bg-slate-200 rounded-full cursor-pointer shrink-0 transition-all"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* MODAL BODY */}
                  <div className="p-6 space-y-5 overflow-y-auto max-h-[60vh]">
                    {/* Section 1: Parties */}
                    <div className="space-y-2">
                      <h4 className="text-[9px] font-mono uppercase font-black tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" /> High-Level Cooperators
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700">
                        <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                          <span className="text-[8px] font-mono uppercase text-slate-455 block font-bold leading-none mb-1">Primary Party:</span>
                          <span className="font-black text-[#004851] text-[11px]">{selectedMoU.party1}</span>
                        </div>
                        <div className="bg-slate-50 p-2.5 rounded border border-slate-100">
                          <span className="text-[8px] font-mono uppercase text-slate-455 block font-bold leading-none mb-1">Secondary Party:</span>
                          <span className="font-black text-indigo-700 text-[11px]">{selectedMoU.party2}</span>
                        </div>
                      </div>

                      {selectedMoU.authorizedSignatories && (
                        <div className="p-2.5 bg-slate-50/60 rounded border border-slate-100">
                          <span className="text-[8.5px] font-mono uppercase text-slate-400 font-bold block">Authorized Signatories:</span>
                          <span className="font-bold text-gray-700">{selectedMoU.authorizedSignatories}</span>
                        </div>
                      )}
                    </div>

                    {/* Section 2: Temporal Boundaries */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <h4 className="text-[9px] font-mono uppercase font-black tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" /> Timeline &amp; Validity
                        </h4>
                        <div className="grid grid-cols-2 gap-2 text-slate-700">
                          <div className="bg-slate-50 p-2 rounded">
                            <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold mb-0.5">Effective Date:</span>
                            <span className="font-bold text-teal-800 block text-[10px]">
                              {new Date(selectedMoU.effectiveDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-2 rounded">
                            <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold mb-0.5">Expiry Date:</span>
                            <span className="font-bold text-rose-800 block text-[10px]">
                              {new Date(selectedMoU.expirationDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-[9px] font-mono uppercase font-black tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" /> Geographic &amp; Notice
                        </h4>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="bg-slate-50 p-2 rounded">
                            <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold mb-0.5">Notice Period:</span>
                            <span className="font-semibold text-slate-700 block text-[10px] truncate" title={selectedMoU.terminationNoticePeriod || 'None'}>
                              {selectedMoU.terminationNoticePeriod || 'None specified'}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-2 rounded">
                            <span className="text-[8px] font-mono uppercase text-slate-400 block font-bold mb-0.5">Zone/Region:</span>
                            <span className="font-bold text-emerald-800 block text-[10px] truncate">
                              {selectedMoU.region}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Scope Summary */}
                    <div className="space-y-2">
                      <h4 className="text-[9px] font-mono uppercase font-black tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5" /> Strategic Executive Summary
                      </h4>
                      <p className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-zinc-700 leading-relaxed font-sans">{selectedMoU.summary}</p>
                    </div>

                    {/* Section 4: Cooperation Details */}
                    <div className="space-y-2">
                      <h4 className="text-[9px] font-mono uppercase font-black tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5" /> Core Cooperation Fields
                      </h4>
                      <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100 space-y-2.5">
                        <div>
                          <span className="text-[8px] font-mono uppercase text-slate-455 block font-bold mb-0.5">Areas of Collaboration:</span>
                          <p className="text-zinc-700 font-medium font-sans leading-relaxed whitespace-pre-line">{selectedMoU.cooperationAreas}</p>
                        </div>
                        {selectedMoU.associatedProjects && (
                          <div>
                            <span className="text-[8px] font-mono uppercase text-slate-455 block font-bold mb-0.5">Associated Programs &amp; Projects:</span>
                            <p className="text-zinc-700 font-sans">{selectedMoU.associatedProjects}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Section 5: Legal & Financial */}
                    <div className="space-y-2">
                      <h4 className="text-[9px] font-mono uppercase font-black tracking-widest text-[#004851] border-b border-gray-100 pb-1 flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5" /> Financial Commitment &amp; IP Safeguards
                      </h4>
                      <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100 space-y-2.5">
                        <div>
                          <span className="text-[8px] font-mono uppercase text-slate-455 block font-bold mb-0.5">Funding / Budget Details:</span>
                          <p className="text-zinc-800 font-black font-sans text-[11px]">{selectedMoU.fundingStatus}</p>
                        </div>
                        {selectedMoU.ipBranding && (
                          <div>
                            <span className="text-[8px] font-mono uppercase text-slate-455 block font-bold mb-0.5">Intellectual Property Rights &amp; Branding:</span>
                            <p className="text-zinc-700 font-sans leading-relaxed whitespace-pre-line">{selectedMoU.ipBranding}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Meta creation details */}
                    <div className="p-3 bg-slate-50 rounded text-[9px] font-mono text-zinc-400 space-y-1 text-center border border-slate-100 uppercase">
                      <p>Dossier Registered By: <strong className="text-zinc-650">{selectedMoU.createdByUserName} ({selectedMoU.createdBy})</strong> • Registered On: <strong className="text-zinc-650">{new Date(selectedMoU.createdAt).toLocaleDateString()}</strong></p>
                    </div>
                  </div>

                  {/* MODAL FOOTER */}
                  <div className="p-4 bg-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <div className="flex items-center gap-2 text-zinc-550 max-w-sm">
                      <FileCheck className="w-5 h-5 text-[#f37021] shrink-0" />
                      <p className="text-[10px] font-mono truncate">
                        {selectedMoU.uploadedFileName} ({(selectedMoU.fileSize / 1024).toFixed(1)} KB)
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            const cid = selectedMoU.id;
                            setSelectedMoU(null);
                            handleDeleteClick(cid);
                          }}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 font-mono font-bold text-[9px] uppercase tracking-wider rounded border border-rose-250 flex items-center gap-1 cursor-pointer transition-all shadow-3xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                          <span>Delete MoU</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openPDFInBrowser(selectedMoU.fileData)}
                        className="px-3 py-1.5 bg-white hover:bg-slate-100 text-[#004851] font-mono font-bold text-[9px] uppercase tracking-wider rounded border border-slate-250 flex items-center gap-1 cursor-pointer transition-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Browser</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadPDF(selectedMoU.fileData, selectedMoU.uploadedFileName)}
                        className="px-3 py-1.5 bg-[#004851] hover:bg-[#00363d] text-white font-mono font-bold text-[9px] uppercase tracking-wider rounded flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download PDF</span>
                      </button>
                    </div>
                  </div>

                </div>
              </div>
            )}
          </>
        )}

        {/* ======================= UPLOAD/EDIT TAB ======================= */}
        {activeSubTab === 'upload' && isAdmin && (
          <div className="col-span-12">
            <form onSubmit={handleFormSubmit} className="bg-white border border-gray-200 rounded-xl shadow-xs divide-y divide-slate-100 p-6 text-left">
              
              <div className="pb-4">
                <h3 className="font-extrabold text-sm text-[#004851] uppercase tracking-wider font-mono">
                  {editingMoUId ? 'Update MoU Agreement details' : 'Register New Memorandhum of Understanding (MoU)'}
                </h3>
                <p className="text-[10px] text-zinc-400 mt-1">
                  Complete the segmented partnership framework below to accurately catalog strategic operational collaborations for iDE Bangladesh.
                </p>
              </div>

              {/* SECTION GRID FORM */}
              <div className="py-6 space-y-6">
                
                {/* PART 1: Document Metadata */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-mono uppercase font-black tracking-widest text-[#f37021] flex items-center gap-1.5 border-b border-gray-100 pb-1.5">
                    <span className="bg-[#f37021]/10 px-1.5 py-0.5 rounded">01</span>
                    Document Identification Metadata
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-700 block">
                        Document Title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., Strategic Alliance for Rural Agricultural Expansion"
                        className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-700 block">
                        Document Reference Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={refNumber}
                        onChange={(e) => setRefNumber(e.target.value)}
                        placeholder="e.g., iDE-BD/MoU/2026/089"
                        className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-700 block">
                        Primary Organization/Party 1 <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={party1}
                        onChange={(e) => setParty1(e.target.value)}
                        placeholder="e.g., iDE Bangladesh"
                        className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-700 block">
                        Secondary Organization/Party 2 <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={party2}
                        onChange={(e) => setParty2(e.target.value)}
                        placeholder="e.g., Ministry of Agriculture, Bangladesh Council"
                        className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>

                    <div className="space-y-1 md:col-span-2">
                      <label className="text-[10.5px] font-bold text-gray-500 block">
                        Authorized Signatories <span className="text-slate-400 font-mono text-[9px]">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={authorizedSignatories}
                        onChange={(e) => setAuthorizedSignatories(e.target.value)}
                        placeholder="e.g., Tarik Aziz (Director PMU), Sameer Karki (Country Rep)"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* PART 2: Timeline & Validity */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-mono uppercase font-black tracking-widest text-[#f37021] flex items-center gap-1.5 border-b border-gray-100 pb-1.5">
                    <span className="bg-[#f37021]/10 px-1.5 py-0.5 rounded">02</span>
                    Framework Timeline &amp; Legal Validity
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-700 block">
                        Effective Date <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={effectiveDate}
                        onChange={(e) => setEffectiveDate(e.target.value)}
                        className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-700 block">
                        Expiration Date <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={expirationDate}
                        onChange={(e) => setExpirationDate(e.target.value)}
                        className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-400 block">
                        Termination Notice Period <span className="text-slate-400 font-mono text-[9px]">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={terminationNoticePeriod}
                        onChange={(e) => setTerminationNoticePeriod(e.target.value)}
                        placeholder="e.g., 60 Days prior written notice"
                        className="w-full px-3 py-1.5 border border-slate-201 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* PART 3: Scope & Purpose */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-mono uppercase font-black tracking-widest text-[#f37021] flex items-center gap-1.5 border-b border-gray-100 pb-1.5">
                    <span className="bg-[#f37021]/10 px-1.5 py-0.5 rounded">03</span>
                    Strategic Scope &amp; Target beneficiaries
                  </h4>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-700 block">
                        Executive Summary / Purpose <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                        placeholder="Provide a clear, brief abstract of why this partnership is established..."
                        className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden font-sans"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10.5px] font-bold text-gray-700 block">
                          Geographic Focus / Region <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                          placeholder="e.g., Khulna division, Cox's Bazar region, Nationwide"
                          className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10.5px] font-bold text-gray-400 block">
                          Target Audience / Beneficiaries <span className="text-slate-400 font-mono text-[9px]">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          value={beneficiaries}
                          onChange={(e) => setBeneficiaries(e.target.value)}
                          placeholder="e.g., extreme smallholder farmers, local agro-enterprises"
                          className="w-full px-3 py-1.5 border border-slate-200 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* PART 4: Operational Details */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-mono uppercase font-black tracking-widest text-[#f37021] flex items-center gap-1.5 border-b border-gray-100 pb-1.5">
                    <span className="bg-[#f37021]/10 px-1.5 py-0.5 rounded">04</span>
                    Operational Framework &amp; Core Activities
                  </h4>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-700 block">
                        Key Areas of Cooperation <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        required
                        rows={2}
                        value={cooperationAreas}
                        onChange={(e) => setCooperationAreas(e.target.value)}
                        placeholder="List specific operational realms, task allocations, technologies shared..."
                        className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden font-sans"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-400 block">
                        Associated Projects / Programs <span className="text-slate-400 font-mono text-[9px]">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={associatedProjects}
                        onChange={(e) => setAssociatedProjects(e.target.value)}
                        placeholder="e.g., Suchana project, Climate Smart Agro services"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* PART 5: Legal & Financial Clauses */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-mono uppercase font-black tracking-widest text-[#f37021] flex items-center gap-1.5 border-b border-gray-100 pb-1.5">
                    <span className="bg-[#f37021]/10 px-1.5 py-0.5 rounded">05</span>
                    Legal &amp; Financial Declarations
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-700 block">
                        Financial Commitments / Funding Status <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={fundingStatus}
                        onChange={(e) => setFundingStatus(e.target.value)}
                        placeholder="e.g., Non-funded. Strategic project sharing. Or Attached Budget $45,000"
                        className="w-full px-3 py-1.5 border border-slate-250 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden font-sans font-bold text-[#004851]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10.5px] font-bold text-gray-400 block">
                        Intellectual Property &amp; Branding Safeguards <span className="text-slate-400 font-mono text-[9px]">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={ipBranding}
                        onChange={(e) => setIpBranding(e.target.value)}
                        placeholder="e.g., Mutual prior consent before using brand marks/logos"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded focus:ring-1 focus:ring-[#004851] text-xs outline-hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* PART 6: FILE UPLOADS (PDF Limit 4MB) */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-mono uppercase font-black tracking-widest text-[#f37021] flex items-center gap-1.5 border-b border-gray-100 pb-1.5">
                    <span className="bg-[#f37021]/10 px-1.5 py-0.5 rounded">06</span>
                    Upload Physical MoU Document (PDF Format) <span className="text-rose-500">*</span>
                  </h4>

                  {/* Drag and drop panel wrapper */}
                  <div
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                      dragActive 
                        ? 'border-[#f37021] bg-orange-50' 
                        : 'border-slate-300 hover:border-[#004851]/80 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileInputChange}
                      accept="application/pdf"
                      className="hidden"
                    />

                    <div className="flex flex-col items-center justify-center space-y-2">
                      <UploadCloud className="w-10 h-10 text-slate-400 stroke-1" />
                      <p className="text-xs font-bold text-slate-750">
                        Drag &amp; drop MoU PDF here or <span className="text-[#004851] underline">browse local files</span>
                      </p>
                      <p className="text-[9.5px] text-zinc-550 font-mono">
                        Supports: PDF documents up to 4MB max file size.
                      </p>
                    </div>
                  </div>

                  {fileError && (
                    <div className="text-[10px] text-rose-600 font-bold font-mono">
                      {fileError}
                    </div>
                  )}

                  {selectedFile ? (
                    <div className="bg-slate-50 border border-slate-200 rounded p-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="w-5 h-5 text-red-650 shrink-0" />
                        <span className="font-extrabold text-slate-800 truncate">{selectedFile.name}</span>
                        <span className="text-[10px] text-zinc-400">({(selectedFile.size / 1024).toFixed(1)} KB)</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                          setFileBase64('');
                          setFileSize(0);
                        }}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : editingMoUId ? (
                    <div className="bg-emerald-50/50 border border-emerald-200 rounded p-3 text-xs flex items-center justify-between">
                      <div className="flex items-center gap-2 text-emerald-800 font-medium">
                        <FileCheck className="w-5 h-5 shrink-0" />
                        <span>Retaining previously uploaded document: <strong>{title.replace(/\s+/g, '_')}_MoU.pdf</strong></span>
                      </div>
                      <span className="text-[10px] font-semibold text-emerald-700 uppercase font-mono">Active Document</span>
                    </div>
                  ) : null}
                </div>

              </div>

              {/* ACTION FOOTER */}
              <div className="pt-5 flex items-center justify-end gap-3 rounded-b-xl border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTab('directory');
                    resetForm();
                  }}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-650 border border-slate-250 rounded font-bold font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Cancel &amp; Go Back
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-[#004851] hover:bg-[#00363d] text-white rounded font-bold font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  {submitting ? (
                    <>
                      <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white shrink-0"></div>
                      <span>Submitting Payload...</span>
                    </>
                  ) : (
                    <>
                      <span>{editingMoUId ? 'Update MoU Agreement' : 'Register MoU with iDE'}</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        )}

      </div>
    </div>
  );
}
