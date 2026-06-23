import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  UploadCloud, 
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
  ExternalLink,
  ArrowUpDown,
  BookOpen,
  Award,
  BookMarked,
  ShieldCheck,
  Clock,
  Stamp
} from 'lucide-react';
import { SLA, User } from '../types';

interface SLAManagementProps {
  currentUser: User;
  isSuperAdmin: boolean;
  onRefreshNotifications?: () => void;
}

export default function SLAManagement({ currentUser, isSuperAdmin, onRefreshNotifications }: SLAManagementProps) {
  const [slas, setSLAs] = useState<SLA[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Check permissions: by default blocked if slaRole is 'none'
  const slaRole = currentUser.slaRole || 'none';
  const hasAccess = currentUser.role === 'admin' || isSuperAdmin || slaRole === 'admin' || slaRole === 'user';
  const isAdmin = currentUser.role === 'admin' || isSuperAdmin || slaRole === 'admin';

  // Tabs: directory or upload
  const [activeSubTab, setActiveSubTab] = useState<'directory' | 'upload'>('directory');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [agreementTypeFilter, setAgreementTypeFilter] = useState('all');
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState('all');
  const [validityFilter, setValidityFilter] = useState('all'); // all, active, expiring_soon, expired
  const [complianceStampFilter, setComplianceStampFilter] = useState('all'); // all, stamped, unstamped

  // Sorting
  const [sortBy, setSortBy] = useState<string>('newest');

  // View Layout
  const [viewLayout, setViewLayout] = useState<'split' | 'comprehensive'>('comprehensive');

  // SAFE IN-APP PDF PREVIEW VIEWPORT
  const [pdfViewUrl, setPdfViewUrl] = useState<string | null>(null);

  // Preview SLA
  const [selectedSLA, setSelectedSLA] = useState<SLA | null>(null);

  // Form Fields
  const [isAutoContractId, setIsAutoContractId] = useState(true);
  const [contractId, setContractId] = useState('');
  const [agreementType, setAgreementType] = useState('Service Level Agreement (SLA)');
  const [serviceCategory, setServiceCategory] = useState('');
  const [parentAgreementId, setParentAgreementId] = useState('');

  const [docTitle, setDocTitle] = useState('');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const [firstPartyName, setFirstPartyName] = useState('International Development Enterprises (iDE)');
  const [secondPartyName, setSecondPartyName] = useState('');

  const [stampSerialNumber, setStampSerialNumber] = useState('');

  // File Upload
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileBase64, setFileBase64] = useState<string>('');
  const [fileSize, setFileSize] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Drag and drop state
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Editing state
  const [editingSLAId, setEditingSLAId] = useState<string | null>(null);

  const fetchSLAs = async () => {
    if (!hasAccess) return;
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('shq_token');
      const response = await fetch('/api/slas', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setSLAs(data);
      } else {
        const errJson = await response.json().catch(() => ({}));
        setError(errJson.error || 'Failed to retrieve SLA list.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred while fetching SLAs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSLAs();
  }, [currentUser]);

  // SLA Validity status computer
  const getSLAValidityStatus = (expiryDateStr: string) => {
    if (!expiryDateStr) return { status: 'Active', color: 'bg-emerald-50 text-emerald-800 border-emerald-250', code: 'active' };
    const today = new Date();
    today.setHours(0,0,0,0);
    const expiry = new Date(expiryDateStr);
    if (isNaN(expiry.getTime())) {
      return { status: 'Active', color: 'bg-emerald-50 text-emerald-800 border-emerald-250', code: 'active' };
    }
    expiry.setHours(0,0,0,0);
    if (expiry.getTime() < today.getTime()) {
      return { status: 'Expired', color: 'bg-rose-50 text-rose-800 border-rose-250', code: 'expired' };
    }
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 30) {
      return { status: 'Expiring Soon', color: 'bg-amber-50 text-amber-800 border-amber-250', code: 'expiring_soon' };
    }
    return { status: 'Active', color: 'bg-emerald-50 text-emerald-800 border-emerald-250', code: 'active' };
  };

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
    if (file.type !== 'application/pdf') {
      setFileError('File type must be a valid PDF format document.');
      setSelectedFile(null);
      setFileBase64('');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setFileError('SLA upload restricted to 8MB max file size.');
      setSelectedFile(null);
      setFileBase64('');
      return;
    }

    setSelectedFile(file);
    setFileSize(file.size);
    if (!docTitle) {
      setDocTitle(file.name);
    }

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
        link.download = fileName || 'SLA_Document.pdf';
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
      link.download = fileName || 'SLA_Document.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e: any) {
      alert('Fail to extract binary file. Base64 decoding error: ' + e.message);
    }
  };

  const openPDFInBrowser = (fileData: string) => {
    try {
      if (fileData.startsWith('/uploads/')) {
        setPdfViewUrl(fileData);
        return;
      }
      const base64Clean = fileData.split(',')[1] || fileData;
      const dataUrl = fileData.startsWith('data:') 
        ? fileData 
        : `data:application/pdf;base64,${base64Clean}`;
      setPdfViewUrl(dataUrl);
    } catch (e: any) {
      alert('Failed to render PDF: ' + e.message);
    }
  };

  const resetForm = () => {
    setContractId('');
    setIsAutoContractId(true);
    setAgreementType('Service Level Agreement (SLA)');
    setServiceCategory('');
    setParentAgreementId('');
    setDocTitle('');
    setEffectiveDate('');
    setExpiryDate('');
    setFirstPartyName('International Development Enterprises (iDE)');
    setSecondPartyName('');
    setStampSerialNumber('');
    setSelectedFile(null);
    setFileBase64('');
    setFileSize(0);
    setEditingSLAId(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (
      (!isAutoContractId && !contractId.trim()) ||
      !agreementType.trim() ||
      !serviceCategory.trim() ||
      !docTitle.trim() ||
      !effectiveDate ||
      !expiryDate ||
      !firstPartyName.trim() ||
      !secondPartyName.trim()
    ) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    if (!editingSLAId && !fileBase64) {
      setError('Please drag & drop or upload a valid PDF contract copy.');
      return;
    }

    setSubmitting(true);

    const payload = {
      contract_id: isAutoContractId ? '' : contractId.trim(),
      classification: {
        agreement_type: agreementType,
        service_category: serviceCategory,
        parent_agreement_id: parentAgreementId || undefined
      },
      document_details: {
        title: docTitle,
        effective_date: effectiveDate,
        expiry_date: expiryDate
      },
      parties: {
        first_party: {
          name: firstPartyName
        },
        second_party: {
          name: secondPartyName
        }
      },
      legal_compliance: {
        stamp_serial_number: stampSerialNumber
      },
      uploadedFileName: selectedFile?.name || docTitle,
      fileSize: fileSize,
      fileData: fileBase64,
      contentType: 'application/pdf'
    };

    try {
      const token = localStorage.getItem('shq_token');
      const url = editingSLAId ? `/api/slas/${editingSLAId}` : '/api/slas';
      const method = editingSLAId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setSuccess(editingSLAId ? 'SLA Agreement was modified successfully.' : 'New SLA document archived into the official iDE registry.');
        resetForm();
        setActiveSubTab('directory');
        fetchSLAs();
        if (onRefreshNotifications) {
          onRefreshNotifications();
        }
      } else {
        const errJson = await response.json().catch(() => ({}));
        setError(errJson.error || 'Operation failed. Please verify submitted schema.');
      }
    } catch (err: any) {
      setError(err.message || 'Server error occurred during transmission.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (sla: SLA) => {
    setEditingSLAId(sla.id);
    setContractId(sla.contract_id);
    setIsAutoContractId(false);
    setAgreementType(sla.classification.agreement_type);
    setServiceCategory(sla.classification.service_category);
    setParentAgreementId(sla.classification.parent_agreement_id || '');
    setDocTitle(sla.document_details.title);
    setEffectiveDate(sla.document_details.effective_date);
    setExpiryDate(sla.document_details.expiry_date || '');
    setFirstPartyName(sla.parties.first_party.name);
    setSecondPartyName(sla.parties.second_party.name);
    setStampSerialNumber(sla.legal_compliance.stamp_serial_number);
    
    // We do not force upload files for edit unless they choose to replace
    setSelectedFile(null);
    setFileBase64('');
    setFileSize(sla.fileSize);

    setActiveSubTab('upload');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteClick = async (id: string) => {
    if (!window.confirm('Are you absolutely sure you want to permanently delete this SLA document from the central registry? All local binary paths will be purged.')) {
      return;
    }

    try {
      const token = localStorage.getItem('shq_token');
      const response = await fetch(`/api/slas/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setSuccess('SLA registry record has been permanently deleted.');
        if (selectedSLA?.id === id) {
          setSelectedSLA(null);
        }
        fetchSLAs();
        if (onRefreshNotifications) {
          onRefreshNotifications();
        }
      } else {
        const errJson = await response.json().catch(() => ({}));
        setError(errJson.error || 'Failed to delete SLA record.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred while deleting record.');
    }
  };

  // Filter logic
  const filteredSLAs = slas.filter(s => {
    const sQuery = searchQuery.toLowerCase();
    const matchesSearch = 
      s.contract_id.toLowerCase().includes(sQuery) ||
      s.document_details.title.toLowerCase().includes(sQuery) ||
      s.classification.agreement_type.toLowerCase().includes(sQuery) ||
      s.classification.service_category.toLowerCase().includes(sQuery) ||
      s.parties.first_party.name.toLowerCase().includes(sQuery) ||
      s.parties.second_party.name.toLowerCase().includes(sQuery);

    const matchesType = agreementTypeFilter === 'all' || s.classification.agreement_type === agreementTypeFilter;
    const matchesCategory = serviceCategoryFilter === 'all' || s.classification.service_category === serviceCategoryFilter;
    
    let matchesCompliance = true;
    if (complianceStampFilter === 'stamped') {
      matchesCompliance = !!s.legal_compliance.stamp_serial_number;
    } else if (complianceStampFilter === 'unstamped') {
      matchesCompliance = !s.legal_compliance.stamp_serial_number;
    }

    let matchesValidity = true;
    const valState = getSLAValidityStatus(s.document_details.expiry_date).code;
    if (validityFilter !== 'all') {
      matchesValidity = valState === validityFilter;
    }

    return matchesSearch && matchesType && matchesCategory && matchesCompliance && matchesValidity;
  });

  // Sort logic
  const sortedSLAs = [...filteredSLAs].sort((a, b) => {
    if (sortBy === 'newest') {
      return b.contract_id.localeCompare(a.contract_id);
    } else if (sortBy === 'oldest') {
      return a.contract_id.localeCompare(b.contract_id);
    } else if (sortBy === 'expiry_near') {
      const dateA = a.document_details.expiry_date ? new Date(a.document_details.expiry_date).getTime() : Infinity;
      const dateB = b.document_details.expiry_date ? new Date(b.document_details.expiry_date).getTime() : Infinity;
      return dateA - dateB;
    }
    return 0;
  });

  // Extract unique filters
  const uniqueTypes = Array.from(new Set(slas.map(s => s.classification.agreement_type).filter(Boolean)));
  const uniqueCategories = Array.from(new Set(slas.map(s => s.classification.service_category).filter(Boolean)));

  // Live Statistics Indicators (Mou dashboard like style)
  const statsTotalCount = slas.length;
  const statsActiveCount = slas.filter(s => getSLAValidityStatus(s.document_details.expiry_date).code === 'active').length;
  const statsExpiringCount = slas.filter(s => getSLAValidityStatus(s.document_details.expiry_date).code === 'expiring_soon').length;
  const statsExpiredCount = slas.filter(s => getSLAValidityStatus(s.document_details.expiry_date).code === 'expired').length;
  const statsStampedCount = slas.filter(s => !!s.legal_compliance.stamp_serial_number).length;
  const statsUnstampedCount = slas.filter(s => !s.legal_compliance.stamp_serial_number).length;

  if (!hasAccess) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center shadow-3xs max-w-lg mx-auto my-12 space-y-4">
        <ShieldCheck className="w-16 h-16 text-rose-500 mx-auto" />
        <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight font-mono">Access Denied &amp; Locked</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Your account is currently blocked by default from accessing the SLA &amp; Central Agreements Registry. 
          Please contact an authorized application Super Admin to update your security credentials in the Staff Directory.
        </p>
      </div>
    );
  }

  return (
    <div className="sla-management-container space-y-6 text-slate-800 animate-fade-in pb-16">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-[#004851]/10 via-[#004851]/5 to-transparent p-5 rounded-2xl border border-gray-200/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-[#004851]/10 text-[#004851] rounded-lg">
              <ShieldCheck className="w-5 h-5 text-[#f37021]" />
            </span>
            <h1 className="text-xl font-extrabold text-[#002d33] tracking-tight font-sans">
              SLA &amp; Agreements Registry
            </h1>
          </div>
          <p className="text-[11px] text-zinc-500 mt-1.5 font-medium leading-relaxed">
            Corporate central repository for service criteria, official validity tracking, automatic ID archiving, and virtual document audits.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveSubTab('directory');
              setSelectedSLA(null);
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'directory'
                ? 'bg-[#004851] text-white shadow-sm'
                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            SLA Directory
          </button>
          
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setActiveSubTab('upload');
              }}
              className={`px-4 py-2 text-xs font-bold rounded-lg uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
                activeSubTab === 'upload'
                  ? 'bg-[#f37021] text-white shadow-sm'
                  : 'bg-white hover:bg-[#f37021]/5 text-[#f37021] border border-[#f37021]/30'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              {editingSLAId ? 'Modify Record' : 'Registry SLA'}
            </button>
          )}
        </div>
      </div>

      {/* SUCCESS & ERROR MESSAGE TOASTS */}
      {success && (
        <div className="p-3 bg-teal-50 border border-teal-300 text-teal-800 rounded-lg text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
          <span>{success}</span>
          <button onClick={() => setSuccess(null)} className="ml-auto hover:text-teal-950 font-sans cursor-pointer">×</button>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-300 text-rose-800 rounded-lg text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto hover:text-rose-950 font-sans cursor-pointer">×</button>
        </div>
      )}

      {/* LIVE STATISTICS DASHBOARD */}
      {activeSubTab === 'directory' && (
        <div className="bg-white rounded-xl border border-gray-200/80 p-5 shadow-3xs space-y-4 text-xs select-none">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-gray-100 pb-3">
            <div>
              <h3 className="text-[11px] font-extrabold uppercase text-[#004851] tracking-wider font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#f37021] animate-pulse"></span>
                ACTIVE MONITORING: SLA STATS &amp; VALIDITY SPECS
              </h3>
              <p className="text-[10px] text-zinc-500 font-medium">
                Click any metric card below to filter the directory records by their current status or stamp compliance.
              </p>
            </div>
            {(agreementTypeFilter !== 'all' || serviceCategoryFilter !== 'all' || validityFilter !== 'all' || complianceStampFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setAgreementTypeFilter('all');
                  setServiceCategoryFilter('all');
                  setValidityFilter('all');
                  setComplianceStampFilter('all');
                }}
                className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[9px] font-black font-mono uppercase tracking-wider rounded border border-rose-200 transition-all cursor-pointer flex items-center gap-1"
              >
                Clear Current Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            {/* TOTAL */}
            <button
              type="button"
              onClick={() => {
                setValidityFilter('all');
                setComplianceStampFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all text-left flex flex-col justify-between min-h-[92px] relative group cursor-pointer ${
                validityFilter === 'all' && complianceStampFilter === 'all'
                  ? 'bg-slate-50 border-[#004851] ring-2 ring-[#004851]/10 shadow-3xs'
                  : 'bg-white border-gray-200 hover:border-[#004851]/40'
              }`}
            >
              <div className="flex justify-between items-start w-full">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500">Total SLA Files</span>
                <div className="p-1 rounded bg-slate-150 text-[#004851]">
                  <FileText className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-xl font-black tracking-tight font-mono text-slate-900 block leading-none">
                  {statsTotalCount}
                </span>
                <span className="text-[9px] text-slate-400 mt-1 font-semibold block leading-none">
                  All Archived Records
                </span>
              </div>
            </button>

            {/* ACTIVE */}
            <button
              type="button"
              onClick={() => {
                setValidityFilter('active');
                setComplianceStampFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all text-left flex flex-col justify-between min-h-[92px] relative group cursor-pointer ${
                validityFilter === 'active'
                  ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/10 shadow-3xs'
                  : 'bg-white border-gray-200 hover:border-emerald-500/40'
              }`}
            >
              <div className="flex justify-between items-start w-full">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-800">Active</span>
                <div className="p-1 rounded bg-emerald-500/10 text-emerald-600">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-xl font-black tracking-tight font-mono text-emerald-900 block leading-none">
                  {statsActiveCount}
                </span>
                <span className="text-[9px] text-emerald-600 mt-1 font-semibold block leading-none flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Valid and Current
                </span>
              </div>
            </button>

            {/* EXPIRING SOON */}
            <button
              type="button"
              onClick={() => {
                setValidityFilter('expiring_soon');
                setComplianceStampFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all text-left flex flex-col justify-between min-h-[92px] relative group cursor-pointer ${
                validityFilter === 'expiring_soon'
                  ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/10 shadow-3xs'
                  : 'bg-white border-gray-200 hover:border-amber-500/40'
              }`}
            >
              <div className="flex justify-between items-start w-full">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-amber-800">Expiring Soon</span>
                <div className="p-1 rounded bg-amber-500/10 text-amber-600">
                  <Clock className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-xl font-black tracking-tight font-mono text-amber-900 block leading-none">
                  {statsExpiringCount}
                </span>
                <span className="text-[9px] text-amber-600 mt-1 font-semibold block leading-none flex items-center gap-1">
                  Expirations within 30 days
                </span>
              </div>
            </button>

            {/* EXPIRED */}
            <button
              type="button"
              onClick={() => {
                setValidityFilter('expired');
                setComplianceStampFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all text-left flex flex-col justify-between min-h-[92px] relative group cursor-pointer ${
                validityFilter === 'expired'
                  ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-500/10 shadow-3xs'
                  : 'bg-white border-gray-200 hover:border-rose-500/40'
              }`}
            >
              <div className="flex justify-between items-start w-full">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-rose-850">Expired</span>
                <div className="p-1 rounded bg-rose-500/10 text-rose-600">
                  <X className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-xl font-black tracking-tight font-mono text-rose-900 block leading-none">
                  {statsExpiredCount}
                </span>
                <span className="text-[9px] text-rose-600 mt-1 font-semibold block leading-none">
                  Requires renewal
                </span>
              </div>
            </button>

            {/* STAMP COMPLIANT */}
            <button
              type="button"
              onClick={() => {
                setComplianceStampFilter('stamped');
                setValidityFilter('all');
              }}
              className={`p-3.5 rounded-xl border transition-all text-left flex flex-col justify-between min-h-[92px] relative group cursor-pointer ${
                complianceStampFilter === 'stamped'
                  ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-500/10 shadow-3xs'
                  : 'bg-white border-gray-200 hover:border-purple-500/40'
              }`}
            >
              <div className="flex justify-between items-start w-full">
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-purple-800">Stamped Contracts</span>
                <div className="p-1 rounded bg-purple-500/10 text-purple-600">
                  <Award className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-1">
                <span className="text-xl font-black tracking-tight font-mono text-purple-900 block leading-none">
                  {statsStampedCount}
                </span>
                <span className="text-[9px] text-purple-600 mt-1 font-semibold block leading-none flex items-center gap-1">
                  Official Stamps attached
                </span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: LIST OR DETAIL FORM */}
        <div className={activeSubTab === 'directory' ? (viewLayout === 'split' ? 'col-span-12 lg:col-span-7 space-y-4' : 'col-span-12 space-y-4') : 'col-span-12 space-y-4'}>
          {activeSubTab === 'directory' ? (
            <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-3xs space-y-5">
              
              {/* FILTERS & SEARCH MODULE */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search SLA ID, title, category, contracting entity..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#004851] bg-slate-50/50"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 text-xs font-mono cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-xs text-slate-700 focus:ring-1 focus:ring-[#004851] bg-white cursor-pointer"
                  >
                    <option value="newest">Sort: Contract ID (Desc)</option>
                    <option value="oldest">Sort: Contract ID (Asc)</option>
                    <option value="expiry_near">Sort: Imminent Expiry First</option>
                  </select>

                  <div className="inline-flex rounded border border-slate-200 p-0.5 bg-slate-100 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setViewLayout('split')}
                      className={`px-3 py-1.5 rounded-[4px] text-[8.5px] font-bold font-mono uppercase transition-all tracking-wider cursor-pointer ${
                        viewLayout === 'split'
                          ? 'bg-[#004851] text-white shadow-3xs'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      Split Pane
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewLayout('comprehensive')}
                      className={`px-3 py-1.5 rounded-[4px] text-[8.5px] font-bold font-mono uppercase transition-all tracking-wider cursor-pointer ${
                        viewLayout === 'comprehensive'
                          ? 'bg-[#004851] text-white shadow-3xs'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      Full List
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded-lg border border-gray-150 text-[11px]">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 font-mono">Agreement Type</label>
                    <select
                      value={agreementTypeFilter}
                      onChange={e => setAgreementTypeFilter(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs text-slate-700 focus:outline-none"
                    >
                      <option value="all">All Types</option>
                      {uniqueTypes.map((t, idx) => (
                        <option key={idx} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 font-mono">Service Category</label>
                    <select
                      value={serviceCategoryFilter}
                      onChange={e => setServiceCategoryFilter(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs text-slate-700 focus:outline-none"
                    >
                      <option value="all">All Categories</option>
                      {uniqueCategories.map((c, idx) => (
                        <option key={idx} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 font-mono">Validity Status</label>
                    <select
                      value={validityFilter}
                      onChange={e => setValidityFilter(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs text-slate-700 focus:outline-none"
                    >
                      <option value="all">All Validities</option>
                      <option value="active">Active Agreements</option>
                      <option value="expiring_soon">Expiring (30 days)</option>
                      <option value="expired">Expired Agreements</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 font-mono">Duty Stamp Status</label>
                    <select
                      value={complianceStampFilter}
                      onChange={e => setComplianceStampFilter(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs text-slate-700 focus:outline-none"
                    >
                      <option value="all">All Compliance Statuses</option>
                      <option value="stamped">Stamped Contracts</option>
                      <option value="unstamped">Unstamped Contracts</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* DIRECTORY TABLE STYLE */}
              {loading ? (
                <div className="py-20 text-center text-slate-400 font-mono text-xs">
                  <div className="w-6 h-6 border-2 border-[#004851] border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                  Querying official registry database...
                </div>
              ) : sortedSLAs.length === 0 ? (
                <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 select-none text-slate-400 text-xs">
                  <FileText className="w-10 h-10 mx-auto opacity-30 text-[#004851] mb-2" />
                  <p className="font-extrabold text-[#002d33]">No SLA Document matched active filters.</p>
                  <p className="text-[10px] text-slate-40
                  0 mt-1">Refine your query filters or register a new SLA utilizing the button above.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Table headers */}
                  <div className="bg-slate-100 text-[#004851] font-mono text-[9px] font-extrabold uppercase px-4 py-2.5 rounded border border-slate-200 grid grid-cols-12 gap-2 text-left hidden md:grid select-none">
                    <div className="col-span-4 select-none">Agreement / Contract ID</div>
                    <div className="col-span-3 select-none">Contracting Parties</div>
                    <div className="col-span-3 select-none">Category &amp; Effective Dates</div>
                    <div className="col-span-2 text-right select-none">Actions</div>
                  </div>

                  {/* Rows */}
                  <div className="space-y-2 max-h-[700px] overflow-y-auto pr-1">
                    {sortedSLAs.map(sla => {
                      const isCurrent = selectedSLA?.id === sla.id;
                      const hasStamp = !!sla.legal_compliance.stamp_serial_number;
                      const validity = getSLAValidityStatus(sla.document_details.expiry_date);

                      return (
                        <div
                          key={sla.id}
                          onClick={() => setSelectedSLA(sla)}
                          className={`p-3 bg-white border rounded-xl text-left transition-all hover:bg-slate-50 p-3.5 cursor-pointer relative group ${
                            isCurrent 
                              ? 'border-[#004851] bg-[#004851]/5 ring-1 ring-[#004851]' 
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                            
                            {/* CONTRACT DETAILS */}
                            <div className="col-span-12 md:col-span-4 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[9px] font-mono font-extrabold uppercase bg-slate-100 border border-slate-200 text-slate-800 px-1.5 py-0.5 rounded leading-none shrink-0 font-mono">
                                  {sla.contract_id}
                                </span>
                                <span className="text-[8px] font-mono bg-[#f37021]/10 text-[#f37021] font-black uppercase px-1 py-0.5 rounded leading-none shrink-0 font-mono">
                                  {sla.classification.agreement_type}
                                </span>
                              </div>
                              <h4 className="font-extrabold text-[12px] text-[#002d33] group-hover:text-[#004851] transition-all leading-tight mt-1">
                                {sla.document_details.title}
                              </h4>
                              {hasStamp ? (
                                <p className="text-[8.5px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1 py-0.5 rounded w-max flex items-center gap-1">
                                  <Award className="w-2.5 h-2.5 text-[#f37021]" />
                                  Stamped: {sla.legal_compliance.stamp_serial_number}
                                </p>
                              ) : (
                                <p className="text-[8px] font-mono text-zinc-400 font-bold uppercase">
                                  No Stamp attached
                                </p>
                              )}
                            </div>

                            {/* PARTIES */}
                            <div className="col-span-12 md:col-span-3 space-y-0.5">
                              <div className="text-[9.5px] font-bold text-slate-800">
                                {sla.parties.first_party.name}
                              </div>
                              <div className="text-[9.5px] text-slate-400 font-mono italic">vs</div>
                              <div className="text-[9.5px] font-extrabold text-indigo-800">
                                {sla.parties.second_party.name}
                              </div>
                            </div>

                            {/* DATES & EXPIRY */}
                            <div className="col-span-12 md:col-span-3 space-y-1">
                              <p className="text-[10.5px] font-bold text-[#004851] truncate">
                                {sla.classification.service_category}
                              </p>
                              <div className="text-[9px] text-[#002d33] font-mono space-y-0.5">
                                <p className="flex items-center gap-1">
                                  <span className="text-zinc-450">Eff:</span> 
                                  <span>{sla.document_details.effective_date}</span>
                                </p>
                                <p className="flex items-center gap-1">
                                  <span className="text-zinc-450 font-bold">Exp:</span> 
                                  <span className="font-bold underline">{sla.document_details.expiry_date || 'N/A'}</span>
                                </p>
                              </div>
                              <span className={`text-[8.5px] font-mono font-bold uppercase px-1.5 py-0.2 rounded border w-max block mt-1 ${validity.color}`}>
                                {validity.status}
                              </span>
                            </div>

                            {/* ACTIONS */}
                            <div className="col-span-12 md:col-span-2 flex md:flex-col items-center md:items-end justify-between md:justify-center gap-1.5 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100" onClick={e => e.stopPropagation()}>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setSelectedSLA(sla)}
                                  title="View document Details & simulated stamp preview"
                                  className="p-1 px-2.5 bg-slate-50 hover:bg-[#004851]/10 rounded border border-gray-200 text-slate-700 hover:text-[#004851] transition-all flex items-center gap-1 cursor-pointer text-[9px] font-mono font-bold uppercase"
                                >
                                  <Eye className="w-3 h-3 text-[#f37021]" />
                                  <span className="md:hidden text-zinc-600">Preview</span>
                                </button>
                                
                                <button
                                  type="button"
                                  onClick={() => openPDFInBrowser(sla.fileData)}
                                  title="View SLA document in browser or inline iframe"
                                  className="p-1 px-2.5 bg-slate-55 hover:bg-emerald-50 hover:border-emerald-250 text-slate-650 hover:text-emerald-700 rounded border border-gray-205 transition-all flex items-center gap-1 cursor-pointer text-[9px] font-mono font-bold"
                                >
                                  <FileText className="w-3 h-3 text-emerald-600" />
                                </button>
                              </div>

                              {isAdmin && (
                                <div className="flex items-center gap-1 md:mt-1">
                                  <button
                                    type="button"
                                    onClick={() => handleEditClick(sla)}
                                    title="Edit general metadata details"
                                    className="p-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-800 rounded border border-indigo-200 transition-all cursor-pointer"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteClick(sla.id)}
                                    title="Delete SLA"
                                    className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 rounded border border-rose-200 transition-all cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>

                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            
            /* ================= SLA REGISTRATION / META-DATA UPLOAD FORM ================= */
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-3xs space-y-6">
              <div className="flex justify-between items-center border-b border-gray-150 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#002d33] flex items-center gap-1.5 uppercase font-mono">
                    <Plus className="w-4 h-4 text-[#f37021]" />
                    {editingSLAId ? 'Modify Central Agreement' : 'SLA Filing Registration Form'}
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-1 font-semibold">
                    Submit essential metadata, configure contract parties, and include any revenue compliance numbers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  className="p-1 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded border cursor-pointer text-xs uppercase tracking-wide font-bold"
                >
                  Reset Form
                </button>
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-5 text-left text-xs bg-white">
                
                {/* 1. CLASSIFICATION BLOCK */}
                <div className="bg-slate-50/50 p-4.5 rounded-xl border border-gray-200 space-y-4">
                  <h4 className="text-[10.5px] font-black uppercase tracking-wider text-[#004851] font-mono border-b border-gray-200 pb-1 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-[#f37021]" />
                    1. SLA Identity &amp; Category
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 font-mono">
                        Contract ID
                      </label>
                      <input
                        type="text"
                        value={isAutoContractId ? '[System-Generated automatically on Save]' : contractId}
                        className="w-full border border-gray-200 bg-slate-50 px-3 py-2 rounded-lg text-xs font-mono font-bold text-stone-500 cursor-not-allowed"
                        disabled
                        readOnly
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 font-mono">
                        Agreement Type <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={agreementType}
                        onChange={e => setAgreementType(e.target.value)}
                        className="w-full border border-gray-200 bg-white px-3 py-2 rounded-lg text-xs font-bold text-[#004851]"
                        required
                      >
                        <option value="Service Level Agreement (SLA)">Service Level Agreement (SLA)</option>
                        <option value="Extension Agreement">Extension Agreement</option>
                        <option value="Master Service Agreement (MSA)">Master Service Agreement (MSA)</option>
                        <option value="Operational SLA">Operational SLA</option>
                        <option value="Non-Disclosure Agreement (NDA)">Non-Disclosure Agreement (NDA)</option>
                        <option value="Partnership Agreement">Partnership Agreement</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-[#004851] mb-1.5 font-mono">
                        Service Category <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={serviceCategory}
                        onChange={e => setServiceCategory(e.target.value)}
                        placeholder="e.g. Telecom & Internet, HR, Office Services"
                        className="w-full border border-gray-200 bg-white px-3 py-2 rounded-lg text-xs font-bold text-indigo-900 focus:ring-1 focus:ring-indigo-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 font-mono">
                      Parent Agreement ID (Referenced Master Contract, optional)
                    </label>
                    <input
                      type="text"
                      value={parentAgreementId}
                      onChange={e => setParentAgreementId(e.target.value)}
                      placeholder="e.g. MSA-2025-0012"
                      className="w-full border border-gray-200 bg-white px-3 py-2 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>

                {/* 2. SPECIFICATIONS BLOCK */}
                <div className="bg-slate-50/50 p-4.5 rounded-xl border border-gray-200/85 space-y-4">
                  <h4 className="text-[10.5px] font-black uppercase tracking-wider text-[#004851] font-mono border-b border-gray-200 pb-1 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#f37021]" />
                    2. Document Title &amp; Validity Timeline
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-1">
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 font-mono">
                        Document title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={docTitle}
                        onChange={e => setDocTitle(e.target.value)}
                        placeholder="e.g. Link3 ISP SLA Dhaka Country Office.pdf"
                        className="w-full border border-gray-200 bg-white px-3 py-2 rounded-lg text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 font-mono">
                        Effective Date <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={effectiveDate}
                        onChange={e => setEffectiveDate(e.target.value)}
                        className="w-full border border-gray-200 bg-white px-3 py-2 rounded-lg text-xs font-mono"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-[#f37021] mb-1.5 font-mono">
                        Expiry Date <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={expiryDate}
                        onChange={e => setExpiryDate(e.target.value)}
                        className="w-full border border-yellow-350 bg-white px-3 py-2 rounded-lg text-xs font-mono text-[#f37021] font-bold"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* 3. CONTRACT PARTIES */}
                <div className="bg-slate-50/50 p-4.5 rounded-xl border border-gray-200/80 space-y-4">
                  <h4 className="text-[10.5px] font-black uppercase tracking-wider text-[#004851] font-mono border-b border-gray-200 pb-1 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#f37021]" />
                    3. Contracting Agencies (Names Only)
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-[#004851] mb-1.5 font-mono">
                        First Contracting Party (Principal) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={firstPartyName}
                        onChange={e => setFirstPartyName(e.target.value)}
                        placeholder="e.g. International Development Enterprises (iDE)"
                        className="w-full border border-gray-200 bg-white px-3 py-2 rounded-lg text-xs font-bold"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-indigo-700 mb-1.5 font-mono">
                        Second Contracting Party (Contractor) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={secondPartyName}
                        onChange={e => setSecondPartyName(e.target.value)}
                        placeholder="e.g. Link3 Technologies Limited, ADN Telecom Ltd"
                        className="w-full border border-gray-200 bg-white px-3 py-2 rounded-lg text-xs font-bold font-mono"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* 4. LEGAL COMPLIANCE */}
                <div className="bg-slate-50/50 p-4.5 rounded-xl border border-gray-200/80 space-y-4">
                  <h4 className="text-[10.5px] font-black uppercase tracking-wider text-[#004851] font-mono border-b border-gray-200 pb-1 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#f37021]" />
                    4. Legal Stamps &amp; Revenue Compliance
                  </h4>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 font-mono">
                      Revenue Stamp Serial Number (Provide if officially stamped, optional)
                    </label>
                    <input
                      type="text"
                      value={stampSerialNumber}
                      onChange={e => setStampSerialNumber(e.target.value)}
                      placeholder="e.g. কখ-৪৮৯৪৫১ / ST-98124-BG"
                      className="w-full border border-gray-200 bg-white px-3 py-2 rounded-lg text-xs font-bold text-emerald-800 placeholder-slate-350"
                    />
                  </div>
                </div>

                {/* FILE SYSTEM UPLOAD */}
                <div className="bg-slate-50/50 p-4.5 rounded-xl border border-gray-200 space-y-3">
                  <label className="block text-[10px] uppercase font-bold text-slate-500 font-mono">
                    Archived standard contract PDF Document <span className="text-rose-500">*</span>
                  </label>

                  <div
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                      dragActive ? 'border-[#f37021] bg-[#f37021]/5' : 'border-gray-300 hover:border-[#004851]/55 bg-white'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf"
                      onChange={handleFileInputChange}
                      className="hidden"
                    />
                    <UploadCloud className="w-8 h-8 text-[#004851] opacity-40 mx-auto mb-2" />
                    {selectedFile ? (
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-indigo-950 font-mono truncate">{selectedFile.name}</p>
                        <p className="text-[10px] text-zinc-400">PDF Document ({(fileSize/1024).toFixed(1)} KB)</p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-[#004851]">Drag &amp; drop standard compliance PDF document here</p>
                        <p className="text-[10px] text-slate-400">or click to browse local files (8MB maximum limit)</p>
                      </div>
                    )}
                    {fileError && (
                      <p className="text-[10px] text-rose-600 font-bold font-mono mt-2">{fileError}</p>
                    )}
                  </div>
                </div>

                {/* BUTTON ACTIONS */}
                <div className="flex gap-2 justify-end pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setActiveSubTab('directory');
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer border border-gray-250 font-mono"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#004851] hover:bg-[#002e33] text-white rounded-lg text-xs font-bold uppercase shadow-3xs transition-all flex items-center gap-1.5 cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed font-mono"
                  >
                    {submitting ? 'Transmitting Data...' : editingSLAId ? 'Commit Modifications' : 'Register Service SLA'}
                  </button>
                </div>

              </form>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: PREVIEW AREA OR INTERACTIVE PAPER SIMULATOR (FIXED DIRECTLY VIEWING SYSTEM) */}
        {activeSubTab === 'directory' && viewLayout === 'split' && (
          <div className="col-span-12 lg:col-span-5">
            {selectedSLA ? (
              <div className="space-y-4 sticky top-6 animate-fade-in text-xs max-h-[1000px] overflow-y-auto">
                <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-3xs text-left space-y-4">
                  
                  {/* Header detail */}
                  <div className="flex justify-between items-start border-b border-gray-150 pb-2.5">
                    <div>
                      <span className="text-[8.5px] font-mono font-extrabold uppercase bg-indigo-50 border border-indigo-200 text-indigo-800 px-1.5 py-0.5 rounded">
                        Central SLA ID: {selectedSLA.contract_id}
                      </span>
                      <h3 className="font-extrabold text-[13px] text-[#002d33] mt-2 leading-snug">
                        {selectedSLA.document_details.title}
                      </h3>
                      <p className="text-[9.5px] text-slate-400 mt-1 font-mono">
                        Filed by {selectedSLA.createdByUserName} ({selectedSLA.createdBy})
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedSLA(null)}
                      className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded cursor-pointer font-extrabold"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Classification fields */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-gray-150">
                      <div>
                        <span className="text-[8px] font-mono uppercase text-zinc-500 font-extrabold block">Agreement Schema:</span>
                        <span className="font-bold text-[#004851]">{selectedSLA.classification.agreement_type}</span>
                      </div>
                      <div>
                        <span className="text-[8px] font-mono uppercase text-zinc-500 font-extrabold block">Service Category:</span>
                        <span className="font-bold text-indigo-900 block">{selectedSLA.classification.service_category}</span>
                      </div>
                      {selectedSLA.classification.parent_agreement_id && (
                        <div className="col-span-2 border-t border-gray-200 pt-1.5 mt-1">
                          <span className="text-[8px] font-mono uppercase text-zinc-400 font-bold block">Parent Master Agreement Code:</span>
                          <span className="font-mono text-zinc-650 font-bold text-[9.5px]">{selectedSLA.classification.parent_agreement_id}</span>
                        </div>
                      )}
                    </div>

                    {/* Timeline Grid */}
                    <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-gray-150 text-[10px]">
                      <div>
                        <span className="text-[8px] font-mono uppercase text-zinc-500 font-extrabold block">Effective Date:</span>
                        <span className="font-bold text-slate-700 block font-mono">
                          {selectedSLA.document_details.effective_date}
                        </span>
                      </div>
                      <div>
                        <span className="text-[8px] font-mono uppercase text-zinc-500 font-extrabold block">Expiry Date:</span>
                        <span className="font-bold text-rose-800 block font-mono">
                          {selectedSLA.document_details.expiry_date || 'N/A'}
                        </span>
                      </div>
                    </div>

                    {/* Parties box */}
                    <div className="space-y-2">
                      <span className="text-[8px] font-mono uppercase text-zinc-500 font-extrabold block">Contracting Agencies:</span>
                      <div className="p-3 bg-emerald-50/40 border border-emerald-150 rounded-lg">
                        <span className="text-[7.5px] font-mono font-bold uppercase text-emerald-800 bg-emerald-100/50 px-1 py-0.2 rounded">FIRST PARTY (PRINCIPAL)</span>
                        <p className="text-[11px] font-bold text-slate-800 mt-1">{selectedSLA.parties.first_party.name}</p>
                      </div>
                      <div className="p-3 bg-indigo-50/40 border border-indigo-150 rounded-lg">
                        <span className="text-[7.5px] font-mono font-bold uppercase text-indigo-805 bg-indigo-100/50 px-1 py-0.2 rounded">SECOND PARTY (CONTRACTOR)</span>
                        <p className="text-[11px] font-bold text-slate-800 mt-1">{selectedSLA.parties.second_party.name}</p>
                      </div>
                    </div>

                    {/* Compliance Box */}
                    {selectedSLA.legal_compliance.stamp_serial_number && (
                      <div className="p-3.5 bg-amber-50/30 border border-amber-200 rounded-xl space-y-1">
                        <div className="flex items-center gap-1.5 text-amber-900 font-mono text-[9px] font-black uppercase">
                          <Award className="w-4 h-4 text-[#f37021]" />
                          <span>Government Stamp Compliant</span>
                        </div>
                        <p className="text-[10px] text-zinc-600">
                          Registered officially with Revenue Stamp Code: <span className="font-mono font-bold text-slate-800 bg-amber-100 px-1.5 py-0.5 rounded">{selectedSLA.legal_compliance.stamp_serial_number}</span>
                        </p>
                      </div>
                    )}

                    {/* fall back and viewing action buttons */}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openPDFInBrowser(selectedSLA.fileData)}
                        className="flex-1 py-1.5 px-3 text-[10px] bg-[#004851] hover:bg-[#00363d] text-white font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-3xs"
                        title="Tapping this will open PDF file in standard browser tab or secure embedded viewer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        View / Preview PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadPDF(selectedSLA.fileData, selectedSLA.uploadedFileName)}
                        className="py-1.5 px-2.5 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg border border-gray-205 flex items-center justify-center gap-1 cursor-pointer"
                        title="Download a local offline PDF file"
                      >
                        <Download className="w-3.5 h-3.5 text-zinc-500" />
                        Download
                      </button>
                    </div>

                  </div>
                </div>

                {/* ================= IN-APP DOCUMENT PREVIEW SIMULATOR (REMOVES AUTO DOWNLOAD BUGS) ================= */}
                <div className="bg-[#fcfbf9] border-2 border-[#004851]/20 rounded-2xl p-5 shadow-sm space-y-6 select-none relative overflow-hidden">
                  
                  {/* Stamp Seal watermark decoration */}
                  <div className="absolute right-4 top-4 opacity-10 pointer-events-none">
                    <Stamp className="w-32 h-32 text-emerald-800" />
                  </div>

                  {/* Traditional Bangladesh Stamp Paper Header Layout */}
                  <div className="border-4 border-double border-emerald-800 p-2 text-center space-y-1 bg-emerald-50/20 select-none">
                    <div className="flex justify-between items-center text-[10px] font-bold text-emerald-800 font-mono uppercase tracking-wider px-2">
                      <span>GA 198182</span>
                      <span className="text-emerald-950">৩০০৳</span>
                    </div>
                    <div className="py-2.5 space-y-1">
                      <div className="w-12 h-12 bg-emerald-800/80 rounded-full mx-auto flex items-center justify-center text-white text-[8px] font-black tracking-tighter shadow-3xs">
                        GOVT SEAL
                      </div>
                      <h4 className="text-[12px] font-black text-emerald-900 tracking-widest font-sans uppercase">
                        গণপ্রজাতন্ত্রী বাংলাদেশ সরকার
                      </h4>
                      <p className="text-[10px] text-emerald-800 tracking-wider">
                        Revenue Stamp Specimen &amp; Service SLA Index
                      </p>
                    </div>
                    <div className="border-t border-dashed border-emerald-800/40 pt-1 text-[9px] font-bold text-emerald-850 font-mono">
                      STAMP SERIAL: {selectedSLA.legal_compliance.stamp_serial_number || 'REG-UNSTAMPED-PLAIN-MEMO'}
                    </div>
                  </div>

                  {/* Contract Clauses Display */}
                  <div className="space-y-4 px-2 pt-2 text-[10.5px] leading-relaxed text-slate-800 font-serif">
                    <h3 className="text-center font-bold text-xs uppercase tracking-tight text-[#002d33] font-sans">
                      {selectedSLA.classification.agreement_type}
                    </h3>

                    <p className="italic text-slate-700">
                      This formal instrument of contract serves as a legal operational model binding the primary contracting partners listed below, having come into standard force on the effective date of 
                      <span className="font-bold font-mono bg-amber-50 px-1 border-b border-amber-200"> {selectedSLA.document_details.effective_date}</span> and expiring formally on 
                      <span className="font-bold font-mono bg-rose-50 px-1 border-b border-rose-200 text-rose-800"> {selectedSLA.document_details.expiry_date || 'N/A'}</span>.
                    </p>

                    <div className="space-y-2 pt-2">
                      <h5 className="font-bold text-xs text-[#004851] font-sans border-b border-slate-200 pb-1">I. CONTRACTING ENTITIES</h5>
                      <p className="pl-2">
                        <strong className="text-slate-900">First contracting party (Principal):</strong> {selectedSLA.parties.first_party.name}
                      </p>
                      <p className="pl-2">
                        <strong className="text-indigo-900">Second contracting party (Contractor):</strong> {selectedSLA.parties.second_party.name}
                      </p>
                    </div>

                    <div className="space-y-2 pt-1">
                      <h5 className="font-bold text-xs text-[#004851] font-sans border-b border-slate-200 pb-1">II. SCOPE OF CLASSIFIED SERVICE</h5>
                      <p className="pl-2 bg-slate-50 p-2 rounded border border-slate-200 font-sans text-[10px] text-slate-700">
                        The contractor party has formally accepted service and compliance requirements strictly within the operational classification domain of <span className="font-extrabold text-[#004851]">{selectedSLA.classification.service_category}</span>.
                      </p>
                    </div>

                    {selectedSLA.classification.parent_agreement_id && (
                      <p className="text-[9.5px] bg-slate-100 p-2 rounded text-zinc-500 font-sans">
                        <strong>Parent Agreement reference:</strong> This schedule binds onto the master agreement criteria referenced under ID: {selectedSLA.classification.parent_agreement_id}.
                      </p>
                    )}

                    <div className="space-y-2 pt-2">
                      <h5 className="font-bold text-xs text-[#004851] font-sans border-b border-slate-200 pb-1">III. AUDITING METRICS &amp; FILING CODE</h5>
                      <p className="text-[9.5px] text-slate-650">
                        This registry entry code <span className="font-bold font-mono text-indigo-900">{selectedSLA.contract_id}</span> has been signed digitally by key representative and validated onto the internal operations hub. 
                        A complete copy is attached physically to standard filing lockers.
                      </p>
                    </div>

                    {/* Simulated Authorized Signatures with seals */}
                    <div className="grid grid-cols-2 gap-4 pt-8 border-t border-dashed border-slate-300 text-[9.5px] font-sans text-center">
                      <div className="space-y-2 flex flex-col justify-between h-[90px]">
                        <div className="w-14 h-14 border border-teal-600 rounded-full text-teal-600 text-[8px] font-bold mx-auto flex flex-col items-center justify-center leading-tight rotate-12">
                          <span>iDE BD</span>
                          <span className="font-mono text-[7px]">VERIFIED</span>
                        </div>
                        <div>
                          <p className="font-bold border-t border-slate-400 pt-1 uppercase text-slate-700">iDE Representative</p>
                          <p className="text-[8px] text-zinc-400">First Contracting Party</p>
                        </div>
                      </div>

                      <div className="space-y-2 flex flex-col justify-between h-[90px]">
                        <div className="w-14 h-14 border border-indigo-600 rounded-full text-indigo-600 text-[8px] font-bold mx-auto flex flex-col items-center justify-center leading-tight -rotate-12">
                          <span>CONTRACTOR</span>
                          <span className="font-mono text-[7px]">APPROVED</span>
                        </div>
                        <div>
                          <p className="font-bold border-t border-slate-400 pt-1 uppercase text-slate-700">Contractor Rep</p>
                          <p className="text-[8px] text-zinc-400">Second Contracting Party</p>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            ) : (
              <div className="bg-gradient-to-br from-slate-50 to-slate-100 border border-gray-200 rounded-2xl p-10 text-center text-slate-400 text-xs select-none sticky top-6 h-[400px] flex flex-col justify-center items-center">
                <BookMarked className="w-12 h-12 text-[#004851] opacity-30 mb-3" />
                <h4 className="font-extrabold text-[#002d33] tracking-tight text-sm uppercase font-mono">Interactive SLA Viewer</h4>
                <p className="text-[10px] text-zinc-400 max-w-[280px] mx-auto mt-2 leading-relaxed">
                  Select any active SLA contract from the left-hand index list to instantly spin up the virtual stamp-paper contract previewer, examine timeline dates, contracting agencies or trigger files download.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* COMPREHENSIVE MODAL PREVIEW OVERLAY */}
      {activeSubTab === 'directory' && viewLayout === 'comprehensive' && selectedSLA && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-xs animate-fade-in text-xs font-sans">
          <div className="bg-white rounded-xl border border-gray-300 shadow-xl max-w-3xl w-full h-[90vh] flex flex-col divide-y divide-slate-150 overflow-hidden text-left font-sans text-xs">
            {/* Modal Header */}
            <div className="p-4 bg-slate-50 flex justify-between items-start gap-4 shrink-0">
              <div>
                <span className="text-[9px] font-bold font-mono uppercase bg-[#004851] text-white px-2 py-0.5 rounded mr-2">
                  Service Level Agreement Dossier
                </span>
                <span className="text-[9px] font-mono text-zinc-400 font-bold">
                  ID: {selectedSLA.contract_id}
                </span>
                <h3 className="font-extrabold text-base text-[#002d33] mt-1 leading-snug">
                  {selectedSLA.document_details.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedSLA(null)}
                className="p-1 text-slate-400 hover:text-slate-800 hover:bg-slate-200 rounded-full cursor-pointer shrink-0 transition-all font-bold"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal body (Scrollable content) */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/30 grid grid-cols-1 md:grid-cols-12 gap-5 divide-y md:divide-y-0 md:divide-x divide-slate-200">
              {/* Left Column Information */}
              <div className="col-span-12 md:col-span-7 space-y-4">
                <div className="bg-white border border-gray-200/80 p-4 rounded-xl space-y-3 shadow-3xs">
                  <h4 className="font-bold text-slate-700 text-[10px] uppercase font-mono tracking-wider border-b pb-1">Agreement metadata</h4>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div>
                      <span className="text-[8px] text-slate-400 font-mono block">AGREEMENT SCHEMA:</span>
                      <span className="font-extrabold text-[#004851]">{selectedSLA.classification.agreement_type}</span>
                    </div>
                    <div>
                      <span className="text-[8px] text-slate-400 font-mono block">SERVICE CATEGORY:</span>
                      <span className="font-extrabold text-[#004851]">{selectedSLA.classification.service_category}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-gray-200/80 p-4 rounded-xl space-y-3 shadow-3xs">
                  <h4 className="font-bold text-slate-700 text-[10px] uppercase font-mono tracking-wider border-b pb-1">Validity timeline</h4>
                  <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                    <div>
                      <span className="text-[8px] text-slate-400 block font-sans">EFFECTIVE DATE:</span>
                      <span className="font-extrabold text-slate-700">{selectedSLA.document_details.effective_date}</span>
                    </div>
                    <div>
                      <span className="text-[8px] text-slate-400 block font-sans">EXPIRY DATE:</span>
                      <span className="font-extrabold text-rose-800">{selectedSLA.document_details.expiry_date || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-gray-200/80 p-4 rounded-xl space-y-3 shadow-3xs">
                  <h4 className="font-bold text-slate-700 text-[10px] uppercase font-mono tracking-wider border-b pb-1">Parties Involved</h4>
                  <div className="space-y-2 text-[10.5px]">
                    <div className="p-2 border border-slate-100 rounded bg-slate-50/50">
                      <span className="text-[8px] text-emerald-800 font-bold block font-mono">FIRST PARTY (PRINCIPAL):</span>
                      <span className="font-bold text-slate-800">{selectedSLA.parties.first_party.name}</span>
                    </div>
                    <div className="p-2 border border-slate-100 rounded bg-slate-50/50">
                      <span className="text-[8px] text-indigo-800 font-bold block font-mono">SECOND PARTY (CONTRACTOR):</span>
                      <span className="font-bold text-slate-800">{selectedSLA.parties.second_party.name}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column Stamped paper preview */}
              <div className="col-span-12 md:col-span-5 pt-4 md:pt-0 md:pl-5 flex flex-col justify-between">
                <div className="bg-[#fcfbf9] border-2 border-[#004851]/20 rounded-xl p-4 shadow-sm space-y-4 select-none relative overflow-hidden text-[10px] leading-relaxed">
                  <div className="border-2 border-double border-emerald-800 p-1.5 text-center bg-emerald-50/10">
                    <div className="flex justify-between items-center text-[8.5px] font-bold text-emerald-800 font-mono uppercase tracking-wider">
                      <span>GA 198182</span>
                      <span className="text-emerald-950">৩০০৳</span>
                    </div>
                    <div className="py-1">
                      <h4 className="text-[10px] font-black text-emerald-900 tracking-widest font-sans uppercase">
                        গণপ্রজাতন্ত্রী বাংলাদেশ সরকার
                      </h4>
                      <p className="text-[8.5px] text-emerald-800 tracking-tight">
                        Revenue Stamp &amp; Service SLA Specimen
                      </p>
                    </div>
                    {selectedSLA.legal_compliance.stamp_serial_number && (
                      <div className="border-t border-dashed border-emerald-800/40 text-[8px] font-bold font-mono text-emerald-850 mt-1">
                        SERIAL: {selectedSLA.legal_compliance.stamp_serial_number}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 font-serif text-slate-800 text-[10px]">
                    <p className="italic text-[9.5px]">
                      This contract schedule serves as a legal operational model binding the contracting partners, having come into standard force on the effective date of 
                      <strong> {selectedSLA.document_details.effective_date}</strong> and expiring formally on 
                      <strong className="text-rose-800"> {selectedSLA.document_details.expiry_date || 'N/A'}</strong>.
                    </p>
                    <div className="border-t border-slate-200 pt-2 text-[8px]">
                      <span className="font-bold text-[#004851]">AUDITING METRIC: </span>
                      <span className="font-mono text-indigo-900">{selectedSLA.contract_id}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => openPDFInBrowser(selectedSLA.fileData)}
                    className="flex-1 py-2 px-3 text-[10px] bg-[#004851] hover:bg-[#00363d] text-white font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-3xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View SLA PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadPDF(selectedSLA.fileData, selectedSLA.uploadedFileName)}
                    className="flex-1 py-2 px-2 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg border border-gray-200 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    Download File
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SAFE IN-APP PDF PREVIEW VIEWPORT MODAL */}
      {pdfViewUrl && (
        <div className="fixed inset-0 bg-slate-950/80 flex items-center justify-center p-4 z-55 backdrop-blur-xs animate-fade-in text-xs font-sans">
          <div className="bg-white rounded-xl border border-gray-300 shadow-2xl max-w-4xl w-full h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-gray-200 flex justify-between items-center text-[#004851]">
              <div className="flex items-center gap-2 font-mono font-bold text-[11px] uppercase tracking-wider">
                <FileText className="w-5 h-5 text-[#f37021] shrink-0" />
                <span>IN-APP SECURE SLA VIEWPORT (AUTOMATED DOWNLOAD PREVENTED)</span>
              </div>
              <button 
                onClick={() => setPdfViewUrl(null)}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] rounded uppercase cursor-pointer transition-all"
              >
                Close Viewer
              </button>
            </div>
            <div className="flex-1 bg-slate-100 p-2 relative">
              <iframe 
                src={pdfViewUrl}
                className="w-full h-full rounded-lg border border-slate-200 bg-white"
                title="SLA Registry PDF View"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
