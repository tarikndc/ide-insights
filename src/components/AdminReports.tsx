import React, { useState, useEffect } from 'react';
import { 
  Download, Printer, Table, AlertTriangle, FileSpreadsheet, Building2, UserCircle2, 
  RefreshCw, FileText, BarChart3, TrendingUp, DollarSign, Package2, ExternalLink,
  Car, MapPin, Calendar, Clock, Compass, Plane, Ticket
} from 'lucide-react';
import { Vehicle, VehicleBooking, TravelTicket } from '../types';

interface AdminReportsProps {
  onFetchReportData: () => Promise<any>;
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<any>;
  initialActiveTab?: 'inventory' | 'requisitions' | 'lowstock' | 'department' | 'user' | 'carpool' | 'tickets';
}

export default function AdminReports({ onFetchReportData, fetchWithAuth, initialActiveTab }: AdminReportsProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Stored API reports
  const [reportData, setReportData] = useState<{
    inventoryConsumptionReport: any[];
    requisitionReport: any[];
    lowStockReport: any[];
    departmentConsumptionReport: any[];
    userConsumptionReport: any[];
    allUsers?: string[];
    allDepartments?: string[];
  } | null>(null);

  // Vehicles and bookings reporting states
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<VehicleBooking[]>([]);
  
  // Boarding travel tickets states
  const [tickets, setTickets] = useState<TravelTicket[]>([]);

  // Filter States
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<string>('all');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Active report tab: 'inventory' | 'requisitions' | 'lowstock' | 'department' | 'user' | 'carpool' | 'tickets'
  const [activeTab, setActiveTab] = useState<'inventory' | 'requisitions' | 'lowstock' | 'department' | 'user' | 'carpool' | 'tickets'>(initialActiveTab || 'inventory');

  // Sync activeTab when initialActiveTab changes
  useEffect(() => {
    if (initialActiveTab) {
      setActiveTab(initialActiveTab);
    }
  }, [initialActiveTab]);

  // Print support in sandboxed iframe environments
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const isIframe = typeof window !== 'undefined' && window.self !== window.top;

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await onFetchReportData();
      setReportData(resp);

      const liveVehicles = await fetchWithAuth('/api/vehicles');
      setVehicles(liveVehicles || []);

      const liveBookings = await fetchWithAuth('/api/vehicles/bookings');
      setBookings(liveBookings || []);

      try {
        const liveTickets = await fetchWithAuth('/api/tickets');
        setTickets(liveTickets || []);
      } catch (err) {
        console.error("Failed to load tickets in reporting tab:", err);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to download compiled store records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute list of choices from loaded data
  const departmentsList = React.useMemo(() => {
    const depts = new Set<string>();
    if (reportData) {
      if (Array.isArray(reportData.allDepartments) && reportData.allDepartments.length > 0) {
        reportData.allDepartments.forEach(d => depts.add(d));
      } else {
        reportData.requisitionReport.forEach(r => { if (r.department) depts.add(r.department); });
      }
    }
    bookings.forEach(b => { if (b.userDepartment) depts.add(b.userDepartment); });
    tickets.forEach(t => { if (t.userDepartment) depts.add(t.userDepartment); });
    return Array.from(depts).sort();
  }, [reportData, bookings, tickets]);

  const usersList = React.useMemo(() => {
    const usrs = new Set<string>();
    if (reportData) {
      if (Array.isArray(reportData.allUsers) && reportData.allUsers.length > 0) {
        reportData.allUsers.forEach(u => usrs.add(u));
      } else {
        reportData.requisitionReport.forEach(r => { if (r.employeeName) usrs.add(r.employeeName); });
      }
    }
    bookings.forEach(b => { if (b.userName) usrs.add(b.userName); });
    tickets.forEach(t => { if (t.userName) usrs.add(t.userName); });
    return Array.from(usrs).sort();
  }, [reportData, bookings, tickets]);

  // Compute dynamically filtered datasets
  const filteredRequisitionReport = React.useMemo(() => {
    if (!reportData) return [];
    return reportData.requisitionReport.filter(r => {
      // 1. Date Range checks
      if (startDate) {
        const rDate = new Date(r.date.substring(0, 10)); // YYYY-MM-DD
        const sDate = new Date(startDate);
        if (rDate < sDate) return false;
      }
      if (endDate) {
        const rDate = new Date(r.date.substring(0, 10)); // YYYY-MM-DD
        const eDate = new Date(endDate);
        if (rDate > eDate) return false;
      }

      // 2. Department filter
      if (selectedDept !== 'all' && r.department !== selectedDept) return false;

      // 3. User filter (user-wise report)
      if (selectedUser !== 'all' && r.employeeName !== selectedUser) return false;

      // 4. Custom word search matching
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = r.itemName.toLowerCase().includes(q);
        const matchCode = r.itemCode.toLowerCase().includes(q);
        const matchUser = r.employeeName.toLowerCase().includes(q);
        const matchDept = r.department.toLowerCase().includes(q);
        const matchId = r.id.toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchUser && !matchDept && !matchId) return false;
      }

      return true;
    });
  }, [reportData, startDate, endDate, selectedDept, selectedUser, searchQuery]);

  // Dynamic user consumption calculation from filtered requisitions
  const filteredUserConsumptionReport = React.useMemo(() => {
    if (!reportData) return [];
    
    // Group by user name from our filtered set of requisition rows
    const userMap: Record<string, { employeeName: string, itemsList: Record<string, { name: string, quantity: number }> }> = {};
    
    filteredRequisitionReport.forEach(r => {
      const isIssued = r.overallStatus === 'issued' || r.overallStatus === 'partially_approved';
      if (isIssued && r.status === 'approved' && r.approvedQty > 0) {
        const name = r.employeeName;
        if (!userMap[name]) {
          userMap[name] = { employeeName: name, itemsList: {} };
        }
        if (!userMap[name].itemsList[r.itemCode]) {
          userMap[name].itemsList[r.itemCode] = { name: r.itemName, quantity: 0 };
        }
        userMap[name].itemsList[r.itemCode].quantity += r.approvedQty;
      }
    });

    const results: any[] = [];
    Object.entries(userMap).forEach(([uName, userObj]) => {
      const itemsString = Object.entries(userObj.itemsList)
        .map(([code, itemDetail]) => `${itemDetail.name} (${itemDetail.quantity})`)
        .join(', ');
      const totalQty = Object.values(userObj.itemsList).reduce((sum, d) => sum + d.quantity, 0);

      results.push({
        employeeId: 'N/A',
        employeeName: uName,
        itemsReceived: itemsString || 'None',
        totalQuantity: totalQty
      });
    });

    // If active tab is user and selected user is set, make sure list is correct
    return results;
  }, [filteredRequisitionReport]);

  // Dynamic department consumption calculation from filtered requisitions
  const filteredDepartmentConsumptionReport = React.useMemo(() => {
    if (!reportData) return [];

    const deptMap: Record<string, Record<string, { name: string, quantity: number }>> = {};

    filteredRequisitionReport.forEach(r => {
      const isIssued = r.overallStatus === 'issued' || r.overallStatus === 'partially_approved';
      if (isIssued && r.status === 'approved' && r.approvedQty > 0) {
        const dept = r.department;
        if (!deptMap[dept]) {
          deptMap[dept] = {};
        }
        if (!deptMap[dept][r.itemCode]) {
          deptMap[dept][r.itemCode] = { name: r.itemName, quantity: 0 };
        }
        deptMap[dept][r.itemCode].quantity += r.approvedQty;
      }
    });

    const results: any[] = [];
    Object.entries(deptMap).forEach(([deptName, itemsMap]) => {
      Object.entries(itemsMap).forEach(([itemCode, d]) => {
        results.push({
          departmentName: deptName,
          itemCode,
          itemName: d.name,
          quantityConsumed: d.quantity
        });
      });
    });

    return results;
  }, [filteredRequisitionReport]);

  // Filter central inventory and low stock by search matches
  const filteredInventoryConsumptionReport = React.useMemo(() => {
    if (!reportData) return [];
    return reportData.inventoryConsumptionReport.filter(item => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = item.itemName.toLowerCase().includes(q);
        const matchCode = item.itemCode.toLowerCase().includes(q);
        const matchCat = item.category.toLowerCase().includes(q);
        return matchName || matchCode || matchCat;
      }
      return true;
    });
  }, [reportData, searchQuery]);

  const filteredLowStockReport = React.useMemo(() => {
    if (!reportData) return [];
    return reportData.lowStockReport.filter(item => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = item.itemName.toLowerCase().includes(q);
        const matchCode = item.itemCode.toLowerCase().includes(q);
        const matchCat = item.category.toLowerCase().includes(q);
        return matchName || matchCode || matchCat;
      }
      return true;
    });
  }, [reportData, searchQuery]);

  // Dynamically filtered vehicle booking logs for Car pool reporting
  const filteredBookings = React.useMemo(() => {
    return bookings.filter(b => {
      // 1. Date Range checks
      if (startDate) {
        const bDate = new Date(b.startDate);
        const sDate = new Date(startDate);
        if (bDate < sDate) return false;
      }
      if (endDate) {
        const bDate = new Date(b.endDate);
        const eDate = new Date(endDate);
        if (bDate > eDate) return false;
      }

      // 2. Department filter
      if (selectedDept !== 'all' && b.userDepartment !== selectedDept) return false;

      // 3. User filter
      if (selectedUser !== 'all' && b.userName !== selectedUser) return false;

      // 4. Custom keyword search
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchVehicle = b.vehicleId.toLowerCase().includes(q) || (b.vehicleDetails && b.vehicleDetails.toLowerCase().includes(q));
        const matchPurpose = b.purpose.toLowerCase().includes(q) || (b.toLocation && b.toLocation.toLowerCase().includes(q)) || (b.destination && b.destination.toLowerCase().includes(q));
        const matchUser = b.userName.toLowerCase().includes(q) || b.userDepartment.toLowerCase().includes(q);
        const matchTravelType = b.travelType && b.travelType.toLowerCase().includes(q);
        if (!matchVehicle && !matchPurpose && !matchUser && !matchTravelType) return false;
      }

      return true;
    });
  }, [bookings, startDate, endDate, selectedDept, selectedUser, searchQuery]);

  // Aggregate trip counts and seating usage per department
  const carDepartmentUsage = React.useMemo(() => {
    const counts: Record<string, number> = {};
    filteredBookings.forEach(b => {
      const dept = b.userDepartment || 'Unknown';
      counts[dept] = (counts[dept] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [filteredBookings]);

  // Aggregate trip counts per vehicle Asset ID
  const carVehicleUsage = React.useMemo(() => {
    const counts: Record<string, { details: string; count: number }> = {};
    filteredBookings.forEach(b => {
      const vid = b.vehicleId;
      if (!counts[vid]) {
        counts[vid] = { details: b.vehicleDetails || 'Unknown model', count: 0 };
      }
      counts[vid].count += 1;
    });
    return Object.entries(counts).map(([id, meta]) => ({ id, details: meta.details, count: meta.count })).sort((a, b) => b.count - a.count);
  }, [filteredBookings]);

  // Dynamically filtered travel tickets register for Ticket internal reporting
  const filteredTickets = React.useMemo(() => {
    return tickets.filter(t => {
      // 1. Date Range checks
      if (startDate) {
        const tDate = new Date(t.startDate);
        const sDate = new Date(startDate);
        if (tDate < sDate) return false;
      }
      if (endDate) {
        const tDate = new Date(t.startDate);
        const eDate = new Date(endDate);
        if (tDate > eDate) return false;
      }

      // 2. Department filter
      if (selectedDept !== 'all' && t.userDepartment !== selectedDept) return false;

      // 3. User filter
      if (selectedUser !== 'all' && t.userName !== selectedUser) return false;

      // 4. Custom keyword search
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchFromTo = t.fromLocation.toLowerCase().includes(q) || t.toLocation.toLowerCase().includes(q);
        const matchFilename = t.uploadedFileName.toLowerCase().includes(q);
        const matchUser = t.userName.toLowerCase().includes(q) || t.userDepartment.toLowerCase().includes(q);
        const matchStatus = t.status.toLowerCase().includes(q);
        if (!matchFromTo && !matchFilename && !matchUser && matchStatus) return false;
      }

      return true;
    });
  }, [tickets, startDate, endDate, selectedDept, selectedUser, searchQuery]);

  // Aggregate stats: ticket counts per department
  const ticketsDepartmentUsage = React.useMemo(() => {
    const counts: Record<string, number> = {};
    filteredTickets.forEach(t => {
      const dept = t.userDepartment || 'Unknown';
      counts[dept] = (counts[dept] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [filteredTickets]);

  // Aggregate stats: status counts
  const ticketsStatusDistribution = React.useMemo(() => {
    const counts = { approved: 0, pending: 0, rejected: 0 };
    filteredTickets.forEach(t => {
      if (t.status === 'approved') counts.approved++;
      else if (t.status === 'pending') counts.pending++;
      else if (t.status === 'rejected') counts.rejected++;
    });
    return counts;
  }, [filteredTickets]);

  // Exporter: Formulates structured CSV and triggers dynamic browser file download
  const handleExportCSV = () => {
    if (!reportData) return;
    
    let csvContent = "";
    let fileName = "store_report.csv";

    if (activeTab === 'inventory') {
      fileName = `inventory_consumption_ledger_${new Date().toISOString().substring(0,7)}.csv`;
      csvContent = "Item Code,Item Name,Category,Unit of Measure,Opening Stock,Received Qty,Issued Qty,Closing Stock,Below Min Level\n";
      filteredInventoryConsumptionReport.forEach((r) => {
        csvContent += `"${r.itemCode}","${r.itemName.replace(/"/g, '""')}","${r.category}","${r.unit}",${r.openingStock},${r.receivedQuantity},${r.issuedQuantity},${r.closingStock},${r.isLowStock ? 'YES' : 'NO'}\n`;
      });
    } else if (activeTab === 'requisitions') {
      fileName = `requisition_summary_${new Date().toISOString().substring(0,7)}.csv`;
      csvContent = "Req ID,Request Date,Employee Name,Department,Item Code,Item Name,Requested Qty,Approved Qty,Line Status,Overall Status,Remarks\n";
      filteredRequisitionReport.forEach((r) => {
        csvContent += `"${r.id}","${new Date(r.date).toLocaleDateString()}","${r.employeeName}","${r.department}","${r.itemCode}","${r.itemName.replace(/"/g, '""')}",${r.requestedQty},${r.approvedQty},"${r.status}","${r.overallStatus}","${(r.remarks || '').replace(/"/g, '""')}"\n`;
      });
    } else if (activeTab === 'lowstock') {
      fileName = `low_stock_audit_${new Date().toISOString().substring(0,10)}.csv`;
      csvContent = "Item Code,Item Name,Category,Current Stock,Min Safety Level,Shortage,Unit\n";
      filteredLowStockReport.forEach((r) => {
        csvContent += `"${r.itemCode}","${r.itemName.replace(/"/g, '""')}","${r.category}",${r.currentStock},${r.minStock},${r.shortage},"${r.unit}"\n`;
      });
    } else if (activeTab === 'department') {
      fileName = `department_consumption_${new Date().toISOString().substring(0,7)}.csv`;
      csvContent = "Department Name,Item Code,Item Name,Quantity Consumed\n";
      filteredDepartmentConsumptionReport.forEach((r) => {
        csvContent += `"${r.departmentName}","${r.itemCode}","${r.itemName.replace(/"/g, '""')}",${r.quantityConsumed}\n`;
      });
    } else if (activeTab === 'user') {
      fileName = `user_consumption_${new Date().toISOString().substring(0,7)}.csv`;
      csvContent = "Employee Name,Items Handed Out,Total Quantity\n";
      filteredUserConsumptionReport.forEach((r) => {
        csvContent += `"${r.employeeName}","${r.itemsReceived.replace(/"/g, '""')}",${r.totalQuantity}\n`;
      });
    } else if (activeTab === 'carpool') {
      fileName = `carpool_fleet_report_${new Date().toISOString().substring(0,10)}.csv`;
      csvContent = "Booking ID,Date Filed,Employee,Department,Travel Region,Route (From -> To),Dates,Times,Vehicle Tag,Vehicle Details,Work Purpose,Status,Evaluated By\n";
      filteredBookings.forEach((b) => {
        csvContent += `"${b.id}","${new Date(b.createdAt).toLocaleDateString()}","${b.userName}","${b.userDepartment}","${b.travelType === 'outside_dhaka' ? 'Outside Dhaka' : 'Inside Dhaka'}","${(b.fromLocation || '').replace(/"/g, '""')} -> ${(b.toLocation || b.destination || '').replace(/"/g, '""')}","${b.startDate} to ${b.endDate}","${b.startTime} - ${b.endTime}","${b.vehicleId}","${b.vehicleDetails.replace(/"/g, '""')}","${b.purpose.replace(/"/g, '""')}","${b.status}","${b.approvedBy || ''}"\n`;
      });
    } else if (activeTab === 'tickets') {
      fileName = `flight_tickets_registry_${new Date().toISOString().substring(0,10)}.csv`;
      csvContent = "Ticket ID,Employee Name,Department,Route (From -> To),Journey Date,Return Date,Travel Type,Filename,File Size (KB),Status,Remarks,Verified By,Date Uploaded\n";
      filteredTickets.forEach((t) => {
        csvContent += `"${t.id}","${t.userName}","${t.userDepartment}","${t.fromLocation} -> ${t.toLocation}","${t.startDate}","${t.endDate || ''}","${t.travelType}","${t.uploadedFileName}",${(t.fileSize / 1024).toFixed(1)},"${t.status}","${(t.remarks || '').replace(/"/g, '""')}","${t.approvedBy || ''}","${new Date(t.createdAt).toLocaleDateString()}"\n`;
      });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Browser Print Utility
  const handlePrint = () => {
    if (isIframe) {
      setShowPrintModal(true);
    } else {
      window.focus();
      window.print();
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-12 text-center shadow-sm space-y-3">
        <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
        <p className="text-gray-500 font-medium text-sm">Compiling historical spreadsheet logs, please wait...</p>
      </div>
    );
  }

  if (error || !reportData) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-8 text-center text-rose-600 shadow-sm space-y-3">
        <AlertTriangle className="w-10 h-10 mx-auto" />
        <h4 className="font-bold text-sm">Compilation Error</h4>
        <p className="text-xs text-gray-500">{error || 'Failed to sync reporting models.'}</p>
        <button onClick={loadData} className="px-4 py-1.5 bg-[#004851] hover:bg-[#00363d] text-white rounded-lg text-xs font-semibold cursor-pointer">
          Retry Sync
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-sm">
      
      {/* Overview stats block of ledger */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {activeTab === 'carpool' ? (
          <>
            {/* Total Registered Fleet */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                <Car className="w-5 h-5 text-[#f37021]" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Registered Fleet Log</span>
                <strong className="text-gray-800 text-lg font-mono">
                  {vehicles.length} Cars ({vehicles.filter(v=>v.status === 'available').length} Available)
                </strong>
              </div>
            </div>

            {/* Total Bookings Filtered */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-indigo-50 rounded-lg text-indigo-600 shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Total Filtered Bookings</span>
                <strong className="text-gray-800 text-lg font-mono">{filteredBookings.length} Requisitions</strong>
              </div>
            </div>

            {/* Outside Dhaka journeys */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-purple-50 rounded-lg text-purple-600 shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Outside Dhaka Trips</span>
                <strong className="text-gray-800 text-lg font-mono">
                  {filteredBookings.filter(b => b.travelType === 'outside_dhaka').length} Journeys
                </strong>
              </div>
            </div>

            {/* Completed Journeys */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-[#004851]/10 rounded-lg text-[#004851] shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Completed Journeys</span>
                <strong className="text-gray-800 text-lg font-mono">
                  {filteredBookings.filter(b => b.status === 'completed').length} Trips
                </strong>
              </div>
            </div>
          </>
        ) : activeTab === 'tickets' ? (
          <>
            {/* Total Tickets */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-[#004851]/10 rounded-lg text-[#004851] shrink-0">
                <Plane className="w-5 h-5 text-[#f37021]" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Boarding Passes Filed</span>
                <strong className="text-gray-800 text-lg font-mono">
                  {filteredTickets.length} Uploaded
                </strong>
              </div>
            </div>

            {/* Verified / Approved counts */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Verified Receipts</span>
                <strong className="text-gray-800 text-lg font-mono">
                  {filteredTickets.filter(t => t.status === 'approved').length} Approved
                </strong>
              </div>
            </div>

            {/* Pending Audit queue */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-amber-50 rounded-lg text-amber-600 shrink-0">
                <Clock className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Pending Verification</span>
                <strong className="text-gray-800 text-lg font-mono">
                  {filteredTickets.filter(t => t.status === 'pending').length} Tickets
                </strong>
              </div>
            </div>

            {/* Total Database Payload size */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-indigo-50 rounded-lg text-indigo-600 shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Cumulative Payload Size</span>
                <strong className="text-gray-800 text-lg font-mono">
                  {(filteredTickets.reduce((sum, t) => sum + (t.fileSize || 0), 0) / 1024).toFixed(1)} KB
                </strong>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Total Stationery items */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                <Package2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Items in Catalog</span>
                <strong className="text-gray-800 text-lg font-mono">{reportData.inventoryConsumptionReport.length} items</strong>
              </div>
            </div>

            {/* Low safety stock counts */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-rose-50 rounded-lg text-rose-600 shrink-0">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Below Min Safety</span>
                <strong className="text-gray-800 text-lg font-mono">{reportData.lowStockReport.length} items</strong>
              </div>
            </div>

            {/* Total Consumption Volume */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-indigo-50 rounded-lg text-indigo-600 shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Total Items Consumed</span>
                <strong className="text-gray-800 text-lg font-mono">
                  {reportData.inventoryConsumptionReport.reduce((sum, r) => sum + r.issuedQuantity, 0)} units
                </strong>
              </div>
            </div>

            {/* Efficiency Rate */}
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
              <div className="p-3 bg-teal-50 rounded-lg text-teal-600 shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-mono block uppercase">Approved Fill Rate</span>
                <strong className="text-gray-800 text-lg font-mono">
                  {reportData.requisitionReport.length > 0 
                  ? `${Math.round((reportData.requisitionReport.filter(r=>r.status === 'approved').length / reportData.requisitionReport.length) * 100)}%`
                  : '100%'}
                </strong>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Interactive Filter Control Center */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4 print:hidden">
        <div className="flex items-center justify-between border-b border-gray-50 pb-2">
          <h4 className="font-bold text-gray-800 text-xs uppercase tracking-wider flex items-center gap-1.5 text-[#004851]">
            <span className="h-2 w-2 rounded-full bg-[#f37021] animate-pulse"></span>
            Dynamic Filter Room
          </h4>
          {(startDate || endDate || selectedUser !== 'all' || selectedDept !== 'all' || searchQuery) && (
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setSelectedUser('all');
                setSelectedDept('all');
                setSearchQuery('');
              }}
              className="text-[10px] font-mono text-rose-600 hover:text-rose-800 font-bold uppercase transition-colors cursor-pointer"
            >
              ✕ Reset All Active Filters
            </button>
          )}
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* 1. Date Range: Start */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-500 font-bold uppercase block">Date Range From</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs bg-slate-50/45 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden"
            />
          </div>

          {/* 2. Date Range: End */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-500 font-bold uppercase block">Date Range To</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs bg-slate-50/45 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden"
            />
          </div>

          {/* 3. User Select */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-500 font-bold uppercase block">User / Requester</label>
            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs bg-white font-medium cursor-pointer focus:ring-1 focus:ring-emerald-600 focus:outline-hidden"
            >
              <option value="all">All Users / Employees</option>
              {usersList.map((usr) => (
                <option key={usr} value={usr}>{usr}</option>
              ))}
            </select>
          </div>

          {/* 4. Department Select */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-500 font-bold uppercase block">Department Segment</label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs bg-white font-medium cursor-pointer focus:ring-1 focus:ring-emerald-600 focus:outline-hidden"
            >
              <option value="all">All Departments</option>
              {departmentsList.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          {/* 5. General Search */}
          <div className="space-y-1">
            <label className="text-[10px] text-gray-500 font-bold uppercase block">Search Keyword</label>
            <input
              type="text"
              placeholder="E.g. item code, item name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs bg-slate-50/45 focus:ring-1 focus:ring-emerald-600 focus:outline-hidden"
            />
          </div>
        </div>        {/* Dynamic Indicator showing counts */}
        <div className="bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 flex items-center justify-between text-[10px] font-mono text-gray-500 shrink-0">
          <div>
            {activeTab === 'carpool' ? (
              <span>Showing <strong className="text-[#004851]">{filteredBookings.length}</strong> vehicle booking records and <strong className="text-indigo-600">{vehicles.length}</strong> registry vehicles over filtered matches.</span>
            ) : activeTab === 'tickets' ? (
              <span>Showing <strong className="text-[#004851]">{filteredTickets.length}</strong> registered travel ticket records over filtered matches.</span>
            ) : (
              <span>Showing <strong className="text-[#004851]">{filteredRequisitionReport.length}</strong> requisition record lines over filtered matches.</span>
            )}
          </div>
          {(startDate || endDate || selectedUser !== 'all' || selectedDept !== 'all' || searchQuery) && (
            <span className="text-amber-600 font-semibold uppercase">✓ Filters Active</span>
          )}
        </div>
      </div>

      {/* Selector & Export bars */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Tab selection */}
        <div className="flex border-b border-gray-100 p-0.5 bg-slate-50 rounded-lg overflow-hidden shrink-0 flex-wrap gap-y-1">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-3 py-1.5 font-bold text-xs rounded-md cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'inventory' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Table className="w-3.5 h-3.5" /> Stores Ledger
          </button>
          <button
            onClick={() => setActiveTab('requisitions')}
            className={`px-3 py-1.5 font-bold text-xs rounded-md cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'requisitions' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Requisitions Output
          </button>
          <button
            onClick={() => setActiveTab('lowstock')}
            className={`px-3 py-1.5 font-bold text-xs rounded-md cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'lowstock' ? 'bg-white text-rose-700 shadow-xs' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> Low Stock ({filteredLowStockReport.length})
          </button>
          <button
            onClick={() => setActiveTab('department')}
            className={`px-3 py-1.5 font-bold text-xs rounded-md cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'department' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" /> Dept-wise Logs
          </button>
          <button
            onClick={() => setActiveTab('user')}
            className={`px-3 py-1.5 font-bold text-xs rounded-md cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'user' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <UserCircle2 className="w-3.5 h-3.5" /> User-wise logs
          </button>
          <button
            onClick={() => setActiveTab('carpool')}
            className={`px-3 py-1.5 font-bold text-xs rounded-md cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'carpool' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Car className="w-3.5 h-3.5 text-[#f37021]" /> Car Reports / Fleet
          </button>
          <button
            onClick={() => setActiveTab('tickets')}
            className={`px-3 py-1.5 font-bold text-xs rounded-md cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'tickets' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Plane className="w-3.5 h-3.5 text-[#f37021]" /> Flight Tickets Report
          </button>
        </div>

        {/* Exports buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="p-2 border border-gray-200 text-gray-500 hover:text-gray-800 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            title="Recalculate formulas and pull fresh stock accounts"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 border border-gray-200 text-gray-700 hover:text-gray-900 font-semibold px-3 py-2 rounded-lg text-xs hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> PDF / Print Record
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 bg-[#004851] hover:bg-[#00363d] text-white font-semibold px-4 py-2 rounded-lg text-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export to CSV (Excel)
          </button>
        </div>
      </div>

      {/* Printable Report container */}
      <div id="section-to-print" className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden p-4 sm:p-6 print:border-none print:shadow-none">
        
        {/* Print Header */}
        <div className="hidden print:block border-b-2 border-gray-800 pb-4 mb-6">
          <h1 className="text-xl font-extrabold uppercase font-sans tracking-wide">
            {activeTab === 'carpool' ? 'Car Pool & Fleet Journey Summary' : activeTab === 'tickets' ? 'Flight & Travel Boarding verification Registry' : 'Central Store Consumption Ledger'}
          </h1>
          <div className="grid grid-cols-2 gap-4 mt-2 font-mono text-[10px] text-gray-500">
            <div>Report Mode: {activeTab.toUpperCase()} LEDGER</div>
            <div className="text-right">Generated: {new Date().toLocaleString()}</div>
          </div>
        </div>

        {/* -----------------------------------------------------------
            TAB CONTENT: STORES CONSUMPTION LEDGER
           ----------------------------------------------------------- */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-2 border-gray-50">
              <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Inventory Consumption Ledger (Opening vs Closing)
              </h3>
              <span className="text-[10px] text-gray-400 font-mono">Formula: Opening + Received = Issued + Closing</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[10px]/[1.5]">
                    <th className="px-4 py-3 font-mono">Code</th>
                    <th className="px-4 py-3">Item Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-center">Opening Stock</th>
                    <th className="px-4 py-3 text-center">Received (+)</th>
                    <th className="px-5 py-3 text-center">Issued (-)</th>
                    <th className="px-4 py-3 text-center">Closing Stock</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredInventoryConsumptionReport.map((r) => (
                    <tr key={r.itemCode} className="hover:bg-slate-50/40">
                      <td className="px-4 py-3 font-mono font-bold text-gray-600">{r.itemCode}</td>
                      <td className="px-4 py-3 font-semibold text-gray-700">{r.itemName}</td>
                      <td className="px-4 py-3 text-gray-400">{r.category}</td>
                      <td className="px-4 py-3 text-center font-mono text-gray-500">{r.openingStock} {r.unit}</td>
                      <td className="px-4 py-3 text-center font-mono text-emerald-600 font-bold bg-emerald-50/10">+{r.receivedQuantity}</td>
                      <td className="px-5 py-3 text-center font-mono text-indigo-600 font-bold bg-indigo-50/10">-{r.issuedQuantity}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-mono font-bold ${r.isLowStock ? 'text-rose-600' : 'text-gray-800'}`}>
                          {r.closingStock} {r.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {r.isLowStock ? (
                          <span className="inline-flex bg-rose-50 text-rose-700 font-bold text-[9px] px-1.5 py-0.5 rounded uppercase border border-rose-100">Low Safety Limit</span>
                        ) : (
                          <span className="inline-flex bg-emerald-50 text-emerald-700 font-semibold text-[9px] px-1.5 py-0.5 rounded uppercase border border-emerald-100">Safe</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* -----------------------------------------------------------
            TAB CONTENT: REQUISITIONS LEDGER
           ----------------------------------------------------------- */}
        {activeTab === 'requisitions' && (
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 text-sm border-b pb-2 border-gray-50 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Requisitions Output & Status Log Details
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[10px]/[1.5]">
                    <th className="px-4 py-3 font-mono">Req ID</th>
                    <th className="px-4 py-3 font-mono">Date</th>
                    <th className="px-4 py-3 font-sans">Employee Name / Dept</th>
                    <th className="px-4 py-3">Booked Item name</th>
                    <th className="px-4 py-3 text-center">Requested Qty</th>
                    <th className="px-4 py-3 text-center">Approved Qty</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3">Line comments</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredRequisitionReport.map((r, index) => {
                    let st = "bg-amber-50 text-amber-800 border-amber-100";
                    if (r.status === 'approved') st = "bg-green-50 text-green-800 border-green-100";
                    if (r.status === 'rejected') st = "bg-rose-50 text-rose-800 border-rose-100";

                    return (
                      <tr key={index} className="hover:bg-slate-50/40">
                        <td className="px-4 py-3 font-mono font-bold text-gray-700">{r.id}</td>
                        <td className="px-4 py-3 font-mono text-gray-450">{new Date(r.date).toLocaleDateString()}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-gray-700">{r.employeeName}</div>
                          <div className="text-[10px] text-gray-450 font-mono">{r.department}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-800">{r.itemName}</div>
                          <div className="text-[10px] text-gray-400 font-mono">{r.itemCode}</div>
                        </td>
                        <td className="px-4 py-3 text-center font-mono text-gray-600 font-semibold">{r.requestedQty}</td>
                        <td className="px-4 py-3 text-center font-mono text-emerald-600 font-extrabold">{r.approvedQty}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${st}`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-450 italic truncate max-w-xs">{r.remarks || 'No notes'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* -----------------------------------------------------------
            TAB CONTENT: LOW STOCK ALERTS
           ----------------------------------------------------------- */}
        {activeTab === 'lowstock' && (
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 text-sm border-b pb-2 border-gray-50 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 animate-pulse" />
              Low Stock & Reorder Levels Report
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-rose-50/40 border-b border-rose-100 text-rose-800 font-semibold uppercase tracking-wider text-[10px]/[1.5]">
                    <th className="px-4 py-3 font-mono">Code</th>
                    <th className="px-4 py-3">Item Design / Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-center">Available Stock</th>
                    <th className="px-4 py-3 text-center">Safety Level Threshold</th>
                    <th className="px-4 py-3 text-center">Required Minimum replenishment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-50 text-rose-950">
                  {filteredLowStockReport.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-gray-500 font-medium">
                        ✓ Excellent! No stationery is currently below safety levels.
                      </td>
                    </tr>
                  ) : (
                    filteredLowStockReport.map((r) => (
                      <tr key={r.itemCode} className="hover:bg-rose-50/20 bg-rose-50/5">
                        <td className="px-4 py-3 font-mono font-bold">{r.itemCode}</td>
                        <td className="px-4 py-3 font-semibold">{r.itemName}</td>
                        <td className="px-4 py-3">{r.category}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-rose-700">{r.currentStock} {r.unit}</td>
                        <td className="px-4 py-3 text-center font-mono">{r.minStock} {r.unit}</td>
                        <td className="px-4 py-3 text-center font-mono font-extrabold bg-rose-100/40 text-rose-800">
                          {r.shortage} {r.unit}s
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* -----------------------------------------------------------
            TAB CONTENT: DEPARTMENT-WISE CONSUMPTION
           ----------------------------------------------------------- */}
        {activeTab === 'department' && (
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 text-sm border-b pb-2 border-gray-50 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-600" />
              Department-wise Stationery Consumption Summary
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[10px]/[1.5]">
                    <th className="px-4 py-3">Department Name</th>
                    <th className="px-4 py-3 font-mono">Item Code</th>
                    <th className="px-4 py-3">Item Name</th>
                    <th className="px-4 py-3 text-center">Quantity Consumed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredDepartmentConsumptionReport.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-gray-500">
                        No consumption history found. Approve requisitions to build metrics.
                      </td>
                    </tr>
                  ) : (
                    filteredDepartmentConsumptionReport.map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/40">
                        <td className="px-4 py-3 font-bold text-gray-700 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-gray-400" />
                          {r.departmentName}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-gray-500">{r.itemCode}</td>
                        <td className="px-4 py-3 font-medium text-gray-700">{r.itemName}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-gray-800 bg-slate-50">{r.quantityConsumed}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* -----------------------------------------------------------
            TAB CONTENT: USER-WISE CONSUMPTION
           ----------------------------------------------------------- */}
        {activeTab === 'user' && (
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 text-sm border-b pb-2 border-gray-50 flex items-center gap-1.5">
              <UserCircle2 className="w-4 h-4 text-emerald-600" />
              Employee-wise Stationery Issuance Summary
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[10px]/[1.5]">
                    <th className="px-4 py-3 font-mono">User ID</th>
                    <th className="px-4 py-3">Employee Name</th>
                    <th className="px-4 py-3">All Stationery Items Dispatched</th>
                    <th className="px-4 py-3 text-center">Total Quantity Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredUserConsumptionReport.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-gray-500">
                        No employee dispatch logs currently exist.
                      </td>
                    </tr>
                  ) : (
                    filteredUserConsumptionReport.map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/40">
                        <td className="px-4 py-3 font-mono font-bold text-slate-400">{r.employeeId}</td>
                        <td className="px-4 py-3 font-bold text-gray-700">{r.employeeName}</td>
                        <td className="px-4 py-3 text-gray-700 max-w-md truncate font-sans italic" title={r.itemsReceived}>
                          {r.itemsReceived}
                        </td>
                        <td className="px-4 py-3 text-center font-mono font-extrabold text-emerald-800 bg-emerald-50/10">
                          {r.totalQuantity} units
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* -----------------------------------------------------------
            TAB CONTENT: CARPOOL FLEET REPORTS
           ----------------------------------------------------------- */}
        {activeTab === 'carpool' && (
          <div className="space-y-6 animate-fade-in">
            <h3 className="font-bold text-gray-850 text-sm border-b pb-2 border-gray-100 flex items-center gap-1.5 text-[#004851]">
              <Car className="w-4 h-4 text-[#f37021]" />
              Car Pool & Fleet Journeys Analysis
            </h3>

            {/* Side-by-side aggregation cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-2">
              
              {/* Departmental Allocation list */}
              <div className="bg-slate-50/55 p-4 rounded-xl border border-slate-100 space-y-4">
                <span className="text-[10px] text-gray-400 font-mono block uppercase tracking-wider font-bold">
                  Departmental Travel Distribution
                </span>
                
                {carDepartmentUsage.length === 0 ? (
                  <p className="text-xs text-gray-500 italic py-4">No bookings found for the selected filter criteria.</p>
                ) : (
                  <div className="space-y-3">
                    {carDepartmentUsage.map((item, idx) => {
                      const maxCount = Math.max(...carDepartmentUsage.map(d => d.count)) || 1;
                      const percentage = Math.round((item.count / maxCount) * 100);
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-gray-700">{item.name}</span>
                            <span className="font-mono text-gray-500">{item.count} bookings</span>
                          </div>
                          <div className="w-full bg-gray-200/60 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-[#004851] h-full rounded-full transition-all duration-500" 
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Vehicle utilization breakdown */}
              <div className="bg-slate-50/55 p-4 rounded-xl border border-slate-100 space-y-4">
                <span className="text-[10px] text-gray-400 font-mono block uppercase tracking-wider font-bold">
                  Vehicle Utilization Rankings
                </span>

                {carVehicleUsage.length === 0 ? (
                  <p className="text-xs text-gray-500 italic py-4">No bookings found for the selected filter criteria.</p>
                ) : (
                  <div className="space-y-3">
                    {carVehicleUsage.slice(0, 5).map((vehicle, idx) => {
                      const maxCount = Math.max(...carVehicleUsage.map(v => v.count)) || 1;
                      const percentage = Math.round((vehicle.count / maxCount) * 100);
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <div>
                              <span className="font-bold text-gray-800">{vehicle.id}</span>
                              <span className="text-gray-500 ml-2">({vehicle.details})</span>
                            </div>
                            <span className="font-mono text-gray-600 font-bold">{vehicle.count} trips</span>
                          </div>
                          <div className="w-full bg-gray-200/60 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-[#f37021] h-full rounded-full transition-all duration-500" 
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

            {/* Travel Ledger Table */}
            <div className="space-y-2">
              <span className="text-[10px] text-gray-400 font-mono block uppercase tracking-wider font-bold">
                Detailed Vehicle Booking Audit Logs
              </span>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[10px]/[1.5]">
                      <th className="px-4 py-3 font-mono">Req ID</th>
                      <th className="px-4 py-3">Employee / Department</th>
                      <th className="px-4 py-3">Travel Region</th>
                      <th className="px-4 py-3">Destination / Route</th>
                      <th className="px-4 py-3">Dates & Time</th>
                      <th className="px-4 py-3">Assigned Vehicle</th>
                      <th className="px-4 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                          No vehicle booking logs matched the active filter parameters.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => {
                        let statusColor = "bg-gray-100 text-gray-600";
                        if (b.status === 'approved') statusColor = "bg-green-100 text-green-700 font-bold";
                        else if (b.status === 'completed') statusColor = "bg-indigo-100 text-indigo-700 font-bold";
                        else if (b.status === 'pending') statusColor = "bg-amber-100 text-amber-700 font-bold animate-pulse";
                        else if (b.status === 'rejected') statusColor = "bg-red-100 text-red-700 font-bold";
                        else if (b.status === 'cancelled') statusColor = "bg-gray-200 text-gray-500";

                        return (
                          <tr key={b.id} className="hover:bg-slate-50/40">
                            <td className="px-4 py-3 font-mono font-bold text-slate-400">{b.id}</td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-gray-800">{b.userName}</div>
                              <div className="text-[10px] text-gray-400 font-mono block uppercase">{b.userDepartment}</div>
                            </td>
                            <td className="px-4 py-3">
                              {b.travelType === 'outside_dhaka' ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#f37021]/10 text-[#f37021] uppercase">
                                  Outside Dhaka (2-Day Req)
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-teal-100 text-teal-800 uppercase">
                                  Inside Dhaka
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-750">
                                {b.fromLocation} ➔ {b.toLocation || b.destination || 'Unspecified'}
                              </div>
                              <div className="text-[10px] font-mono italic text-gray-400 max-w-xs truncate" title={b.purpose}>
                                Purpose: {b.purpose}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-gray-700">{b.startDate} to {b.endDate}</div>
                              <div className="text-[10px] text-gray-400 font-mono">{b.startTime} - {b.endTime}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-700 flex items-center gap-1">
                                <Car className="w-3.5 h-3.5 text-gray-400" />
                                {b.vehicleId}
                              </div>
                              <div className="text-[10px] text-gray-400">{b.vehicleDetails}</div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-flex px-2 py-1 rounded-md text-[9px] uppercase tracking-wider ${statusColor}`}>
                                {b.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* -----------------------------------------------------------
            TAB CONTENT: TRAVEL TICKETS REPORTS
           ----------------------------------------------------------- */}
        {activeTab === 'tickets' && (
          <div className="space-y-6 animate-fade-in">
            <h3 className="font-bold text-gray-850 text-sm border-b pb-2 border-gray-100 flex items-center gap-1.5 text-[#004851]">
              <Plane className="w-4 h-4 text-[#f37021]" />
              Flight & Travel Boarding verification Registry Analysis
            </h3>

            {/* Side-by-side aggregation cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-2">
              
              {/* Departmental Allocation list */}
              <div className="bg-slate-50/55 p-4 rounded-xl border border-slate-100 space-y-4">
                <span className="text-[10px] text-gray-400 font-mono block uppercase tracking-wider font-bold">
                  Departmental Travel Distribution
                </span>
                
                {ticketsDepartmentUsage.length === 0 ? (
                  <p className="text-xs text-gray-500 italic py-4">No tickets found for the selected filter criteria.</p>
                ) : (
                  <div className="space-y-3">
                    {ticketsDepartmentUsage.map((item, idx) => {
                      const maxCount = Math.max(...ticketsDepartmentUsage.map(d => d.count)) || 1;
                      const percentage = Math.round((item.count / maxCount) * 100);
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-gray-700">{item.name}</span>
                            <span className="font-mono text-gray-500">{item.count} tickets</span>
                          </div>
                          <div className="w-full bg-gray-200/60 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-[#004851] h-full rounded-full transition-all duration-500" 
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Status breakdown list */}
              <div className="bg-slate-50/55 p-4 rounded-xl border border-slate-100 space-y-4">
                <span className="text-[10px] text-gray-400 font-mono block uppercase tracking-wider font-bold">
                  Verification Status Breakdown
                </span>

                <div className="space-y-3">
                  {/* Verified / Approved */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-emerald-800 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Verified / Approved
                      </span>
                      <span className="font-mono text-gray-600 font-bold">
                        {ticketsStatusDistribution.approved} tickets ({filteredTickets.length > 0 ? Math.round((ticketsStatusDistribution.approved / filteredTickets.length) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200/60 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-emerald-600 h-full rounded-full transition-all duration-500" 
                        style={{ width: `${filteredTickets.length > 0 ? (ticketsStatusDistribution.approved / filteredTickets.length) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Pending Verification */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-amber-800 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span> Pending Verification
                      </span>
                      <span className="font-mono text-gray-600 font-bold">
                        {ticketsStatusDistribution.pending} tickets ({filteredTickets.length > 0 ? Math.round((ticketsStatusDistribution.pending / filteredTickets.length) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200/60 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                        style={{ width: `${filteredTickets.length > 0 ? (ticketsStatusDistribution.pending / filteredTickets.length) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Rejected */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-rose-800 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span> Audit Rejected
                      </span>
                      <span className="font-mono text-gray-600 font-bold">
                        {ticketsStatusDistribution.rejected} tickets ({filteredTickets.length > 0 ? Math.round((ticketsStatusDistribution.rejected / filteredTickets.length) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200/60 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-rose-500 h-full rounded-full transition-all duration-500" 
                        style={{ width: `${filteredTickets.length > 0 ? (ticketsStatusDistribution.rejected / filteredTickets.length) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Travel Boarding Passes Table */}
            <div className="space-y-2">
              <span className="text-[10px] text-gray-400 font-mono block uppercase tracking-wider font-bold">
                Detailed Travel boarding pass registry and audit logs
              </span>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase tracking-wider text-[10px]/[1.5]">
                      <th className="px-4 py-3 font-mono">Ticket ID</th>
                      <th className="px-4 py-3">Employee Name</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Route (From ➔ To)</th>
                      <th className="px-5 py-3">Journey Date</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Document File</th>
                      <th className="px-4 py-3 text-center">Verification Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredTickets.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-10 text-center text-gray-500">
                          No registered boarding tickets matched the active filter parameters.
                        </td>
                      </tr>
                    ) : (
                      filteredTickets.map((t) => {
                        let statusColor = "bg-gray-100 text-gray-650";
                        if (t.status === 'approved') statusColor = "bg-green-150 text-green-800 font-bold";
                        else if (t.status === 'pending') statusColor = "bg-amber-100 text-amber-800 font-bold animate-pulse";
                        else if (t.status === 'rejected') statusColor = "bg-rose-100 text-rose-800 font-bold";

                        return (
                          <tr key={t.id} className="hover:bg-slate-50/40">
                            <td className="px-4 py-3 font-mono font-bold text-slate-400">{t.id}</td>
                            <td className="px-4 py-3 font-bold text-gray-800 uppercase">{t.userName}</td>
                            <td className="px-4 py-3 font-mono text-gray-400 uppercase">{t.userDepartment}</td>
                            <td className="px-4 py-3 font-semibold text-[#004851] uppercase">
                              {t.fromLocation} ➔ {t.toLocation}
                            </td>
                            <td className="px-5 py-3 font-medium text-slate-600">
                              {t.startDate}
                              {t.endDate ? ` to ${t.endDate}` : ''}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-[9px] font-bold font-mono uppercase px-1.5 py-0.5 rounded ${
                                t.travelType === 'round_trip' 
                                  ? 'bg-indigo-50 border border-indigo-200 text-indigo-700' 
                                  : 'bg-slate-100 border border-slate-200 text-slate-800'
                              }`}>
                                {t.travelType === 'round_trip' ? 'Round Trip' : 'One Way'}
                              </span>
                            </td>
                            <td className="px-4 py-3 space-y-1 max-w-[180px]">
                              <div className="font-mono text-teal-800 font-bold truncate shrink-0" title={t.uploadedFileName}>
                                {t.uploadedFileName}
                              </div>
                              <div className="text-[9.5px] text-slate-400 font-mono">
                                {(t.fileSize / 1024).toFixed(1)} KB ({t.contentType?.split('/').pop()?.toUpperCase()})
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-flex px-2 py-1 rounded-md text-[9px] uppercase tracking-wider ${statusColor}`}>
                                {t.status === 'approved' ? 'Verified' : t.status}
                              </span>
                              {t.remarks && (
                                <p className="text-[9px] text-rose-600 italic bg-rose-50/50 p-1 rounded border border-rose-100 max-w-[150px] leading-tight mt-1 mx-auto">
                                  "{t.remarks}"
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </div>

      {showPrintModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-fade-in text-xs font-sans">
          <div className="bg-white rounded-xl border border-gray-200 shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="px-4 py-3 bg-[#004851] text-white flex justify-between items-center">
              <span className="font-bold flex items-center gap-1.5 uppercase tracking-wider text-[11px] font-mono">
                🔒 Security Notice
              </span>
              <button 
                type="button"
                onClick={() => { setShowPrintModal(false); setCopied(false); }}
                className="text-white hover:text-gray-200 font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-4 text-left">
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-950 rounded-lg flex gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-xs">Print Blocked by Browser</h4>
                  <p className="text-[11px] leading-relaxed mt-0.5 text-amber-900 font-sans">
                    Your web browser blocks initiating a system print dialog directly inside sandboxed preview windows.
                  </p>
                </div>
              </div>
              
              <p className="text-gray-600 leading-relaxed text-[11px] font-sans">
                To securely print or download this report as a PDF, please open this application in a new browser tab.
              </p>

              <div className="flex flex-col gap-2 pt-1 font-sans text-[10px]">
                <a 
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#f37021] hover:bg-[#d95c14] text-white font-bold py-2 px-3 text-center rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open App in New Tab
                </a>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    setCopied(true);
                  }}
                  className="w-full border border-gray-200 hover:bg-gray-50 text-gray-700 py-1.5 px-3 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {copied ? "✓ Address Copied!" : "📋 Copy Web Address"}
                </button>
              </div>
            </div>
            <div className="px-4 py-3 bg-slate-50 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={() => { setShowPrintModal(false); setCopied(false); }}
                className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold rounded-lg cursor-pointer text-[10px] uppercase tracking-wider transition-colors"
              >
                Close Notice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
