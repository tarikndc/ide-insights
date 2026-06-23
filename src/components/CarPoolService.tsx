import React, { useState, useEffect } from 'react';
import { 
  Car, Calendar, Clock, Compass, Plus, Search, Users, AlertTriangle, 
  CheckCircle2, User, MapPin, Wrench, Check, X, FileText, RefreshCw, AlertCircle, Trash2, Printer,
  BarChart3, FileSpreadsheet
} from 'lucide-react';
import { Vehicle, VehicleBooking } from '../types';

interface CarPoolServiceProps {
  currentUser: {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'user';
    department: string;
  };
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<any>;
  onNavigateToReports?: (subTab: 'inventory' | 'requisitions' | 'lowstock' | 'department' | 'user' | 'carpool' | 'tickets') => void;
}

export default function CarPoolService({ currentUser, fetchWithAuth, onNavigateToReports }: CarPoolServiceProps) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<VehicleBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Auto-clear local fleet notifications once operations complete
  React.useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  React.useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // View States
  const [activeSubTab, setActiveSubTab] = useState<'vehicles' | 'bookings' | 'request' | 'reports'>('vehicles');
  const [bookingFilter, setBookingFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Booking Form State
  const [reqVehicleId, setReqVehicleId] = useState('');
  const [reqPurpose, setReqPurpose] = useState('');
  const [reqFrom, setReqFrom] = useState('Dhaka Office');
  const [reqTo, setReqTo] = useState('');
  const [reqTravelType, setReqTravelType] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [reqStartDate, setReqStartDate] = useState('');
  const [reqEndDate, setReqEndDate] = useState('');
  const [reqStartTime, setReqStartTime] = useState('09:00');
  const [reqEndTime, setReqEndTime] = useState('17:00');
  const [reqremarks, setReqRemarks] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Booking Real-time Warning state
  const [timeWarning, setTimeWarning] = useState<string | null>(null);

  // Admin evaluation state
  const [evaluatingBooking, setEvaluatingBooking] = useState<VehicleBooking | null>(null);
  const [evaluationRemarks, setEvaluationRemarks] = useState('');
  const [processingAction, setProcessingAction] = useState(false);

  // Admin Vehicle Edit state
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [editDetails, setEditDetails] = useState('');
  const [editSeating, setEditSeating] = useState<number>(5);
  const [editStatus, setEditStatus] = useState<'available' | 'maintenance' | 'booked' | 'inactive'>('available');

  // Admin Create Vehicle Form state
  const [showAddCarModal, setShowAddCarModal] = useState(false);
  const [addCarId, setAddCarId] = useState('');
  const [addCarDetails, setAddCarDetails] = useState('');
  const [addCarSeating, setAddCarSeating] = useState<number>(5);
  const [addCarAssetGroup, setAddCarAssetGroup] = useState('Vehicle');

  // Print Preview state
  const [printingBooking, setPrintingBooking] = useState<VehicleBooking | null>(null);

  // Memoized statistics for inside-module vehicle reports
  const vehicleStats = React.useMemo(() => {
    const total = vehicles.length;
    const available = vehicles.filter(v => v.status === 'available').length;
    const maintenance = vehicles.filter(v => v.status === 'maintenance').length;
    const booked = vehicles.filter(v => v.status === 'booked').length;
    return { total, available, maintenance, booked };
  }, [vehicles]);

  const bookingStats = React.useMemo(() => {
    const approved = bookings.filter(b => b.status === 'approved' || b.status === 'completed').length;
    const pending = bookings.filter(b => b.status === 'pending').length;
    const rejected = bookings.filter(b => b.status === 'rejected').length;
    const cancelled = bookings.filter(b => b.status === 'cancelled').length;
    return { approved, pending, rejected, cancelled };
  }, [bookings]);

  const travelTypeBreakdown = React.useMemo(() => {
    let inside = 0;
    let outside = 0;
    bookings.forEach(b => {
      const type = b.travelType || (b.toLocation && b.toLocation.toLowerCase().includes('dhaka') ? 'inside_dhaka' : 'outside_dhaka');
      if (type === 'inside_dhaka') inside++;
      else outside++;
    });
    return { inside, outside };
  }, [bookings]);

  const loadPoolData = async () => {
    setLoading(true);
    setError(null);
    try {
      const liveVehicles = await fetchWithAuth('/api/vehicles');
      setVehicles(liveVehicles);

      const liveBookings = await fetchWithAuth('/api/vehicles/bookings');
      setBookings(liveBookings);
    } catch (err: any) {
      setError(err.message || 'Failed to download car pool rosters.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPoolData();
  }, []);

  // Recalculate timing advisories / warning checks
  useEffect(() => {
    if (!reqStartDate) {
      setTimeWarning(null);
      return;
    }

    try {
      const now = new Date();
      if (reqTravelType === 'outside_dhaka') {
        const departureDate = new Date(reqStartDate + 'T00:00:00');
        const diffTime = departureDate.getTime() - now.getTime();
        const diffDays = diffTime / (1000 * 60 * 60 * 24);
        
        if (diffDays < 1.95) { // Roughly 2 days
          setTimeWarning('⚠️ Travel Outside Dhaka requires a requisition filed at least 2 days (48 hours) in advance. Administrative approval is subject to audit review.');
        } else {
          setTimeWarning(null);
        }
      } else {
        // inside_dhaka
        const travelDateTimeStr = reqStartDate + 'T' + (reqStartTime || '00:00');
        const departureDateTime = new Date(travelDateTimeStr);
        const diffMs = departureDateTime.getTime() - now.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);

        if (diffHours < 4) {
          setTimeWarning('⚠️ Inside Dhaka bookings require a scheduling lead-time of at least 4 hours. Drivers may not be instantly deployable.');
        } else {
          setTimeWarning(null);
        }
      }
    } catch (e) {
      setTimeWarning(null);
    }
  }, [reqStartDate, reqStartTime, reqTravelType]);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqVehicleId || !reqPurpose || !reqTo || !reqStartDate || !reqEndDate || !reqStartTime || !reqEndTime) {
      setError('Please fill in all vehicle requisition fields.');
      return;
    }

    setFormSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await fetchWithAuth('/api/vehicles/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          vehicleId: reqVehicleId,
          purpose: reqPurpose,
          fromLocation: reqFrom,
          toLocation: reqTo,
          destination: reqTo,
          travelType: reqTravelType,
          startDate: reqStartDate,
          endDate: reqEndDate,
          startTime: reqStartTime,
          endTime: reqEndTime,
          remarks: reqremarks
        })
      });

      setSuccess('Vehicle request submitted successfully! Pending supervisor evaluation.');
      // Reset form
      setReqVehicleId('');
      setReqPurpose('');
      setReqFrom('Dhaka Office');
      setReqTo('');
      setReqStartDate('');
      setReqEndDate('');
      setReqStartTime('09:00');
      setReqEndTime('17:00');
      setReqRemarks('');
      setTimeWarning(null);
      
      // Load updated data
      await loadPoolData();
      setActiveSubTab('bookings');
    } catch (err: any) {
      setError(err.message || 'Failed to file auto request.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleEvaluateBooking = async (bookingId: string, status: 'approved' | 'rejected' | 'cancelled' | 'completed') => {
    setProcessingAction(true);
    setError(null);
    setSuccess(null);

    try {
      await fetchWithAuth(`/api/vehicles/bookings/${bookingId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status,
          remarks: evaluationRemarks
        })
      });

      setSuccess(`Booking ${bookingId} has been marked as ${status.toUpperCase()} successfully.`);
      setEvaluatingBooking(null);
      setEvaluationRemarks('');
      await loadPoolData();
    } catch (err: any) {
      setError(err.message || 'Failed to update transaction state.');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addCarId || !addCarDetails || !addCarSeating) {
      setError('Please enter unique Asset ID, details, and seating capacity.');
      return;
    }

    setProcessingAction(true);
    setError(null);
    setSuccess(null);

    try {
      await fetchWithAuth('/api/vehicles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: addCarId,
          details: addCarDetails,
          seatingCapacity: Number(addCarSeating),
          assetGroup: addCarAssetGroup
        })
      });

      setSuccess(`Successfully registered new vehicle asset: ${addCarId}`);
      setShowAddCarModal(false);
      setAddCarId('');
      setAddCarDetails('');
      setAddCarSeating(5);
      await loadPoolData();
    } catch (err: any) {
      setError(err.message || 'Failed to register brand new vehicle.');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleUpdateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle) return;

    setProcessingAction(true);
    setError(null);
    setSuccess(null);

    try {
      await fetchWithAuth(`/api/vehicles/${editingVehicle.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          details: editDetails,
          seatingCapacity: editSeating,
          status: editStatus
        })
      });

      setSuccess(`Vehicle specs for ${editingVehicle.id} updated successfully.`);
      setEditingVehicle(null);
      await loadPoolData();
    } catch (err: any) {
      setError(err.message || 'Failed to update vehicle record.');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleDeleteVehicle = async (vehicleId: string) => {
    if (!window.confirm(`Are you absolutely sure you want to permanently delete vehicle ID "${vehicleId}" from active pool inventory?`)) {
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await fetchWithAuth(`/api/vehicles/${vehicleId}`, {
        method: 'DELETE'
      });

      setSuccess(`Successfully wiped vehicle ${vehicleId} from fleet registry.`);
      await loadPoolData();
    } catch (err: any) {
      setError(err.message || 'Failed to delete vehicle record.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrintWindow = () => {
    window.print();
  };

  // Filter bookings list
  const filteredBookings = bookings.filter(b => {
    // 1. Tab Status Filter
    if (bookingFilter !== 'all' && b.status !== bookingFilter) return false;

    // 2. Query Search Filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchVehicle = b.vehicleId.toLowerCase().includes(q) || b.vehicleDetails.toLowerCase().includes(q);
      const matchPl = b.purpose.toLowerCase().includes(q) || (b.toLocation && b.toLocation.toLowerCase().includes(q)) || (b.destination && b.destination.toLowerCase().includes(q));
      const matchUser = b.userName.toLowerCase().includes(q) || b.userDepartment.toLowerCase().includes(q);
      const matchTravelType = b.travelType && b.travelType.toLowerCase().includes(q);
      if (!matchVehicle && !matchPl && !matchUser && !matchTravelType) return false;
    }

    return true;
  });

  return (
    <div className="space-y-6 text-xs text-brand-ink">
      
      {/* Header Banner Area */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-[#004851]/10 text-[#004851] rounded-lg">
              <Car className="w-5 h-5 text-[#f37021]" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold font-sans-brand text-[#004851] tracking-tight">Car Pool & Fleet Scheduling</h1>
              <p className="text-gray-500 text-[11px] mt-0.5">Securely request work vehicles, manage travel plans, & configure seating limits.</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentUser.role === 'admin' && (
            <button
              onClick={() => {
                setError(null);
                setSuccess(null);
                setShowAddCarModal(true);
              }}
              className="px-3.5 py-1.5 bg-[#f37021] hover:bg-[#d95c14] text-white font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Register New Car
            </button>
          )}

          <button
            onClick={loadPoolData}
            disabled={loading}
            className="px-3.5 py-1.5 border border-gray-200 bg-white hover:bg-gray-50 rounded-lg text-gray-700 font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Reload Pool
          </button>
        </div>
      </div>

      {/* Mini Alert ticker */}
      {(error || success) && (
        <div className="font-sans print:hidden">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-950 font-medium rounded-lg flex items-center justify-between gap-2 animate-in slide-in-from-top-1">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span><strong>[Fleet Error]</strong> {error}</span>
              </div>
              <button onClick={() => setError(null)} className="text-gray-400 hover:text-gray-700 font-bold px-1 py-0.5 cursor-pointer">✕</button>
            </div>
          )}
          {success && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-950 font-medium rounded-lg flex items-center justify-between gap-2 animate-in slide-in-from-top-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span><strong>[Fleet Success]</strong> {success}</span>
              </div>
              <button onClick={() => setSuccess(null)} className="text-gray-400 hover:text-gray-700 font-bold px-1 py-0.5 cursor-pointer">✕</button>
            </div>
          )}
        </div>
      )}

      {/* Tab Room */}
      <div className="flex border-b border-gray-150 p-0.5 bg-slate-50 rounded-lg shrink-0 w-max overflow-hidden font-sans print:hidden">
        <button
          onClick={() => { setActiveSubTab('vehicles'); setError(null); setSuccess(null); }}
          className={`px-4 py-2 font-bold text-[11px] rounded transition-all cursor-pointer ${
            activeSubTab === 'vehicles' ? 'bg-[#004851] text-white shadow-xs' : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
          }`}
        >
          🚘 Registered Fleet Log (Row View)
        </button>
        <button
          onClick={() => { setActiveSubTab('bookings'); setError(null); setSuccess(null); }}
          className={`px-4 py-2 font-bold text-[11px] rounded transition-all cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === 'bookings' ? 'bg-[#004851] text-white shadow-xs' : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
          }`}
        >
          🗓️ {currentUser.role === 'admin' ? 'All Booking Schedules' : 'My Travel Requests'}
          {currentUser.role === 'admin' && bookings.filter(b => b.status === 'pending').length > 0 && (
            <span className="bg-[#f37021] text-white text-[9px] px-1.5 rounded-full font-mono font-bold animate-pulse">
              {bookings.filter(b => b.status === 'pending').length}
            </span>
          )}
        </button>
        <button
          onClick={() => { setActiveSubTab('request'); setError(null); setSuccess(null); }}
          className={`px-4 py-2 font-bold text-[11px] rounded transition-all cursor-pointer ${
            activeSubTab === 'request' ? 'bg-[#004851] text-white shadow-xs' : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
          }`}
        >
          📝 Book a Car
        </button>
        <button
          onClick={() => { setActiveSubTab('reports'); setError(null); setSuccess(null); }}
          className={`px-4 py-2 font-bold text-[11px] rounded transition-all cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === 'reports' ? 'bg-[#004851] text-white shadow-xs' : 'text-gray-655 hover:text-gray-900 hover:bg-white/50'
          }`}
        >
          📊 Reports & Fleet Use
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center flex flex-col justify-center items-center font-sans">
          <RefreshCw className="w-8 h-8 text-[#004851] animate-spin mb-3" />
          <p className="text-gray-500 font-medium">Downloading pool configurations, please wait...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: FLEET ROW CONTAINER - ROW/TABLE VIEW ONLY */}
          {activeSubTab === 'vehicles' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center print:hidden">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider font-mono">Active Vehicles Pool Ledger</span>
                <button 
                  onClick={handlePrintWindow} 
                  className="px-3 py-1 bg-slate-100 border border-slate-200 rounded text-gray-700 font-bold hover:bg-slate-250 flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5 text-[#004851]" />
                  Print Roster Sheet
                </button>
              </div>

              {vehicles.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center text-gray-400 font-sans">
                  No registered vehicles found.
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-150 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left font-sans text-xs">
                      <thead className="bg-[#004851]/5 text-[#004851] border-b border-gray-150 font-bold uppercase text-[9px] tracking-wider font-mono">
                        <tr>
                          <th className="p-3">Asset ID / Tag</th>
                          <th className="p-3">Description / Model</th>
                          <th className="p-3 text-center">Seating Capacity</th>
                          <th className="p-3">Asset Type</th>
                          <th className="p-3">Operating Status</th>
                          <th className="p-3 text-right print:hidden">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {vehicles.map((v) => (
                          <tr key={v.id} className="hover:bg-slate-50/55 transition-colors">
                            {/* ID */}
                            <td className="p-3 font-mono font-bold text-gray-700">
                              🏷️ {v.id}
                            </td>

                            {/* Details */}
                            <td className="p-3 font-bold text-gray-800 text-[12px]">
                              {v.details}
                            </td>

                            {/* Seating */}
                            <td className="p-3 font-mono text-center font-bold text-[#004851]">
                              {v.seatingCapacity} Seats
                            </td>

                            {/* Group */}
                            <td className="p-3 text-gray-500 font-medium font-mono uppercase text-[9px]">
                              {v.assetGroup || 'Vehicle'}
                            </td>

                            {/* Status */}
                            <td className="p-3">
                              <span className={`px-2.5 py-1 rounded inline-block text-[9px] font-bold uppercase tracking-wider ${
                                v.status === 'available' ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' :
                                v.status === 'booked' ? 'bg-blue-50 text-blue-700 border border-blue-150' :
                                v.status === 'maintenance' ? 'bg-amber-50 text-amber-700 border border-amber-150' :
                                'bg-zinc-100 text-zinc-650 border border-zinc-200' // inactive
                              }`}>
                                {v.status === 'maintenance' ? '🔧 MAINTENANCE' : v.status.toUpperCase()}
                              </span>
                            </td>

                            {/* Action Tools */}
                            <td className="p-3 text-right print:hidden">
                              <div className="inline-flex gap-2">
                                {currentUser.role === 'admin' && (
                                  <>
                                    <button
                                      onClick={() => {
                                        setEditingVehicle(v);
                                        setEditDetails(v.details);
                                        setEditSeating(v.seatingCapacity);
                                        setEditStatus(v.status || 'available');
                                      }}
                                      className="px-2 py-1 bg-[#004851]/10 text-[#004851] hover:bg-[#004851]/20 font-bold rounded cursor-pointer"
                                      title="Edit details, seating capacity or status"
                                    >
                                      ✏️ Edit Specs
                                    </button>

                                    <button
                                      onClick={() => handleDeleteVehicle(v.id)}
                                      className="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-100 hover:bg-rose-100 font-bold rounded cursor-pointer flex items-center gap-0.5"
                                      title="Delete permanently from vehicle registry"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Delete
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BOOKINGS LIST & LEDGER - ROW VIEW */}
          {activeSubTab === 'bookings' && (
            <div className="space-y-4">
              {/* Filter tools */}
              <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 font-sans print:hidden">
                <div className="flex gap-1.5 flex-wrap shrink-0">
                  {['all', 'pending', 'approved', 'rejected', 'completed', 'cancelled'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setBookingFilter(st)}
                      className={`px-3 py-1.5 text-[9px] font-bold rounded transition-all uppercase cursor-pointer ${
                        bookingFilter === st 
                          ? 'bg-[#f37021] text-white shadow-xs' 
                          : 'bg-slate-50 border border-gray-200 text-gray-650 hover:bg-gray-100'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                  <div className="relative w-full sm:max-w-xs shrink-0">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      placeholder="Search destination, user..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded bg-slate-50/40 focus:outline-hidden focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>

                  <button 
                    onClick={handlePrintWindow} 
                    className="p-1.5 bg-slate-100 border border-slate-200 hover:bg-slate-200 rounded text-gray-700 font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    title="Print current schedule ledger"
                  >
                    <Printer className="w-4 h-4 text-[#004851]" />
                    Print Ledger
                  </button>
                </div>
              </div>

              {/* Grid / Table list */}
              {filteredBookings.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center text-gray-500 font-sans">
                  <span className="text-3xl block mb-2 font-bold text-gray-300">📅</span>
                  <p className="font-bold">No travel records match your criteria.</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">Use the "Book a Car" tab to file standard requisitions.</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-gray-150 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left font-sans text-xs">
                      <thead className="bg-[#004851]/5 text-[#004851] border-b border-gray-150 font-bold uppercase text-[9px] tracking-wider font-mono">
                        <tr>
                          <th className="p-3">Reference ID</th>
                          <th className="p-3">Requested Vehicle</th>
                          <th className="p-3">Requester Employee</th>
                          <th className="p-3">Region Type</th>
                          <th className="p-3">Routes (From ➔ To)</th>
                          <th className="p-3">Schedules (Date & Time)</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right print:hidden">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredBookings.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50/55 transition-colors">
                            {/* Ref */}
                            <td className="p-3 font-mono font-bold text-gray-700">
                              <div>{b.id}</div>
                              <div className="text-[9px] text-gray-400 font-light font-sans mt-0.5">
                                Filed {new Date(b.createdAt).toLocaleDateString()}
                              </div>
                            </td>

                            {/* Vehicle Detail Info */}
                            <td className="p-3">
                              <div className="font-bold text-gray-800">{b.vehicleId}</div>
                              <div className="text-[10px] text-gray-500 truncate max-w-[150px]" title={b.vehicleDetails}>
                                {b.vehicleDetails}
                              </div>
                            </td>

                            {/* Requester detail */}
                            <td className="p-3 font-sans">
                              <div className="font-bold text-[#004851] tracking-tight">{b.userName}</div>
                              <div className="text-[9px] text-gray-500 uppercase tracking-widest font-mono mt-0.5">
                                {b.userDepartment}
                              </div>
                            </td>

                            {/* Travel Region type classification */}
                            <td className="p-3 font-mono">
                              <span className={`px-2 py-0.5 rounded text-[8px] font-bold ${
                                b.travelType === 'outside_dhaka' 
                                  ? 'bg-purple-100 text-purple-900 border border-purple-200' 
                                  : 'bg-teal-50 text-teal-800 border border-teal-100'
                              }`}>
                                {b.travelType === 'outside_dhaka' ? '🚩 OUT OF DHAKA' : '🏡 INSIDE DHAKA'}
                              </span>
                            </td>

                            {/* Destination / details - From -> To routing */}
                            <td className="p-3">
                              <div className="font-bold text-gray-900 flex items-center gap-1 flex-wrap">
                                <span className="text-gray-400 font-mono text-[9px]">From:</span>
                                <span>{b.fromLocation || 'Dhaka Office'}</span>
                                <span className="text-gray-400">➔</span>
                                <span className="text-gray-400 font-mono text-[9px]">To:</span>
                                <span>{b.toLocation || b.destination}</span>
                              </div>
                              <div className="text-[9.5px] text-gray-400 mt-0.5 italic max-w-[200px] truncate" title={b.purpose}>
                                "{b.purpose}"
                              </div>
                            </td>

                            {/* Scheduling schedules */}
                            <td className="p-3 leading-snug">
                              <div className="flex items-center gap-1 font-medium text-gray-700">
                                <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                <span>{b.startDate} to {b.endDate}</span>
                              </div>
                              <div className="flex items-center gap-1 text-[9.5px] text-gray-400 mt-0.5 font-mono">
                                <Clock className="w-3 h-3 text-zinc-300" />
                                <span>{b.startTime} - {b.endTime}</span>
                              </div>
                            </td>

                            {/* Status Pill */}
                            <td className="p-3">
                              <div className="inline-flex flex-col gap-1">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold text-center uppercase tracking-wider ${
                                  b.status === 'pending' ? 'bg-amber-100 text-amber-900' :
                                  b.status === 'approved' ? 'bg-emerald-100 text-emerald-900' :
                                  b.status === 'rejected' ? 'bg-rose-100 text-rose-900' :
                                  b.status === 'completed' ? 'bg-slate-100 text-slate-800' :
                                  'bg-zinc-100 text-zinc-500' // cancelled
                                }`}>
                                  {b.status}
                                </span>
                                {b.approvedBy && (
                                  <span className="text-[8.5px] text-gray-400 italic">
                                    By {b.approvedBy}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Actions bar */}
                            <td className="p-3 text-right print:hidden">
                              <div className="inline-flex gap-1">
                                {/* Print Slip layout popup trigger */}
                                <button
                                  type="button"
                                  onClick={() => setPrintingBooking(b)}
                                  className="p-1 border border-gray-200 hover:bg-gray-100 rounded text-gray-700"
                                  title="Print Requisition Ticket Slip"
                                >
                                  <Printer className="w-3.5 h-3.5 text-[#f37021]" />
                                </button>

                                {/* User Cancel */}
                                {b.status === 'pending' && b.userId === currentUser.id && (
                                  <button
                                    onClick={() => handleEvaluateBooking(b.id, 'cancelled')}
                                    className="px-2 py-1 border border-zinc-300 hover:bg-zinc-100 text-zinc-800 font-bold rounded cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                )}

                                {/* Admin evaluations */}
                                {currentUser.role === 'admin' && b.status === 'pending' && (
                                  <button
                                    onClick={() => {
                                      setEvaluatingBooking(b);
                                      setEvaluationRemarks('');
                                    }}
                                    className="px-2 py-1 bg-[#004851] hover:bg-[#002f35] text-white font-bold rounded cursor-pointer flex items-center gap-0.5"
                                  >
                                    Review
                                  </button>
                                )}

                                {/* Admin complete ongoing booking */}
                                {currentUser.role === 'admin' && b.status === 'approved' && (
                                  <button
                                    onClick={() => handleEvaluateBooking(b.id, 'completed')}
                                    className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded cursor-pointer flex items-center gap-0.5 text-[10px]"
                                  >
                                    Complete
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: BOOK A CAR REQUEST FORM */}
          {activeSubTab === 'request' && (
            <div className="bg-white rounded-xl border border-gray-150 shadow-xs max-w-2xl mx-auto overflow-hidden">
              <div className="px-5 py-4 bg-[#004851] text-white flex items-center gap-2">
                <Car className="w-5 h-5 text-[#f37021]" />
                <div>
                  <h3 className="font-bold text-xs uppercase tracking-wider font-mono">Work Travel Routing requisition</h3>
                  <p className="text-[10px] text-gray-200 mt-0.5">Please fill travel itinerary accurately. Travel policy requirements apply.</p>
                </div>
              </div>

              <form onSubmit={handleCreateBooking} className="p-6 space-y-4 text-left font-sans">
                
                {/* Travel Type Select */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                  <span className="text-[9px] text-gray-400 font-bold uppercase block font-mono">Travel Region Category</span>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                      <input 
                        type="radio" 
                        name="travelType" 
                        checked={reqTravelType === 'inside_dhaka'} 
                        onChange={() => setReqTravelType('inside_dhaka')} 
                        className="text-[#004851] focus:ring-[#004851]"
                      />
                      <span>🏡 Inside Dhaka Metropolitan (Min. 4 hours early)</span>
                    </label>
                    <label className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                      <input 
                        type="radio" 
                        name="travelType" 
                        checked={reqTravelType === 'outside_dhaka'} 
                        onChange={() => setReqTravelType('outside_dhaka')} 
                        className="text-[#004851] focus:ring-[#004851]"
                      />
                      <span>🚩 Outside Dhaka Offices / Districts (Min. 2 days early)</span>
                    </label>
                  </div>
                </div>

                {/* Real-time policy warning banner */}
                {timeWarning && (
                  <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-lg text-amber-900 font-medium flex gap-2 animate-pulse">
                    <AlertTriangle className="w-4 h-4 text-[#f37021] shrink-0" />
                    <span className="text-[11px] leading-snug">{timeWarning}</span>
                  </div>
                )}

                {/* Car select */}
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 font-bold uppercase block">Select Target Vehicle</label>
                  <select
                    required
                    value={reqVehicleId}
                    onChange={(e) => setReqVehicleId(e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-xs bg-white checked:bg-slate-100 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden font-medium"
                  >
                    <option value="">-- Choose available car from roster --</option>
                    {vehicles.filter(v => v.status !== 'inactive').map((v) => (
                      <option 
                        key={v.id} 
                        value={v.id}
                        disabled={v.status === 'maintenance'}
                      >
                        {v.details} ({v.seatingCapacity} seats) - Status: {v.status === 'maintenance' ? '🔧 Maintenace' : v.status === 'booked' ? '🔒 BOOKED (Available as backup)' : '🟢 AVAILABLE'}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Routing info (From & To) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* FROM */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-bold uppercase block">Origin (From)</label>
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
                      <input
                        required
                        type="text"
                        placeholder="e.g. Dhaka HQ Office, Banani"
                        value={reqFrom}
                        onChange={(e) => setReqFrom(e.target.value)}
                        className="w-full pl-8 pr-3 py-2.5 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-1 focus:ring-[#004851]"
                      />
                    </div>
                  </div>

                  {/* TO */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-bold uppercase block">Destination (To)</label>
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 absolute left-2.5 top-3" />
                      <input
                        required
                        type="text"
                        placeholder="e.g. Faridpur Field Office, or Gulshan Site"
                        value={reqTo}
                        onChange={(e) => setReqTo(e.target.value)}
                        className="w-full pl-8 pr-3 py-2.5 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-1 focus:ring-[#004851]"
                      />
                    </div>
                  </div>
                </div>

                {/* Purpose */}
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 font-bold uppercase block">Official Work Purpose</label>
                  <div className="relative">
                    <Compass className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
                    <input
                      required
                      type="text"
                      placeholder="e.g. SDC M&E Testing, Donor Visit, Logistics Delivery Support"
                      value={reqPurpose}
                      onChange={(e) => setReqPurpose(e.target.value)}
                      className="w-full pl-8 pr-3 py-2.5 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-1 focus:ring-[#004851]"
                    />
                  </div>
                </div>

                {/* Date Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-bold uppercase block">Travel Start Date</label>
                    <input
                      required
                      type="date"
                      value={reqStartDate}
                      onChange={(e) => setReqStartDate(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-xs bg-slate-50/45 focus:outline-hidden focus:ring-1 focus:ring-emerald-600 font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-bold uppercase block">Expected Return Date</label>
                    <input
                      required
                      type="date"
                      value={reqEndDate}
                      onChange={(e) => setReqEndDate(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-xs bg-slate-50/45 focus:outline-hidden focus:ring-1 focus:ring-emerald-600 font-bold"
                    />
                  </div>
                </div>

                {/* Time select */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-bold uppercase block">Departure Time</label>
                    <input
                      required
                      type="time"
                      value={reqStartTime}
                      onChange={(e) => setReqStartTime(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-xs focus:outline-hidden font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 font-bold uppercase block">Return Time</label>
                    <input
                      required
                      type="time"
                      value={reqEndTime}
                      onChange={(e) => setReqEndTime(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-xs focus:outline-hidden font-bold"
                    />
                  </div>
                </div>

                {/* Special instructions */}
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 font-bold uppercase block">Passenger Details, Driving Support or Remarks</label>
                  <textarea
                    placeholder="Provide details about driving support requested, number of passengers traveling with, or route checkpoints..."
                    value={reqremarks}
                    onChange={(e) => setReqRemarks(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:outline-hidden focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                <div className="pt-2 border-t border-gray-100 flex justify-end">
                  <button
                    type="submit"
                    disabled={formSubmitting}
                    className="px-6 py-2.5 bg-[#f37021] hover:bg-[#d95c14] text-white font-bold rounded-lg cursor-pointer transition-colors text-xs flex items-center gap-1.5 uppercase tracking-wider shadow-sm"
                  >
                    {formSubmitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Submitting Travel Slip...
                      </>
                    ) : (
                      'Request Car Booking'
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 4: REAL-TIME CAR POOL METRICS & ANALYTICS REPORTS */}
          {activeSubTab === 'reports' && (
            <div className="space-y-6 text-xs font-sans text-[#004851] text-left animate-fade-in">
              
              {/* KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-3">
                  <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                    <Car className="w-5 h-5 text-[#f37021]" />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 font-mono block uppercase">Fleet Registry Assets</span>
                    <strong className="text-gray-800 text-lg font-mono">{vehicleStats.total} Vehicles</strong>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-3">
                  <div className="p-3 bg-teal-50 rounded-lg text-[#004851] shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 font-mono block uppercase">Available Cars</span>
                    <strong className="text-emerald-700 text-lg font-mono">
                      {vehicleStats.available} Free Now
                    </strong>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-3">
                  <div className="p-3 bg-rose-50 rounded-lg text-rose-600 shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 font-mono block uppercase">Under Maintenance</span>
                    <strong className="text-gray-800 text-lg font-mono">
                      {vehicleStats.maintenance} In Garage
                    </strong>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-3">
                  <div className="p-3 bg-amber-50 rounded-lg text-amber-600 shrink-0">
                    <Users className="w-5 h-5 text-amber-700" />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 font-mono block uppercase">Travel Booking slips</span>
                    <strong className="text-gray-800 text-lg font-mono">
                      {bookings.length} Requisitions
                    </strong>
                  </div>
                </div>

              </div>

              {/* Grid split */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Trips approval status layout */}
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs space-y-4">
                  <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-[#f37021]" />
                    Work Travel Requisitions Funnel
                  </h3>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-100">
                      <span className="text-[9px] text-gray-450 font-mono block uppercase font-bold">Approved / Completed</span>
                      <strong className="text-emerald-800 text-base font-mono">{bookingStats.approved} Trips</strong>
                    </div>
                    <div className="bg-amber-50/60 p-3 rounded-lg border border-amber-100">
                      <span className="text-[9px] text-gray-450 font-mono block uppercase font-bold">Pending Review</span>
                      <strong className="text-amber-800 text-base font-mono animate-pulse">{bookingStats.pending} Awaiting</strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-150">
                      <span className="text-[9px] text-gray-450 font-mono block uppercase font-bold">Cancelled Trips</span>
                      <strong className="text-gray-600 text-base font-mono">{bookingStats.cancelled} Released</strong>
                    </div>
                    <div className="bg-rose-50/40 p-3 rounded-lg border border-rose-100">
                      <span className="text-[9px] text-gray-450 font-mono block uppercase font-bold">Disapproved Slips</span>
                      <strong className="text-rose-750 text-base font-mono">{bookingStats.rejected} Rejected</strong>
                    </div>
                  </div>
                </div>

                {/* Metropolitan vs Outstation Distribution bar chart */}
                <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs space-y-4">
                  <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                    <Compass className="w-4 h-4 text-emerald-600" />
                    Trip Region Distribution
                  </h3>

                  <div className="space-y-4 pt-1">
                    {/* Metropolitan bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-gray-700">🏡 Inside Dhaka Metropolitan</span>
                        <span className="text-gray-500 font-mono font-bold">
                          {travelTypeBreakdown.inside} bookings ({bookings.length ? Math.round((travelTypeBreakdown.inside / bookings.length)*100) : 0}%)
                        </span>
                      </div>
                      <div className="w-full bg-[#f1f5f9] h-2.5 rounded-full overflow-hidden">
                        <div 
                          className="bg-[#004851] h-full rounded-full transition-all" 
                          style={{ width: `${bookings.length ? (travelTypeBreakdown.inside / bookings.length)*100 : 0}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Outstation districts bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-gray-700">🚩 Out-station Districts</span>
                        <span className="text-gray-500 font-mono font-bold">
                          {travelTypeBreakdown.outside} bookings ({bookings.length ? Math.round((travelTypeBreakdown.outside / bookings.length)*100) : 0}%)
                        </span>
                      </div>
                      <div className="w-full bg-[#f1f5f9] h-2.5 rounded-full overflow-hidden">
                        <div 
                          className="bg-[#f37021] h-full rounded-full transition-all" 
                          style={{ width: `${bookings.length ? (travelTypeBreakdown.outside / bookings.length)*100 : 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Print dispatch logs */}
              <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs space-y-4">
                <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#f37021]" />
                  Active Trip Logs Ledger
                </h3>

                {bookings.filter(b => b.status === 'approved').length === 0 ? (
                  <p className="text-xs text-gray-400 italic text-center py-6">No fleet trips are scheduled as active right now.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-gray-150 text-gray-500 uppercase font-mono text-[9px] tracking-wider whitespace-nowrap">
                          <th className="px-3 py-2">Car & User</th>
                          <th className="px-3 py-2">Date & Route</th>
                          <th className="px-3 py-2">Purpose / Department</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {bookings.filter(b => b.status === 'approved').slice(0, 5).map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50/50">
                            <td className="px-3 py-2">
                              <div className="font-bold text-[#004851]">{b.vehicleId}</div>
                              <div className="text-[10px] text-gray-400">{b.userName || 'Driver Assigned'}</div>
                            </td>
                            <td className="px-3 py-2">
                              <span className="font-mono text-xs font-bold text-gray-600 block">{b.date}</span>
                              <span className="text-[10px] text-gray-400 font-semibold">{b.fromLocation} → {b.toLocation}</span>
                            </td>
                            <td className="px-3 py-2">
                              <div className="font-semibold text-gray-700">{b.purpose}</div>
                              <div className="text-[9px] text-[#f37021] font-mono font-bold uppercase">{b.userDepartment || 'General'}</div>
                            </td>
                            <td className="px-3 py-2">
                              <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-widest">
                                Approved
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Centralized report redirect button */}
              {onNavigateToReports && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <h4 className="font-bold text-[#004851] text-[11px] uppercase tracking-wider font-mono">Consolidated Fleet Print & Mileage Logs</h4>
                    <p className="text-[10px] text-gray-450 mt-1">Ready to create printable transport expense audits, check vehicle booking frequencies and passenger volume breakdowns?</p>
                  </div>
                  <button
                    onClick={() => onNavigateToReports('carpool')}
                    className="inline-flex items-center gap-1 bg-[#004851] text-white hover:bg-[#003c44] font-bold text-xs px-3.5 py-2 rounded-lg cursor-pointer transition-all shadow-xs shrink-0"
                  >
                    Open Central Analytics Dashboard →
                  </button>
                </div>
              )}

            </div>
          )}
        </>
      )}

      {/* POPUP ACTION ADMIN REGISTER NEW VEHICLE */}
      {showAddCarModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fade-in text-xs font-sans">
          <div className="bg-white rounded-xl border border-gray-150 shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="px-4 py-3 bg-[#004851] text-white flex justify-between items-center font-bold">
              <span className="font-mono text-[10px] uppercase tracking-wider">➕ Register Fleet Vehicle Asset</span>
              <button onClick={() => setShowAddCarModal(false)} className="text-white hover:text-gray-200">✕</button>
            </div>

            <form onSubmit={handleAddVehicle} className="p-5 space-y-4 text-left">
              {/* Asset ID Key */}
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 font-bold uppercase block">Asset Registration No. / Tag ID</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. iDE-VHC-0243"
                  value={addCarId}
                  onChange={(e) => setAddCarId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono font-bold bg-white text-xs"
                />
              </div>

              {/* Vehicle Description */}
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 font-bold uppercase block">Model details & description</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Toyota TownAce (Slate Silver)"
                  value={addCarDetails}
                  onChange={(e) => setAddCarDetails(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              {/* Seating Limit */}
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 font-bold uppercase block">Seating Capacity</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={60}
                  value={addCarSeating}
                  onChange={(e) => setAddCarSeating(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg font-bold bg-white text-xs"
                />
              </div>

              {/* Group */}
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 font-bold uppercase block font-mono">Asset Group Category</label>
                <input
                  type="text"
                  value={addCarAssetGroup}
                  onChange={(e) => setAddCarAssetGroup(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-slate-50 text-xs font-semibold"
                />
              </div>

              <div className="pt-2 border-t border-gray-100 flex justify-end gap-2 text-[10px] font-bold uppercase">
                <button
                  type="button"
                  onClick={() => setShowAddCarModal(false)}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingAction}
                  className="px-4 py-2 bg-[#f37021] hover:bg-[#d95c14] text-white rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  {processingAction && <RefreshCw className="w-3 h-3 animate-spin" />} Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP ACTION ADMIN EDIT VEHICLE DETAILS */}
      {editingVehicle && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fade-in text-xs font-sans">
          <div className="bg-white rounded-xl border border-gray-150 shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="px-4 py-3 bg-[#004851] text-white flex justify-between items-center font-bold">
              <span className="font-mono text-[10px] uppercase tracking-wider">✏️ Configure Fleet: {editingVehicle.id}</span>
              <button onClick={() => setEditingVehicle(null)} className="text-white hover:text-gray-200">✕</button>
            </div>

            <form onSubmit={handleUpdateVehicle} className="p-5 space-y-4 text-left">
              {/* Description */}
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 font-bold uppercase block">Vehicle Description</label>
                <input
                  required
                  type="text"
                  value={editDetails}
                  onChange={(e) => setEditDetails(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg font-bold bg-white text-xs"
                />
              </div>

              {/* Seating Capacity */}
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 font-bold uppercase block">Target Seating Capacity</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={60}
                  value={editSeating}
                  onChange={(e) => setEditSeating(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg font-bold bg-white text-xs"
                />
              </div>

              {/* Status Select */}
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 font-bold uppercase block font-mono">Fleet status (Active / Inactive included)</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full px-2.5 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium cursor-pointer"
                >
                  <option value="available">🟢 Available (Ready for bookings)</option>
                  <option value="booked">🔵 Booked (On-trip active)</option>
                  <option value="maintenance">🔧 Maintenance (Out of order)</option>
                  <option value="inactive">🔴 Inactive (Deregistered / Off-line)</option>
                </select>
              </div>

              <div className="pt-2 border-t border-gray-100 flex justify-end gap-2 text-[10px] font-bold uppercase">
                <button
                  type="button"
                  onClick={() => setEditingVehicle(null)}
                  className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingAction}
                  className="px-4 py-1.5 bg-[#f37021] hover:bg-[#d95c14] text-white rounded flex items-center gap-1"
                >
                  {processingAction && <RefreshCw className="w-3 h-3 animate-spin" />} Update Fleet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP ACTION: ADMIN EVALUATE TRAVEL REQUEST */}
      {evaluatingBooking && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fade-in text-xs font-sans">
          <div className="bg-white rounded-xl border border-gray-150 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-4 py-3 bg-[#004851] text-white flex justify-between items-center font-bold">
              <span className="font-mono text-[10px] uppercase tracking-wider">✓ Review Travel Requisition</span>
              <button onClick={() => setEvaluatingBooking(null)} className="text-white hover:text-gray-200">✕</button>
            </div>

            <div className="p-5 space-y-4 text-left">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-100 rounded-lg text-[10.5px]">
                <div>
                  <span className="text-[9px] text-gray-400 font-bold block">EMPLOYEE</span>
                  <p className="font-bold text-[#004851] text-[11px] mt-0.5">{evaluatingBooking.userName}</p>
                </div>
                <div>
                  <span className="text-[9px] text-gray-400 font-bold block">DEPARTMENT</span>
                  <p className="font-bold text-gray-750 text-[11px] uppercase font-mono mt-0.5">{evaluatingBooking.userDepartment}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-[9px] text-gray-400 font-bold block">ROUTING PATHWAY</span>
                  <p className="font-semibold text-gray-800 leading-tight mt-0.5 text-[11px] flex gap-1 items-center">
                    📍 {evaluatingBooking.fromLocation || 'Dhaka HQ'} ➔ {evaluatingBooking.toLocation || evaluatingBooking.destination}
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-[9px] text-gray-400 font-bold block">PURPOSE</span>
                  <p className="italic text-gray-700">"{evaluatingBooking.purpose}"</p>
                </div>
              </div>

              {/* Remarks/Justification input */}
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 font-bold uppercase block">Add Review Notes (Remarks/Reason)</label>
                <textarea
                  placeholder="Provide approval instructions or reasons for request rejection..."
                  value={evaluationRemarks}
                  onChange={(e) => setEvaluationRemarks(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 flex justify-end gap-2 font-bold text-[10px] uppercase tracking-wider">
                <button
                  type="button"
                  onClick={() => setEvaluatingBooking(null)}
                  className="px-3.5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={processingAction}
                  onClick={() => handleEvaluateBooking(evaluatingBooking.id, 'rejected')}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Reject
                </button>
                <button
                  type="button"
                  disabled={processingAction}
                  onClick={() => handleEvaluateBooking(evaluatingBooking.id, 'approved')}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg cursor-pointer flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Approve
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POPUP ACTION 4: PRINT PREVIEW MODAL */}
      {printingBooking && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-[99999] text-xs font-sans">
          <div className="bg-white rounded-xl border border-gray-150 shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh]">
            <div className="px-4 py-3 bg-[#004851] text-white flex justify-between items-center font-bold print:hidden">
              <span className="font-mono text-[10px] uppercase tracking-wider">🖨️ Travel Requisition Slip Print Preview</span>
              <button onClick={() => setPrintingBooking(null)} className="text-white hover:text-gray-250 text-sm">✕</button>
            </div>

            {/* Print Slip sheet scroll */}
            <div className="p-8 overflow-y-auto leading-relaxed bg-white text-zinc-900 border-b border-gray-100 space-y-6 select-text">
              {/* Header */}
              <div className="border-b-2 border-dashed border-gray-300 pb-4 text-center">
                <h2 className="text-lg font-bold font-sans-brand text-[#004851] tracking-tight">INTERNATIONAL DEVELOPMENT ENTERPRISES</h2>
                <h3 className="text-xs uppercase font-bold tracking-widest text-zinc-600 mt-1 font-mono">OFFICIAL TRIP TICKET & TRAVEL PASS</h3>
                <p className="text-[10px] text-zinc-500 mt-0.5">Dhaka Registry Office, Bangladesh</p>
              </div>

              {/* Grid content */}
              <div className="grid grid-cols-2 gap-4 text-[11px]">
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-bold block font-mono">REQUISITION PASS ID</span>
                  <p className="font-mono font-bold text-gray-800 text-sm">{printingBooking.id}</p>
                </div>
                <div className="space-y-1 text-right">
                  <span className="text-[9px] text-gray-400 font-bold block font-mono">GENERATED ON (UTC)</span>
                  <p className="font-mono text-gray-700">{new Date(printingBooking.createdAt).toLocaleString()}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-bold block font-mono">REQUESTER EMPLOYEE</span>
                  <p className="font-bold text-gray-800">{printingBooking.userName}</p>
                  <p className="text-gray-500 text-[10px] uppercase font-mono">{printingBooking.userDepartment}</p>
                </div>

                <div className="space-y-1 text-right">
                  <span className="text-[9px] text-gray-400 font-bold block font-mono font-bold">TRAVEL REGION</span>
                  <p className="font-bold">
                    {printingBooking.travelType === 'outside_dhaka' ? '🚩 OUTSIDE DHAKA' : '🏡 INSIDE DHAKA'}
                  </p>
                </div>
              </div>

              {/* Travel Itinerary */}
              <div className="bg-slate-50 border border-slate-150 rounded p-3 text-[11px] space-y-2">
                <span className="text-[9px] text-gray-400 font-bold font-mono uppercase block">Scheduled Itinerary Route</span>
                <div className="flex items-center gap-2 flex-wrap font-bold text-gray-800 text-xs">
                  <span className="bg-slate-250 px-1.5 py-0.5 rounded text-[10px]">FROM:</span>
                  <span>{printingBooking.fromLocation || 'Dhaka Office'}</span>
                  <span>➔</span>
                  <span className="bg-slate-250 px-1.5 py-0.5 rounded text-[10px]">TO:</span>
                  <span>{printingBooking.toLocation || printingBooking.destination}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-200">
                  <div>
                    <span className="text-[9px] text-gray-400 font-bold">DEP DATE & TIME:</span>
                    <p className="font-mono font-bold text-gray-750">
                      {printingBooking.startDate} @ {printingBooking.startTime}
                    </p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 font-bold">EST RETURN:</span>
                    <p className="font-mono font-bold text-gray-750">
                      {printingBooking.endDate} @ {printingBooking.endTime}
                    </p>
                  </div>
                </div>
              </div>

              {/* Vehicle allocation and purpose */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px]">
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-bold block font-mono">ASSIGNED FLEET CAR</span>
                  <p className="font-bold text-zinc-900">{printingBooking.vehicleId}</p>
                  <p className="text-[10px] text-zinc-500">{printingBooking.vehicleDetails}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-bold block font-mono">OFFICIAL ROUTING PURPOSE</span>
                  <p className="text-zinc-800 italic">"{printingBooking.purpose}"</p>
                </div>
              </div>

              {/* Status and signatures */}
              <div className="pt-4 border-t border-dashed border-gray-300 grid grid-cols-2 gap-4 text-[11px]">
                <div>
                  <span className="text-[9px] text-gray-400 font-bold block font-mono">APPROVAL STATUS</span>
                  <span className="px-2.5 py-0.5 border border-zinc-300 rounded font-mono font-bold uppercase inline-block text-[10px] mt-1 bg-emerald-50 text-emerald-800">
                    {printingBooking.status.toUpperCase()}
                  </span>
                  {printingBooking.approvedBy && (
                    <p className="text-[9.5px] text-zinc-500 mt-1">Authorized by: <strong>{printingBooking.approvedBy}</strong></p>
                  )}
                </div>
                <div className="text-right flex flex-col justify-end items-end h-16 border-b border-gray-300 w-44 ml-auto">
                  <span className="text-[9px] text-gray-400 font-mono font-bold block mt-1">SUPERVISOR SIGNATURE</span>
                </div>
              </div>

              <div className="text-center text-[9px] text-zinc-400 pt-2 font-mono">
                Disclaimer: Keep this ticket visible inside the vehicle cabin during outer Dhaka checkpoints travel.
              </div>
            </div>

            {/* Printers Controls actions */}
            <div className="p-4 bg-slate-50 flex justify-end gap-2 font-bold text-[10px] uppercase tracking-wider print:hidden">
              <button
                type="button"
                onClick={() => setPrintingBooking(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handlePrintWindow}
                className="px-5 py-2 bg-[#f37021] hover:bg-[#d95c14] text-white rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Start Printing Ticket
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
