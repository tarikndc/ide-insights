import React, { useState, useEffect, useRef } from 'react';
import { 
  Plane, 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Clock,
  HardDrive, 
  Search, 
  Filter, 
  Calendar, 
  ArrowRight, 
  Download, 
  Trash2,
  FileCheck,
  Building,
  User,
  ShieldAlert,
  Info,
  ChevronRight,
  ExternalLink,
  BarChart3,
  FileSpreadsheet
} from 'lucide-react';
import { TravelTicket, User as UserType } from '../types';

async function handleResponseJson(response: Response): Promise<any> {
  const contentType = response.headers.get('content-type');
  if (response.ok) {
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    }
    return {};
  } else {
    if (contentType && (contentType.includes('text/html') || contentType.includes('text/plain'))) {
      const text = await response.text();
      // Clean HTML or plain text messages
      const cleanMsg = text.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);
      throw new Error(cleanMsg || `Server error status ${response.status}`);
    } else {
      let errMsg = 'Server-side error occurred.';
      try {
        const errJson = await response.json();
        errMsg = errJson.error || errMsg;
      } catch (e) {
        // Fallback
      }
      throw new Error(errMsg);
    }
  }
}

interface TicketManagementProps {
  currentUser: UserType;
  isSuperAdmin: boolean;
  onRefreshNotifications?: () => void;
  onNavigateToReports?: (subTab: 'inventory' | 'requisitions' | 'lowstock' | 'department' | 'user' | 'carpool' | 'tickets') => void;
}

export default function TicketManagement({ currentUser, isSuperAdmin, onRefreshNotifications, onNavigateToReports }: TicketManagementProps) {
  const [tickets, setTickets] = useState<TravelTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Active view tab inside module (with separate storage suggestions tab removed)
  const [activeTab, setActiveTab] = useState<'upload' | 'history' | 'admin-review' | 'reports'>('upload');

  // Form States
  const [fromLocation, setFromLocation] = useState('DAC');
  const [toLocation, setToLocation] = useState('CXB');

  const AIRPORTS = [
    { label: "Dhaka (DAC)", code: "DAC" },
    { label: "Cox's Bazar (CXB)", code: "CXB" },
    { label: "Jashore (JSR)", code: "JSR" },
    { label: "Saidpur (SPD)", code: "SPD" },
    { label: "Rajshahi (RJH)", code: "RJH" },
    { label: "Barishal (BZL)", code: "BZL" },
    { label: "Chattogram (CGP)", code: "CGP" },
    { label: "Sylhet (ZYL)", code: "ZYL" }
  ];

  const [travelType, setTravelType] = useState<'one_way' | 'round_trip'>('one_way');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string>('');
  const [fileContentType, setFileContentType] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Admin Review action states
  const [adminRemarks, setAdminRemarks] = useState<{ [ticketId: string]: string }>({});
  const [adminActioning, setAdminActioning] = useState<string | null>(null);
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  // Admin Custom Ticket Record Inline Editing States
  const [editingTicketId, setEditingTicketId] = useState<string | null>(null);
  const [editFrom, setEditFrom] = useState<string>('');
  const [editTo, setEditTo] = useState<string>('');
  const [editTravelType, setEditTravelType] = useState<'one_way' | 'round_trip'>('one_way');
  const [editStartDate, setEditStartDate] = useState<string>('');
  const [editEndDate, setEditEndDate] = useState<string>('');
  const [editStatus, setEditStatus] = useState<string>('pending');
  const [editRemarks, setEditRemarks] = useState<string>('');
  const [editLoading, setEditLoading] = useState<boolean>(false);

  // View Ticket Preview Modal
  const [previewTicket, setPreviewTicket] = useState<TravelTicket | null>(null);

  // Custom non-blocking Delete Confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Google Drive connection state
  const [googleDriveLinked, setGoogleDriveLinked] = useState<boolean>(false);
  const [systemDriveLinked, setSystemDriveLinked] = useState<boolean>(false);
  const [systemDriveOwner, setSystemDriveOwner] = useState<string | null>(null);
  const [linkingLoading, setLinkingLoading] = useState(false);

  const fetchDriveStatus = async () => {
    try {
      const token = localStorage.getItem('shq_token');
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const uData = await response.json();
        setGoogleDriveLinked(!!uData.googleDriveLinked);
        setSystemDriveLinked(!!uData.systemDriveLinked);
        setSystemDriveOwner(uData.systemDriveOwner || null);
      }
    } catch (e) {
      console.error('Failed to load Google Drive status:', e);
    }
  };

  const handleLinkGoogleDrive = async () => {
    setLinkingLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/auth/google/url?login_hint=${encodeURIComponent(currentUser.email)}&userId=${currentUser.id}`);
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to initialize Google Authentication.');
      }
      const { url } = await response.json();

      const width = 500;
      const height = 650;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const popup = window.open(
        url,
        'google_oauth_popup',
        `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,resizable=yes`
      );

      if (!popup) {
        throw new Error('Authorization popup blocked. Please check your browser popup blocker settings.');
      }

      const handleMessage = async (event: MessageEvent) => {
        if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
          setSuccess('Successfully linked your account with Google Drive! All future ticket uploads will be copied to your configured folder.');
          await fetchDriveStatus();
          await fetchTickets();
          window.removeEventListener('message', handleMessage);
        } else if (event.data?.type === 'OAUTH_AUTH_FAILURE') {
          setError(`Google authorization failed: ${event.data.error}`);
          window.removeEventListener('message', handleMessage);
        }
      };
      window.addEventListener('message', handleMessage);
    } catch (err: any) {
      setError(err.message || 'Google Auth error occurred.');
    } finally {
      setLinkingLoading(false);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isAdmin = currentUser.role === 'admin' || isSuperAdmin;

  useEffect(() => {
    fetchTickets();
    fetchDriveStatus();
  }, [activeTab]);

  const fetchTickets = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('shq_token');
      const response = await fetch('/api/tickets', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await handleResponseJson(response);
      // Sort by latest uploads
      data.sort((a: TravelTicket, b: TravelTicket) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setTickets(data);
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve boarding tickets.');
    } finally {
      setLoading(false);
    }
  };

  // Build automatic file suggestion name
  const getSuggestedFilename = (file: File | null) => {
    const defaultExt = file ? file.name.split('.').pop() : 'png';
    const cleanName = currentUser.name.trim();
    const cleanFrom = fromLocation.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'FROM';
    const cleanTo = toLocation.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'TO';
    return `${cleanName} ${cleanFrom}2${cleanTo}.${defaultExt}`;
  };

  // Convert uploaded pass to base64 with strict size and type controls
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;
    processFile(files[0]);
  };

  const processFile = (file: File) => {
    const sizeInKB = file.size / 1024;
    
    // Exact user constraint: Not more than 200KB
    if (sizeInKB > 200) {
      setFileError(`File size is too large (${sizeInKB.toFixed(1)} KB). Travel boarding pass must not exceed 200 KB in size to keep central database lightweight.`);
      setSelectedFile(null);
      setFileBase64('');
      return;
    }

    const permittedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!permittedTypes.includes(file.type)) {
      setFileError('Invalid file type. Only JPG, PNG images and PDF files are supported.');
      setSelectedFile(null);
      setFileBase64('');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFileBase64(reader.result as string);
      setFileContentType(file.type);
      setSelectedFile(file);
    };
    reader.onerror = () => {
      setFileError('Failed to capture local file streams correctly.');
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setFileError(null);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromLocation.trim() || !toLocation.trim() || !startDate) {
      setError('Please provide departures, arrivals, and start date fields.');
      return;
    }

    if (!selectedFile || !fileBase64) {
      setFileError('A copy of the boarding ticket is mandatory.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    const payload = {
      fromLocation: fromLocation.trim(),
      toLocation: toLocation.trim(),
      travelType,
      startDate,
      endDate: travelType === 'round_trip' ? endDate : undefined,
      uploadedFileName: getSuggestedFilename(selectedFile),
      fileSize: selectedFile.size,
      fileData: fileBase64,
      contentType: fileContentType
    };

    try {
      const token = localStorage.getItem('shq_token');
      const response = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      await handleResponseJson(response);

      setSuccess(`Boarding pass uploaded successfully! Suggested format name: "${getSuggestedFilename(selectedFile)}" has been locked into database storage.`);
      // Clear form
      setFromLocation('DAC');
      setToLocation('CXB');
      setTravelType('one_way');
      setStartDate('');
      setEndDate('');
      setSelectedFile(null);
      setFileBase64('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      // Auto switch to history
      setTimeout(() => {
        setActiveTab('history');
        if (onRefreshNotifications) onRefreshNotifications();
      }, 1200);

    } catch (err: any) {
      setError(err.message || 'Connection breakdown occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminVerify = async (ticketId: string, status: 'approved' | 'rejected') => {
    const remarks = adminRemarks[ticketId] || '';
    if (status === 'rejected' && !remarks.trim()) {
      alert('Remarks are mandatory for audit logging of ticket rejections.');
      return;
    }

    setAdminActioning(ticketId);
    try {
      const token = localStorage.getItem('shq_token');
      const response = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, remarks })
      });

      await handleResponseJson(response);

      // Update state live
      setTickets(prev => prev.map(t => t.id === ticketId ? { 
        ...t, 
        status, 
        remarks, 
        approvedBy: currentUser.name, 
        approvalDate: new Date().toISOString() 
      } : t));

      setAdminRemarks(prev => {
        const copy = { ...prev };
        delete copy[ticketId];
        return copy;
      });

      if (onRefreshNotifications) onRefreshNotifications();

    } catch (err: any) {
      alert(err.message || 'Failed connecting to updates.');
    } finally {
      setAdminActioning(null);
    }
  };

  const handleDeleteTicket = (ticketId: string) => {
    setConfirmDeleteId(ticketId);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    const ticketId = confirmDeleteId;
    setConfirmDeleteId(null);

    try {
      const token = localStorage.getItem('shq_token');
      const response = await fetch(`/api/tickets/${ticketId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      await handleResponseJson(response);

      setTickets(prev => prev.filter(t => t.id !== ticketId));
      setSuccess('Boarding ticket record deleted successfully.');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to remove.');
    }
  };

  const startEditing = (ticket: TravelTicket) => {
    setEditingTicketId(ticket.id);
    setEditFrom(ticket.fromLocation);
    setEditTo(ticket.toLocation);
    setEditTravelType(ticket.travelType);
    setEditStartDate(ticket.startDate);
    setEditEndDate(ticket.endDate || '');
    setEditStatus(ticket.status);
    setEditRemarks(ticket.remarks || '');
  };

  const handleSaveEdit = async (ticketId: string) => {
    if (!editFrom || !editTo || !editStartDate) {
      setError('Please specify all travel routes and departure dates in the editor.');
      setTimeout(() => setError(null), 4000);
      return;
    }
    
    try {
      setEditLoading(true);
      const token = localStorage.getItem('shq_token');
      const response = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          fromLocation: editFrom,
          toLocation: editTo,
          travelType: editTravelType,
          startDate: editStartDate,
          endDate: editTravelType === 'round_trip' ? editEndDate : undefined,
          status: editStatus,
          remarks: editRemarks
        })
      });

      const resData = await handleResponseJson(response);
      
      if (resData.success && resData.ticket) {
        setTickets(prev => prev.map(t => t.id === ticketId ? resData.ticket : t));
        setSuccess('Ticket details modified and saved successfully.');
        setEditingTicketId(null);
        setTimeout(() => setSuccess(null), 3000);
      } else {
        throw new Error(resData.error || 'Failed to apply ticket modifications.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed saving changes.');
      setTimeout(() => setError(null), 5000);
    } finally {
      setEditLoading(false);
    }
  };

  const downloadTicketData = (ticket: TravelTicket) => {
    const element = document.createElement('a');
    element.href = ticket.fileData;
    element.download = ticket.uploadedFileName;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Filter tickets for Admin review
  const filteredReviewTickets = tickets.filter(ticket => {
    const searchLower = adminSearch.toLowerCase();
    const matchesSearch = 
      ticket.userName.toLowerCase().includes(searchLower) ||
      ticket.userDepartment.toLowerCase().includes(searchLower) ||
      ticket.fromLocation.toLowerCase().includes(searchLower) ||
      ticket.toLocation.toLowerCase().includes(searchLower) ||
      ticket.uploadedFileName.toLowerCase().includes(searchLower);

    const matchesStatus = adminStatusFilter === 'all' || ticket.status === adminStatusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="w-full bg-white border border-[#cbd5e1] rounded shadow-xs flex flex-col md:flex-row min-h-[600px] text-left overflow-hidden">
      
      {/* Module Sidebar */}
      <div className="w-full md:w-[240px] bg-slate-50 border-r border-[#e2e8f0] p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-5">
          <div className="space-y-1">
            <span className="text-[9px] bg-slate-200 text-slate-700 font-mono font-bold px-2 py-0.5 rounded tracking-wider uppercase">
              Operational Gate
            </span>
            <h4 className="font-extrabold text-[#004851] text-sm uppercase tracking-tight flex items-center gap-1.5 font-mono">
              <Plane className="w-4 h-4 text-[#f37021] animate-pulse" />
              Travel tickets
            </h4>
            <p className="text-[10px] text-gray-500 leading-normal">
              Post-travel boarding pass registry and compliance platform.
            </p>
          </div>

          <nav className="flex flex-col gap-1">
            <button
              onClick={() => setActiveTab('upload')}
              className={`w-full flex items-center justify-between text-[11px] font-bold font-mono uppercase tracking-wider py-2.5 px-3 rounded text-left transition-colors cursor-pointer ${
                activeTab === 'upload'
                  ? 'bg-[#004851] text-white'
                  : 'text-gray-600 hover:bg-slate-200/60'
              }`}
            >
              <span className="flex items-center gap-2">
                <UploadCloud className="w-4 h-4" />
                Upload Pass
              </span>
              <ChevronRight className="w-3 h-3 opacity-60" />
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`w-full flex items-center justify-between text-[11px] font-bold font-mono uppercase tracking-wider py-2.5 px-3 rounded text-left transition-colors cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-[#004851] text-white'
                  : 'text-gray-600 hover:bg-slate-200/60'
              }`}
            >
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                My Uploads
                {tickets.filter(t => t.userId === currentUser.id).length > 0 && (
                  <span className="ml-1 bg-teal-500/10 text-teal-800 text-[8.5px] font-bold px-1.5 py-0.2 rounded-full border border-teal-500/25">
                    {tickets.filter(t => t.userId === currentUser.id).length}
                  </span>
                )}
              </span>
              <ChevronRight className="w-3 h-3 opacity-60" />
            </button>

            {isAdmin && (
              <button
                onClick={() => setActiveTab('admin-review')}
                className={`w-full flex items-center justify-between text-[11px] font-bold font-mono uppercase tracking-wider py-2.5 px-3 rounded text-left transition-colors cursor-pointer ${
                  activeTab === 'admin-review'
                    ? 'bg-[#004851] text-white'
                    : 'text-gray-600 hover:bg-slate-200/60'
                }`}
              >
                <span className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-[#f37021]" />
                  Verify Queue
                  {tickets.filter(t => t.status === 'pending').length > 0 && (
                    <span className="ml-1 bg-red-100 text-red-800 text-[8.5px] font-bold px-1.5 py-0.2 rounded-full border border-red-200 animate-pulse">
                      {tickets.filter(t => t.status === 'pending').length}
                    </span>
                  )}
                </span>
                <ChevronRight className="w-3 h-3 opacity-60" />
              </button>
            )}

            <button
              onClick={() => setActiveTab('reports')}
              className={`w-full flex items-center justify-between text-[11px] font-bold font-mono uppercase tracking-wider py-2.5 px-3 rounded text-left transition-colors cursor-pointer ${
                activeTab === 'reports'
                  ? 'bg-[#004851] text-white'
                  : 'text-gray-600 hover:bg-slate-200/60'
              }`}
            >
              <span className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Reports & Metrics
              </span>
              <ChevronRight className="w-3 h-3 opacity-60" />
            </button>
          </nav>
        </div>
      </div>

      {/* Main Panel Content */}
      <div className="flex-1 p-6 flex flex-col justify-between">
        
        {/* Banner Alert Prompts */}
        {error && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 rounded p-3 text-xs flex items-center gap-2 animate-fade-in">
            <AlertCircle className="w-4.5 h-4.5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 bg-[#f4fef8] border border-emerald-200 text-emerald-800 rounded p-3 text-xs flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* VIEW 1: UPLOAD FORM */}
        {activeTab === 'upload' && (
          <div className="space-y-6 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-3 flex justify-between items-center">
                <div>
                  <h3 className="font-extrabold text-[#002d33] text-sm uppercase font-mono tracking-tight">
                    Upload Travel Boarding Pass
                  </h3>
                  <p className="text-[10.5px] text-gray-400">
                    File-restricted boarding receipts compliance register.
                  </p>
                </div>
                <Info className="w-4 h-4 text-emerald-600 hidden sm:block" />
              </div>

              {/* Upload Compliance Rules Reminder Card */}
              <div className="bg-[#004851]/5 border border-[#004851]/15 p-4 rounded flex gap-3 text-left">
                <ShieldAlert className="w-5 h-5 text-[#f37021] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h5 className="text-[11px] font-bold font-mono uppercase text-[#002d33]">Boarding Receipt Specifications</h5>
                  <ul className="text-[10px] text-gray-600 space-y-1 list-disc pl-4 leading-normal">
                    <li>Please make sure images are clean and clearly legible.</li>
                    <li>Files are strictly constrained to a maximum of <strong>200 KB in size</strong>.</li>
                    <li>
                      Filenames are auto-suggested below matching official conventions: 
                      <strong className="text-[#004851] ml-1 font-mono">{currentUser.name} [FROM]2[TO].[EXT]</strong>.
                    </li>
                  </ul>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4 text-left">
                
                {/* Form fields */}
                <div className="space-y-4">
                  
                  {/* Travel Type toggle radio */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                      Travel Class Type
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="radio" 
                          name="travelType" 
                          checked={travelType === 'one_way'}
                          onChange={() => setTravelType('one_way')}
                          className="text-[#004851] focus:ring-[#004851]" 
                        />
                        <span className="text-xs text-gray-700">One Way</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="radio" 
                          name="travelType" 
                          checked={travelType === 'round_trip'} 
                          onChange={() => setTravelType('round_trip')}
                          className="text-[#004851] focus:ring-[#004851]" 
                        />
                        <span className="text-xs text-gray-700">Round Trip</span>
                      </label>
                    </div>
                  </div>

                  {/* From & To inputs */}
                  <div className="grid grid-cols-2 gap-3 animate-fade-in">
                    <div className="space-y-1">
                      <label htmlFor="from-select" className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                        From (Departure Hub)
                      </label>
                      <select
                        id="from-select"
                        value={fromLocation}
                        onChange={(e) => setFromLocation(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-gray-800 focus:outline-none focus:border-[#004851] bg-white cursor-pointer"
                      >
                        {AIRPORTS.map((airport) => (
                          <option key={airport.code} value={airport.code}>
                            {airport.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="to-select" className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                        To (Arrival Hub)
                      </label>
                      <select
                        id="to-select"
                        value={toLocation}
                        onChange={(e) => setToLocation(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-gray-800 focus:outline-none focus:border-[#004851] bg-white cursor-pointer"
                      >
                        {AIRPORTS.map((airport) => (
                          <option key={airport.code} value={airport.code}>
                            {airport.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Travel Dates */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="start-dt" className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                        Journey Date
                      </label>
                      <div className="relative">
                        <input 
                          id="start-dt"
                          type="date" 
                          required
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-gray-800 focus:outline-none focus:border-[#004851] pr-3"
                        />
                      </div>
                    </div>
                    {travelType === 'round_trip' && (
                      <div className="space-y-1 animate-fade-in">
                        <label htmlFor="end-dt" className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                          Return Date
                        </label>
                        <div className="relative">
                          <input 
                            id="end-dt"
                            type="date" 
                            required={travelType === 'round_trip'}
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-gray-800 focus:outline-none focus:border-[#004851]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Real-time suggested filename output box */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1 text-left max-w-full overflow-hidden">
                    <p className="text-[10px] font-mono font-bold uppercase text-slate-500">Dynamic Compliance Filename</p>
                    <p className="text-xs font-mono text-[#004851] break-all break-words overflow-hidden text-ellipsis block w-full font-bold">
                      {getSuggestedFilename(selectedFile)}
                    </p>
                    <p className="text-[9px] text-[#009fad] italic font-mono leading-none">
                      (Server will automatically finalize file under this structured key)
                    </p>
                  </div>

                </div>

                {/* Upload drag-and-drop zone */}
                <div className="flex flex-col justify-stretch">
                  <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Upload Boarding Pass (PDF / Image)
                  </span>

                  <div 
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex-1 border-2 border-dashed rounded flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-colors ${
                      selectedFile 
                        ? 'border-emerald-400 bg-[#f4fef8]' 
                        : fileError 
                          ? 'border-rose-400 bg-rose-50/50' 
                          : 'border-slate-300 bg-slate-50 hover:bg-slate-100/50'
                    }`}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden" 
                      accept="image/png, image/jpeg, image/jpg, application/pdf"
                    />

                    {selectedFile ? (
                      <div className="space-y-3">
                        <div className="p-2 bg-emerald-100 text-emerald-800 rounded-full w-fit mx-auto">
                          <FileCheck className="w-8 h-8" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-gray-800 break-all">{selectedFile.name}</p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {(selectedFile.size / 1024).toFixed(1)} KB (Legitimate Size)
                          </p>
                        </div>
                        <span className="text-[9px] font-bold font-mono uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                          Success ✓
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="p-3 bg-slate-200 text-slate-600 rounded-full w-fit mx-auto">
                          <UploadCloud className="w-8 h-8 animate-bounce" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-gray-700">Drag file here or click to browse</p>
                          <p className="text-[9.5px] text-gray-400">PDF, PNG, JPEG formats up to 200 KB</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {fileError && (
                    <div className="mt-2 text-[10px] text-rose-600 flex items-start gap-1 font-mono">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{fileError}</span>
                    </div>
                  )}
                </div>

              </form>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 flex justify-end">
              <button
                type="submit"
                onClick={handleSubmit}
                disabled={submitting || !fromLocation || !toLocation || !startDate || !selectedFile}
                className={`flex items-center gap-2 font-bold font-mono text-[10.5px] uppercase tracking-wider py-2.5 px-6 rounded shadow-xs cursor-pointer text-white transition-all ${
                  submitting || !fromLocation || !toLocation || !startDate || !selectedFile
                    ? 'bg-gray-300 cursor-not-allowed text-gray-100 border border-gray-200'
                    : 'bg-[#004851] hover:bg-[#003c44] border border-[#004851]'
                }`}
              >
                {submitting ? 'Archiving to database...' : 'Register Travel Receipt'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* VIEW 2: HISTORY LIST */}
        {activeTab === 'history' && (
          <div className="space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-3 flex justify-between items-center">
                <div>
                  <h3 className="font-extrabold text-[#002d33] text-sm uppercase font-mono tracking-tight">
                    My Registered Boarding Passes
                  </h3>
                  <p className="text-[10.5px] text-gray-400">
                    Your personal historic travel ticket records and verification tracking.
                  </p>
                </div>
                <div className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.75 rounded-full border border-slate-200">
                  Total uploads: {tickets.filter(t => t.userId === currentUser.id).length}
                </div>
              </div>

              {loading ? (
                <div className="py-20 text-center text-xs font-mono text-gray-400">
                  Contacting database records...
                </div>
              ) : tickets.filter(t => t.userId === currentUser.id).length === 0 ? (
                <div className="py-16 text-center space-y-3 bg-slate-50 border border-slate-150 rounded">
                  <Info className="w-8 h-8 text-slate-450 mx-auto" />
                  <p className="text-xs font-bold text-gray-550">No travel tickets cataloged yet.</p>
                  <p className="text-[10px] text-gray-400 max-w-xs mx-auto">
                    Once you complete a work journey, fill up your travel details in the "Upload Pass" tab.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-100 rounded">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[#004851] font-bold font-mono tracking-wider uppercase text-[9.5px]">
                        <th className="p-3">JOURNEY / DATE</th>
                        <th className="p-3">TYPE</th>
                        <th className="p-3">SUGGESTED NAME / FILE</th>
                        <th className="p-3">STATUS</th>
                        <th className="p-3 text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tickets.filter(t => t.userId === currentUser.id).map(ticket => (
                        <tr key={ticket.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-3 space-y-1">
                            <div className="flex items-center gap-1.5 font-bold text-gray-800">
                              <span className="uppercase text-[#004851]">{ticket.fromLocation}</span>
                              <ArrowRight className="w-2.5 h-2.5 text-gray-400" />
                              <span className="uppercase text-[#004851]">{ticket.toLocation}</span>
                            </div>
                            <div className="text-[9.5px] text-gray-450 font-mono flex items-center gap-1.5">
                              <Calendar className="w-3 h-3 text-gray-400" />
                              <span>{ticket.startDate} {ticket.endDate ? `to ${ticket.endDate}` : ''}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className={`text-[9px] font-bold font-mono uppercase px-1.5 py-0.5 rounded ${
                              ticket.travelType === 'round_trip' 
                                ? 'bg-indigo-50 border border-indigo-200 text-indigo-700' 
                                : 'bg-slate-100 border border-slate-200 text-slate-800'
                            }`}>
                              {ticket.travelType === 'round_trip' ? 'Round Trip' : 'One Way'}
                            </span>
                          </td>
                          <td className="p-3 max-w-[180px] sm:max-w-[220px] overflow-hidden">
                            <div className="space-y-1 w-full overflow-hidden">
                              <p className="font-mono text-[10.5px] font-bold text-teal-800 truncate block w-full overflow-hidden text-ellipsis whitespace-nowrap" title={ticket.uploadedFileName}>
                                {ticket.uploadedFileName}
                              </p>
                              <div className="flex flex-col gap-1">
                                <p className="text-[9.5px] text-slate-400 font-mono">
                                  {(ticket.fileSize / 1024).toFixed(1)} KB ({ticket.contentType?.split('/').pop()?.toUpperCase()})
                                </p>
                                {ticket.googleDriveUrl && (
                                  <a 
                                    href={ticket.googleDriveUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="inline-flex items-center gap-1.5 text-[9px] font-bold font-mono text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/50 px-1.5 py-0.5 rounded transition-colors w-fit"
                                  >
                                    <HardDrive className="w-2.5 h-2.5 text-emerald-600" /> View on Google Drive
                                  </a>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            {ticket.status === 'approved' ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold font-mono uppercase bg-emerald-50 border border-emerald-200 text-emerald-800 px-1.5 py-0.5 rounded">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Verified
                                </span>
                                {ticket.approvedBy && (
                                  <p className="text-[8.5px] text-slate-450 font-mono">Verified by {ticket.approvedBy}</p>
                                )}
                              </div>
                            ) : ticket.status === 'rejected' ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold font-mono uppercase bg-rose-50 border border-rose-200 text-rose-800 px-1.5 py-0.5 rounded">
                                  <XCircle className="w-3 h-3 text-rose-600" /> Rejected
                                </span>
                                {ticket.remarks && (
                                  <p className="text-[9px] text-rose-600 italic bg-rose-50/50 p-1 rounded border border-rose-100 max-w-[170px] leading-snug">
                                    "{ticket.remarks}"
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[9px] font-bold font-mono uppercase bg-amber-50 border border-amber-200 text-amber-800 px-1.5 py-0.5 rounded">
                                <Clock className="w-3 h-3 text-amber-600" /> Pending
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setPreviewTicket(ticket)}
                                className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold font-mono text-[9.5px] uppercase py-1 px-2 border border-slate-200 rounded cursor-pointer leading-none"
                              >
                                View
                              </button>
                              <button
                                onClick={() => downloadTicketData(ticket)}
                                className="bg-teal-50 hover:bg-teal-100 text-[#004851] font-bold font-mono text-[9.5px] uppercase py-1 px-2 border border-teal-200 rounded cursor-pointer leading-none"
                                title="Download and save formatted local copy"
                              >
                                <Download className="w-3 h-3" />
                              </button>
                              {ticket.status === 'pending' && (
                                <button
                                  onClick={() => handleDeleteTicket(ticket.id)}
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold font-mono text-[9.5px] uppercase py-1 px-2 border border-rose-200 rounded cursor-pointer leading-none"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 3: ADMIN REVIEW LIST */}
        {activeTab === 'admin-review' && isAdmin && (
          <div className="space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="font-extrabold text-[#002d33] text-sm uppercase font-mono tracking-tight">
                  Boarding Verification Queue [ADMIN]
                </h3>
                <p className="text-[10.5px] text-gray-400">
                  Review staff journey checklists and verify boarding receipts.
                </p>
              </div>

              {/* Administrative Filter bar */}
              <div className="flex flex-col sm:flex-row gap-3 bg-slate-50 border border-slate-200/60 p-3 rounded">
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-400">
                    <Search className="w-3.5 h-3.5" />
                  </span>
                  <input 
                    type="text"
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder="Search by staff name, team, or file..."
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded text-xs placeholder-gray-400 focus:outline-none focus:border-[#004851]"
                  />
                </div>
                <div className="flex gap-2">
                  <div className="relative">
                    <select
                      value={adminStatusFilter}
                      onChange={(e: any) => setAdminStatusFilter(e.target.value)}
                      className="text-xs bg-white border border-slate-300 rounded py-1.5 px-3 pr-8 focus:outline-none focus:border-[#004851] font-mono"
                    >
                      <option value="all">Status: All Records</option>
                      <option value="pending">Pending Verification</option>
                      <option value="approved">Verified / Approved</option>
                      <option value="rejected">Rejected Only</option>
                    </select>
                  </div>
                  <button 
                    onClick={() => {
                      setAdminSearch('');
                      setAdminStatusFilter('all');
                      fetchTickets();
                    }}
                    className="bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[10.5px] font-bold font-mono uppercase px-3 py-1 rounded cursor-pointer transition-colors"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="py-20 text-center text-xs font-mono text-gray-400">
                  Querying master storage registers...
                </div>
              ) : filteredReviewTickets.length === 0 ? (
                <div className="py-16 text-center space-y-2 bg-slate-50 border border-slate-150 rounded">
                  <Info className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-gray-600">No boarding passes matched your filter query.</p>
                  <p className="text-[10px] text-gray-405 font-mono">Pending verification queue is clear!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReviewTickets.map(ticket => (
                    editingTicketId === ticket.id ? (
                      <div 
                        key={ticket.id} 
                        className="border border-indigo-200 bg-indigo-50/10 rounded-lg p-5 flex flex-col gap-4 animate-fade-in text-left font-sans shadow-xs"
                      >
                        <div className="flex items-center justify-between border-b border-indigo-100 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="bg-indigo-600 text-white text-[9px] font-bold font-mono px-2 py-0.5 rounded uppercase tracking-wide">
                              Editing Record Panel
                            </span>
                            <span className="text-[11px] text-gray-500 font-mono">ID: {ticket.id}</span>
                          </div>
                          <span className="text-xs text-slate-700 font-medium">Owner: <strong className="text-indigo-950 font-bold">{ticket.userName}</strong></span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          <div className="space-y-4">
                            {/* Travel Type selection */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                Travel Journey Scope
                              </label>
                              <div className="flex gap-4">
                                <label className="flex items-center gap-1.5 cursor-pointer selection:bg-transparent">
                                  <input 
                                    type="radio" 
                                    name={`editTravelType-${ticket.id}`}
                                    checked={editTravelType === 'one_way'}
                                    onChange={() => setEditTravelType('one_way')}
                                    className="text-indigo-600 focus:ring-indigo-500 cursor-pointer h-3.5 w-3.5" 
                                  />
                                  <span className="text-xs text-gray-700">One Way</span>
                                </label>
                                <label className="flex items-center gap-1.5 cursor-pointer selection:bg-transparent">
                                  <input 
                                    type="radio" 
                                    name={`editTravelType-${ticket.id}`}
                                    checked={editTravelType === 'round_trip'} 
                                    onChange={() => setEditTravelType('round_trip')}
                                    className="text-indigo-600 focus:ring-indigo-500 cursor-pointer h-3.5 w-3.5" 
                                  />
                                  <span className="text-xs text-gray-700">Round Trip</span>
                                </label>
                              </div>
                            </div>

                            {/* From & To select tags */}
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                  From (Hub)
                                </label>
                                <select
                                  value={editFrom}
                                  onChange={(e) => setEditFrom(e.target.value)}
                                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs text-gray-800 bg-white cursor-pointer focus:border-indigo-500"
                                >
                                  {AIRPORTS.map((airport) => (
                                    <option key={airport.code} value={airport.code}>
                                      {airport.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                  To (Hub)
                                </label>
                                <select
                                  value={editTo}
                                  onChange={(e) => setEditTo(e.target.value)}
                                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs text-gray-800 bg-white cursor-pointer focus:border-indigo-500"
                                >
                                  {AIRPORTS.map((airport) => (
                                    <option key={airport.code} value={airport.code}>
                                      {airport.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Departure & return date pickers */}
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                  Journey Start Date
                                </label>
                                <input 
                                  type="date" 
                                  value={editStartDate}
                                  onChange={(e) => setEditStartDate(e.target.value)}
                                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs text-gray-800 focus:border-indigo-500 font-sans"
                                />
                              </div>
                              {editTravelType === 'round_trip' && (
                                <div className="space-y-1">
                                  <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                    Journey Return Date
                                  </label>
                                  <input 
                                    type="date" 
                                    value={editEndDate}
                                    onChange={(e) => setEditEndDate(e.target.value)}
                                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs text-gray-800 focus:border-indigo-500 font-sans"
                                  />
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="space-y-4">
                            {/* Verification state & size status */}
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                  Register status
                                </label>
                                <select
                                  value={editStatus}
                                  onChange={(e) => setEditStatus(e.target.value)}
                                  className="w-full px-2.5 py-1.5 border border-indigo-200 rounded text-xs text-indigo-950 bg-indigo-50/30 font-bold font-mono cursor-pointer"
                                >
                                  <option value="pending">Pending</option>
                                  <option value="approved">Approved</option>
                                  <option value="rejected">Rejected</option>
                                </select>
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                  Assigned Size
                                </label>
                                <div className="px-2.5 py-2 bg-slate-100 border border-slate-200 text-slate-600 rounded text-xs font-mono select-none">
                                  {(ticket.fileSize / 1024).toFixed(1)} KB
                                </div>
                              </div>
                            </div>

                            {/* Remarks box */}
                            <div className="space-y-1.5">
                              <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                Audit remarks log
                              </label>
                              <textarea
                                value={editRemarks}
                                onChange={(e) => setEditRemarks(e.target.value)}
                                placeholder="Add comments, cancellation notes, or administrative review summary..."
                                className="w-full p-2.5 border border-slate-300 rounded text-xs text-gray-850 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                                rows={2.5}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t border-slate-150 pt-3.5 mt-2">
                          <button
                            type="button"
                            onClick={() => setEditingTicketId(null)}
                            className="px-3.5 py-1.5 bg-slate-150 hover:bg-slate-200 text-slate-700 text-xs font-bold font-mono uppercase rounded transition-all cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={editLoading}
                            onClick={() => handleSaveEdit(ticket.id)}
                            className="px-5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold font-mono uppercase rounded transition-all cursor-pointer shadow-xs disabled:opacity-50"
                          >
                            {editLoading ? 'Saving changes...' : 'Save Ticket details'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div 
                        key={ticket.id} 
                        className={`border rounded p-4 flex flex-col lg:flex-row justify-between gap-4 transition-all hover:bg-slate-50/50 ${
                          ticket.status === 'pending' 
                            ? 'border-amber-250 bg-amber-50/10' 
                            : ticket.status === 'approved' 
                              ? 'border-emerald-150 bg-emerald-50/5' 
                              : 'border-rose-150 bg-rose-50/5'
                        }`}
                      >
                        {/* Left: Metadata details */}
                        <div className="space-y-3 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="bg-[#004851]/10 text-[#004851] text-[10px] font-bold font-mono px-2 py-0.5 rounded border border-[#004851]/15 uppercase tracking-tight">
                              {ticket.userDepartment} Team
                            </span>
                            <span className="text-[11px] text-gray-400 font-mono">ID: {ticket.id}</span>
                            <span className={`text-[9px] font-bold font-mono uppercase px-1.5 py-0.5 rounded ${
                              ticket.status === 'approved' 
                                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' 
                                : ticket.status === 'rejected'
                                  ? 'bg-rose-50 border border-rose-200 text-rose-800'
                                  : 'bg-amber-100 border border-amber-300 text-amber-950 animate-pulse'
                            }`}>
                              {ticket.status.toUpperCase()}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div>
                              <p className="text-gray-400 text-[10px] uppercase font-mono font-bold">Roster Employee</p>
                              <p className="font-bold text-gray-800 uppercase flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5 text-slate-500" />
                                {ticket.userName}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-400 text-[10px] uppercase font-mono font-bold">Route & Dates</p>
                              <p className="font-medium text-gray-700 flex items-center gap-1.5">
                                <Plane className="w-3.5 h-3.5 text-[#f37021]" />
                                <strong className="uppercase">{ticket.fromLocation}</strong>
                                <ArrowRight className="w-2.5 h-2.5" />
                                <strong className="uppercase">{ticket.toLocation}</strong>
                                <span className="text-slate-400">({ticket.travelType === 'round_trip' ? 'Round' : '1-Way'})</span>
                              </p>
                              <p className="text-[10px] text-gray-500 font-mono pl-5">{ticket.startDate}</p>
                            </div>
                          </div>

                          <div className="p-2.5 bg-white border border-slate-200 rounded max-w-xl min-w-0">
                            <p className="text-[10px] uppercase font-mono font-black text-emerald-800 leading-none mb-1">Renamed Compliance File</p>
                            <div className="flex items-center justify-between text-xs gap-3 min-w-0 w-full overflow-hidden">
                              <span className="font-mono text-[11px] font-bold text-teal-950 truncate break-all block flex-1 min-w-0" title={ticket.uploadedFileName}>{ticket.uploadedFileName}</span>
                              <span className="text-[10px] text-gray-400 font-mono whitespace-nowrap shrink-0 border border-slate-100 px-1.5 py-0.5 bg-slate-50">
                                {(ticket.fileSize / 1024).toFixed(1)} KB (Max 200)
                              </span>
                            </div>
                            {ticket.googleDriveUrl && (
                              <div className="mt-1.5 pt-1.5 border-t border-slate-100">
                                <a 
                                  href={ticket.googleDriveUrl} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="inline-flex items-center gap-1 text-[9.5px] font-bold font-mono text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/50 px-2 py-0.5 rounded transition-all"
                                >
                                  <HardDrive className="w-3 h-3 text-emerald-600" /> Backed up on Google Drive (Click to View)
                                </a>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex flex-col justify-between items-end w-full lg:w-[260px] border-t lg:border-t-0 lg:border-l border-slate-200 pt-3 lg:pt-0 lg:pl-4">
                          <div className="space-y-2 w-full text-left">
                            <button
                              onClick={() => setPreviewTicket(ticket)}
                              className="w-full bg-slate-900 text-white hover:bg-slate-800 font-bold font-mono text-[10px] uppercase py-2 px-3 tracking-wider rounded text-center cursor-pointer transition-colors"
                            >
                              Browse Boarding Document
                            </button>

                            {ticket.status === 'pending' ? (
                              <div className="space-y-1.5">
                                <textarea
                                  value={adminRemarks[ticket.id] || ''}
                                  onChange={(e) => setAdminRemarks(prev => ({ ...prev, [ticket.id]: e.target.value }))}
                                  placeholder="Audit logs remarks (mandatory for rejections)..."
                                  className="w-full p-2 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#004851]/40"
                                  rows={2}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    disabled={adminActioning === ticket.id}
                                    onClick={() => handleAdminVerify(ticket.id, 'approved')}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-mono text-[9px] uppercase tracking-wider py-1.5 px-2 rounded cursor-pointer select-none text-center"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    disabled={adminActioning === ticket.id}
                                    onClick={() => handleAdminVerify(ticket.id, 'rejected')}
                                    className="bg-rose-605 hover:bg-rose-700 text-white font-bold font-mono text-[9px] uppercase tracking-wider py-1.5 px-2 rounded cursor-pointer select-none text-center"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="p-2 bg-slate-50 border border-slate-150 rounded space-y-1 text-left mt-2">
                                <p className="text-[9.5px] font-mono font-bold text-gray-500 uppercase leading-none">Decision Audit Context</p>
                                {ticket.approvedBy && (
                                  <p className="text-[10px] text-gray-700 font-bold">By: {ticket.approvedBy}</p>
                                )}
                                {ticket.remarks && (
                                  <p className="text-[10.5px] text-gray-500 italic">"Remarks: {ticket.remarks}"</p>
                                )}
                                {ticket.approvalDate && (
                                  <p className="text-[8.5px] text-slate-400 font-mono">{new Date(ticket.approvalDate).toLocaleString()}</p>
                                )}
                              </div>
                            )}

                            {/* Administrative Edit & Delete Controls strip */}
                            <div className="mt-3 pt-2.5 border-t border-dashed border-slate-200 flex items-center justify-end gap-1.5 w-full">
                              <span className="text-[8.5px] font-bold font-mono text-slate-400 mr-auto uppercase tracking-wide">DB CONTROL:</span>
                              <button
                                onClick={() => startEditing(ticket)}
                                className="bg-sky-50 hover:bg-sky-100 text-sky-800 font-bold font-mono text-[9.5px] uppercase py-1 px-2 border border-sky-200 rounded cursor-pointer leading-none flex items-center gap-1"
                                title="Edit ticket metadata record fields"
                              >
                                ✏️ Edit
                              </button>
                              <button
                                onClick={() => handleDeleteTicket(ticket.id)}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold font-mono text-[9.5px] uppercase py-1 px-2 border border-rose-200 rounded cursor-pointer leading-none flex items-center gap-1"
                                title="Permanently delete boarding pass registration from database"
                              >
                                🗑️ Delete
                              </button>
                            </div>
                          </div>
                        </div>

                      </div>
                    )
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          /* TICKET ANALYTICS IN-APP DASHBOARD */
          <div className="space-y-6 text-xs text-left animate-fade-in font-sans text-slate-800">
            {/* Header banner */}
            <div className="bg-white border border-gray-150 p-4 rounded-xl shadow-xs">
              <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <Plane className="w-5 h-5 text-emerald-600 animate-pulse" />
                Travel Tickets & Booking Stats
              </h2>
              <p className="text-[10px] text-gray-400 mt-1">
                Local micro-analytics tracking ticket uploads, clearance ratios, and top route metrics.
              </p>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-2.5 sm:gap-3 min-w-0 overflow-hidden">
                <div className="p-3 bg-emerald-50 rounded-lg text-[#004851] shrink-0">
                  <Plane className="w-5 h-5 text-[#f37021]" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <span className="text-[10px] text-gray-400 font-mono block uppercase truncate" title="Total Documented Passes">Total Documented Passes</span>
                  <strong className="text-gray-800 text-xs sm:text-sm md:text-base font-mono block" title={`${tickets.length} Saved`}>{tickets.length} Saved</strong>
                </div>
              </div>

              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-2.5 sm:gap-3 min-w-0 overflow-hidden">
                <div className="p-3 bg-teal-50 rounded-lg text-emerald-705 shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <span className="text-[10px] text-gray-400 font-mono block uppercase truncate" title="Verify Approved ratio">Verify Approved ratio</span>
                  <strong className="text-emerald-700 text-xs sm:text-sm md:text-base font-mono block" title={`${tickets.filter(t => t.status === 'approved').length} cleared`}>
                    {tickets.filter(t => t.status === 'approved').length} cleared
                  </strong>
                </div>
              </div>

              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-2.5 sm:gap-3 min-w-0 overflow-hidden">
                <div className="p-3 bg-rose-50 rounded-lg text-rose-600 shrink-0">
                  <XCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <span className="text-[10px] text-gray-400 font-mono block uppercase truncate" title="Rejected Passes">Rejected Passes</span>
                  <strong className="text-rose-600 text-xs sm:text-sm md:text-base font-mono block" title={`${tickets.filter(t => t.status === 'rejected').length} items`}>{tickets.filter(t => t.status === 'rejected').length} items</strong>
                </div>
              </div>

              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-2.5 sm:gap-3 min-w-0 overflow-hidden">
                <div className="p-3 bg-amber-50 rounded-lg text-amber-600 shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <span className="text-[10px] text-gray-400 font-mono block uppercase truncate" title="Awaiting admin review">Awaiting admin review</span>
                  <strong className="text-amber-800 text-xs sm:text-sm md:text-base font-mono animate-pulse block" title={`${tickets.filter(t => t.status === 'pending').length} pending`}>{tickets.filter(t => t.status === 'pending').length} pending</strong>
                </div>
              </div>

            </div>

            {/* Split analytics info card */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Travel Type proportion metric */}
              <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs space-y-4">
                <h3 className="font-bold text-gray-800 text-xs uppercase tracking-wider font-mono text-[#004851]">Ticket Types ratio</h3>
                <div className="space-y-3.5 pt-1">
                  {/* One-way ratio */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-gray-750">One Way Flight Passes</span>
                      <span className="text-gray-500 font-mono font-bold">
                        {tickets.filter(t => t.travelType === 'one_way').length} ({tickets.length ? Math.round((tickets.filter(t => t.travelType === 'one_way').length / tickets.length) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-[#004851] h-full rounded-full transition-all" style={{ width: `${tickets.length ? (tickets.filter(t => t.travelType === 'one_way').length / tickets.length) * 100 : 0}%` }}></div>
                    </div>
                  </div>

                  {/* Round trip ratio */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-gray-750">Round-Trip Flight Passes</span>
                      <span className="text-gray-500 font-mono font-bold">
                        {tickets.filter(t => t.travelType === 'round_trip').length} ({tickets.length ? Math.round((tickets.filter(t => t.travelType === 'round_trip').length / tickets.length) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-[#f37021] h-full rounded-full transition-all" style={{ width: `${tickets.length ? (tickets.filter(t => t.travelType === 'round_trip').length / tickets.length) * 100 : 0}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Transit Destinations breakdown */}
              <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs space-y-3">
                <h3 className="font-bold text-gray-800 text-xs uppercase tracking-wider font-mono text-[#004851]">Active Sector Routes</h3>
                
                {tickets.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">No tickets scheduled yet.</p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto divide-y divide-gray-50">
                    {Array.from(new Set(tickets.map(t => `${t.fromLocation} → ${t.toLocation}`))).slice(0, 5).map((route, idx) => {
                      const count = tickets.filter(t => `${t.fromLocation} → ${t.toLocation}` === route).length;
                      return (
                        <div key={idx} className="flex justify-between items-center py-1.5 hover:bg-slate-50/50">
                          <span className="font-mono text-xs font-bold text-[#004851] uppercase">{route}</span>
                          <span className="text-xs font-bold font-mono text-gray-650 bg-slate-100 px-2.5 py-0.5 rounded-full">{count} Tickets</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

            {/* Inbound Reports redirection footer banner */}
            {onNavigateToReports && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-[#004851] text-[11px] uppercase tracking-wider font-mono">Consolidated Tickets & Boarding Printout Sheets</h4>
                  <p className="text-[10px] text-gray-450 mt-1">Generate dynamic staff billing Excel files, compute travel ticket expenditure summaries, and print audit registers?</p>
                </div>
                <button
                  onClick={() => onNavigateToReports('tickets')}
                  className="inline-flex items-center gap-1 bg-[#004851] text-white hover:bg-[#003c44] font-bold text-xs px-3.5 py-2 rounded-lg cursor-pointer transition-all shadow-xs shrink-0"
                >
                  Open Central Analytics Dashboard →
                </button>
              </div>
            )}

          </div>
        )}



      </div>

      {/* COMPLIANT LIGHTBOX IMAGE PREVIEW MODAL */}
      {previewTicket && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border text-left border-slate-200 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            
            {/* Modal header */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase font-mono font-bold text-amber-400">Boarding Document Preview</p>
                <h4 className="font-bold text-xs uppercase font-mono tracking-tight text-white line-clamp-1">
                  {previewTicket.uploadedFileName}
                </h4>
              </div>
              <button 
                onClick={() => setPreviewTicket(null)}
                className="text-gray-400 hover:text-white font-bold font-mono text-xs p-1 bg-slate-800 rounded cursor-pointer outline-none"
              >
                CLOSE [X]
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex-1 overflow-y-auto max-h-[60vh] bg-slate-100 flex items-center justify-center border-b border-gray-200">
              {previewTicket.contentType?.includes('pdf') || previewTicket.fileData.startsWith('data:application/pdf') || previewTicket.fileData.endsWith('.pdf') || previewTicket.uploadedFileName.toLowerCase().endsWith('.pdf') ? (
                <div className="text-center p-10 space-y-4 w-full">
                  <FileText className="w-16 h-16 text-slate-450 mx-auto" />
                  <p className="text-xs font-bold text-gray-750">PDF Document Cataloged</p>
                  <p className="text-[10.5px] text-gray-500 max-w-xs mx-auto font-mono bg-white p-2.5 rounded border">
                    {previewTicket.uploadedFileName}
                  </p>
                  <button
                    onClick={() => downloadTicketData(previewTicket)}
                    className="bg-slate-900 hover:bg-slate-850 text-white text-[10.5px] font-bold font-mono uppercase px-4 py-2 rounded-full cursor-pointer transition-colors"
                  >
                    Download PDF File
                  </button>
                </div>
              ) : (
                <img 
                  src={previewTicket.fileData} 
                  alt="Staff Boarding Receipt"
                  className="max-w-full max-h-[50vh] object-contain rounded shadow-lg border border-slate-200"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
              <div className="space-y-0.75">
                <p className="font-medium text-gray-800">
                  Journey: <strong className="uppercase">{previewTicket.fromLocation}</strong> to <strong className="uppercase">{previewTicket.toLocation}</strong>
                </p>
                <p className="text-[10.5px] font-mono text-gray-500">
                  Staff: {previewTicket.userName} ({previewTicket.userDepartment}) | {(previewTicket.fileSize / 1024).toFixed(1)} KB
                </p>
              </div>
              <div className="flex gap-2 w-full sm:w-auto justify-end">
                {previewTicket.googleDriveUrl && (
                  <a
                    href={previewTicket.googleDriveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-mono text-[10px] uppercase px-4 py-2.5 rounded cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    Open on Drive
                  </a>
                )}
                <button
                  onClick={() => downloadTicketData(previewTicket)}
                  className="bg-[#004851] hover:bg-[#00363d] text-white font-bold font-mono text-[10px] uppercase px-4 py-2.5 rounded cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Content
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* COMPLIANT LIGHTBOX CUSTOM CONFIRM DELETE MODAL */}
      {confirmDeleteId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border text-left border-red-200 rounded-lg max-w-sm w-full overflow-hidden flex flex-col shadow-2xl">
            
            {/* Modal header */}
            <div className="bg-red-700 text-white p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase font-mono font-bold text-red-200">Permanent Purge</p>
                <h4 className="font-bold text-xs uppercase font-mono tracking-tight text-white">
                  Confirm Record Deletion
                </h4>
              </div>
              <button 
                onClick={() => setConfirmDeleteId(null)}
                className="text-red-200 hover:text-white font-bold font-mono text-xs p-1 bg-red-800 rounded cursor-pointer outline-none"
              >
                CLOSE [X]
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 bg-white space-y-3">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-rose-50 text-rose-700 rounded-full shrink-0">
                  <Trash2 className="w-5 h-5 text-rose-600" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-gray-800">Are you absolutely sure?</p>
                  <p className="text-[11px] text-gray-500 leading-relaxed font-sans">
                    This travel ticket record will be permanently deleted from the persistent database archives. This operation is irreversible.
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2 text-xs">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="bg-white hover:bg-slate-100 text-slate-700 font-bold font-mono text-[10px] uppercase py-2 px-3 border border-slate-200 rounded cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="bg-red-600 hover:bg-red-700 text-white font-bold font-mono text-[10px] uppercase py-2 px-3 border border-red-700 rounded cursor-pointer transition-colors"
              >
                Permanently Delete
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
