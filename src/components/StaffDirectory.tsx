import React, { useState } from 'react';
import { 
  Search, 
  Phone, 
  Mail, 
  Download, 
  MapPin, 
  Building2, 
  Briefcase, 
  Copy, 
  Check, 
  UserPlus, 
  Edit3, 
  FolderDown, 
  Users,
  Eye,
  Activity,
  LayoutGrid,
  List
} from 'lucide-react';
import { User, Department } from '../types';

interface StaffDirectoryProps {
  currentUser: User;
  users: User[];
  departments: Department[];
  isSuperAdmin: boolean;
  onEditUser: (user: User) => void;
  onAddUserClick?: () => void;
  fetchWithAuth: (url: string, options?: any) => Promise<any>;
}

export default function StaffDirectory({
  currentUser,
  users,
  departments,
  isSuperAdmin,
  onEditUser,
  onAddUserClick,
  fetchWithAuth
}: StaffDirectoryProps) {
  const isSuper = isSuperAdmin || (currentUser && (
    currentUser.email?.toLowerCase() === 'taaziz@ideglobal.org' || 
    currentUser.email?.toLowerCase() === 'bangladesh.itsupport@ideglobal.org' || 
    currentUser.email?.toLowerCase() === 'tarikndc@gmail.com'
  ));
  
  const sRole = currentUser.staffDirectoryRole || (isSuper ? 'admin' : (currentUser.role === 'admin' ? 'admin' : 'user'));

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('active');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  if (sRole === 'none') {
    return (
      <div className="bg-white border border-gray-200 p-12 rounded shadow-xs text-center space-y-4 max-w-md mx-auto my-16 font-sans-brand select-none text-left">
        <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto">
          <Users className="w-8 h-8 text-rose-500" />
        </div>
        <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide text-center">Access Restricted</h2>
        <p className="text-xs text-gray-400 leading-relaxed text-center">
          The Staff contact directory database is restricted to administration and authorized personnel only. Regular employees do not have permission to view the staff list.
        </p>
      </div>
    );
  }

  // Filter users based on query
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.phone && user.phone.includes(searchTerm)) ||
      (user.designation && user.designation.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesDept = selectedDept === 'ALL' || user.department === selectedDept;
    const matchesStatus = selectedStatus === 'ALL' || user.status === selectedStatus;

    return matchesSearch && matchesDept && matchesStatus;
  });

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportCSV = () => {
    // Generate CSV from filtered users
    const headers = ['Employee ID', 'Name', 'Email', 'Phone', 'Department', 'Designation', 'Status'];
    const rows = filteredUsers.map(u => [
      u.id, 
      u.name, 
      u.email, 
      u.phone || 'N/A', 
      u.department, 
      u.designation || 'Staff Member', 
      u.status
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `iDE_Bangladesh_Staff_Directory_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 font-sans-brand">
      
      {/* DIRECTORY BAR HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-gray-200 p-4 rounded shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-accent shrink-0" />
            <h1 className="text-sm font-bold font-mono uppercase tracking-wider text-brand-ink">
              Staff Phonebook & Contact Directory
            </h1>
          </div>
          <p className="text-[10px] text-gray-400 mt-1">
            Access direct credentials and contact details of iDE Bangladesh team members.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            onClick={handleExportCSV}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-gray-700 hover:text-brand-ink font-bold font-mono text-[10px] uppercase tracking-wider py-2 px-3 border border-gray-250 rounded shadow-2xs transition-colors cursor-pointer"
            title="Download directory as a spreadsheets-friendly CSV file"
          >
            <FolderDown className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          
          {sRole === 'admin' && onAddUserClick && (
            <button
              onClick={onAddUserClick}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 bg-brand-accent hover:bg-[#00363d] text-white font-bold font-mono text-[10px] uppercase tracking-wider py-2 px-3 rounded shadow-2xs transition-all cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Employee</span>
            </button>
          )}
        </div>
      </div>

      {/* FILTER SEARCH PANEL */}
      <div className="bg-white border border-gray-200 p-4 rounded shadow-xs grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div className="md:col-span-2">
          <label className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1.5">Search Staff Member</label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, email, phone, designation..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50/50 hover:bg-white focus:bg-white text-xs text-brand-ink pl-9 pr-4 py-2 border border-gray-200 rounded focus:ring-1 focus:ring-brand-accent focus:outline-hidden transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1.5">Department/Program</label>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full bg-slate-50/50 hover:bg-white focus:bg-white text-xs text-brand-ink px-3 py-2 border border-gray-200 rounded focus:ring-1 focus:ring-brand-accent focus:outline-hidden transition-all"
          >
            <option value="ALL">Show All Departments</option>
            {departments.map(dept => (
              <option key={dept.id} value={dept.name}>{dept.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1.5">Employment Status</label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full bg-slate-50/50 hover:bg-white focus:bg-white text-xs text-brand-ink px-3 py-2 border border-gray-200 rounded focus:ring-1 focus:ring-brand-accent focus:outline-hidden transition-all"
          >
            <option value="ALL">Show All Statuses</option>
            <option value="active">Active Members Only</option>
            <option value="inactive">Inactive Members Only</option>
          </select>
        </div>
      </div>

      {/* SEARCH COUNTER BANNER & VIEW SWITCHER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[10px] text-gray-400 font-mono uppercase tracking-wide">
        <div>
          <span>Displaying {filteredUsers.length} of {users.length} iDE employee records</span>
          {searchTerm && <span className="ml-2 pl-2 border-l border-gray-200">Filter applied: "{searchTerm}"</span>}
        </div>
        
        <div className="flex items-center bg-gray-100 rounded p-0.5 border border-gray-200 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded transition-all cursor-pointer ${
              viewMode === 'grid' 
                ? 'bg-white text-brand-accent shadow-3xs font-bold font-mono' 
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <LayoutGrid className="w-3 h-3" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded transition-all cursor-pointer ${
              viewMode === 'list' 
                ? 'bg-white text-brand-accent shadow-3xs font-bold font-mono' 
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <List className="w-3 h-3" />
            <span>List</span>
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="bg-white rounded border border-gray-200 overflow-hidden shadow-xs">
          {filteredUsers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-gray-500 font-mono text-[9px] uppercase tracking-wider border-b border-gray-150">
                    <th className="p-3 pl-4 font-bold">Staff Member</th>
                    <th className="p-3 font-bold">Emp ID</th>
                    <th className="p-3 font-bold">Contact Details</th>
                    <th className="p-3 font-bold">Department</th>
                    <th className="p-3 font-bold">Location</th>
                    <th className="p-3 font-bold text-center">Blood</th>
                    <th className="p-3 font-bold text-center">Status</th>
                    {sRole === 'admin' && <th className="p-3 font-bold text-right pr-4">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredUsers.map((user) => {
                    const staffFullName = user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.name;
                    const initials = staffFullName
                      .split(' ')
                      .filter(n => n.length > 0)
                      .map(n => n[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase();
                    
                    let hash = 0;
                    for (let i = 0; i < user.email.length; i++) {
                      hash = user.email.charCodeAt(i) + ((hash << 5) - hash);
                    }
                    const colors = [
                      'bg-[#004851]/10 text-[#004851]',
                      'bg-[#009fad]/10 text-[#009fad]',
                      'bg-[#f37021]/10 text-[#f37021]',
                      'bg-indigo-100 text-indigo-700',
                      'bg-purple-100 text-purple-700',
                      'bg-emerald-100 text-emerald-700',
                      'bg-teal-100 text-teal-700',
                    ];
                    const colorClass = colors[Math.abs(hash) % colors.length];
                    const isCurrentStaffAdmin = sRole === 'admin';

                    return (
                      <tr 
                        key={user.id} 
                        className={`hover:bg-slate-50/50 transition-all ${
                          user.status === 'inactive' ? 'opacity-60 bg-gray-50/50' : ''
                        }`}
                      >
                        <td className="p-3 pl-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            {user.passportPhoto ? (
                              <img 
                                src={user.passportPhoto} 
                                alt={staffFullName} 
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-full object-cover shrink-0 select-none border border-slate-250 shadow-3xs"
                              />
                            ) : (
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-mono font-bold text-[10px] shrink-0 select-none ${colorClass}`}>
                                {initials}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-gray-800 flex items-center gap-1.5 leading-none">
                                <span className="truncate text-xs">{staffFullName}</span>
                                {user.id === currentUser.id && (
                                  <span className="bg-[#009fad]/10 text-[#009fad] text-[8px] font-bold font-mono px-1 rounded uppercase scale-90">You</span>
                                )}
                              </div>
                              <div className="text-[10px] text-gray-400 mt-1 font-medium font-mono uppercase truncate max-w-[150px]" title={user.designation || 'Staff Member'}>
                                {user.designation || 'Staff Member'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="p-3 whitespace-nowrap font-mono text-gray-600 font-semibold text-[11px]">
                          {user.empId || 'N/A'}
                        </td>

                        <td className="p-3 space-y-1 text-[11px]">
                          <div className="flex items-center justify-between gap-1.5 bg-slate-50 hover:bg-slate-100 p-1.5 rounded transition-all max-w-[200px] group/item">
                            <a 
                              href={`mailto:${user.email}`}
                              className="flex items-center gap-1.5 text-gray-655 hover:text-brand-accent hover:underline font-mono truncate"
                            >
                              <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span>{user.email}</span>
                            </a>
                            <button
                              onClick={() => handleCopyText(user.email, `${user.id}-email-list`)}
                              className="opacity-0 group-hover/item:opacity-100 text-gray-400 hover:text-brand-accent p-0.5 cursor-pointer"
                              title="Copy email to clipboard"
                            >
                              {copiedId === `${user.id}-email-list` ? (
                                <Check className="w-3 h-3 text-emerald-600 font-bold" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                          
                          <div className="flex items-center justify-between gap-1.5 bg-slate-50 hover:bg-slate-100 p-1.5 rounded transition-all max-w-[200px] group/item2">
                            {user.phone ? (
                              <>
                                <a 
                                  href={`tel:${user.phone}`}
                                  className="flex items-center gap-1.5 text-gray-655 hover:text-brand-accent hover:underline font-mono truncate"
                                >
                                  <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                  <span>{user.phone}</span>
                                </a>
                                <button
                                  onClick={() => handleCopyText(user.phone || '', `${user.id}-phone-list`)}
                                  className="opacity-0 group-hover/item2:opacity-100 text-gray-400 hover:text-brand-accent p-0.5 cursor-pointer"
                                  title="Copy phone to clipboard"
                                >
                                  {copiedId === `${user.id}-phone-list` ? (
                                    <Check className="w-3 h-3 text-emerald-600 font-bold" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </>
                            ) : (
                              <div className="flex items-center gap-1.5 text-gray-300 italic text-[10px]">
                                <Phone className="w-3.5 h-3.5 text-gray-200 shrink-0" />
                                <span>No number</span>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          <div className="text-gray-800 font-bold text-[11px]">{user.department}</div>
                          <div className="text-[10px] text-gray-400 mt-1 font-mono uppercase tracking-wider truncate max-w-[150px]" title={user.deptProgram || user.department}>
                            {user.deptProgram || 'Bangladesh Ops'}
                          </div>
                        </td>

                        <td className="p-3 whitespace-nowrap text-gray-700">
                          <div className="flex items-center gap-1.5 text-xs font-semibold">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span>{user.locationDistrict || 'Dhaka HQ'}</span>
                          </div>
                        </td>

                        <td className="p-3 text-center whitespace-nowrap">
                          {user.bloodGroup ? (
                            <span className="bg-rose-50 text-rose-600 text-[10px] font-black px-2 py-0.5 rounded border border-rose-150 font-mono">
                              {user.bloodGroup}
                            </span>
                          ) : (
                            <span className="text-gray-300 font-mono">-</span>
                          )}
                        </td>

                        <td className="p-3 text-center whitespace-nowrap">
                          <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-[8px] font-bold font-mono uppercase tracking-wider border ${
                            user.status === 'inactive' 
                              ? 'bg-rose-50 border-rose-200 text-rose-700 font-bold' 
                              : 'bg-emerald-50 border-emerald-200 text-emerald-800 font-bold'
                          }`}>
                            {user.status === 'active' ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        {isCurrentStaffAdmin && (
                          <td className="p-3 text-right pr-4 whitespace-nowrap">
                            <button
                              onClick={() => onEditUser(user)}
                              className="inline-flex items-center gap-1 text-[11px] text-brand-accent hover:text-[#002d33] font-mono uppercase tracking-wider font-extrabold py-1 px-2 rounded hover:bg-slate-50 border border-gray-200 shadow-3xs transition-colors"
                            >
                              <Edit3 className="w-3 h-3 text-brand-accent" />
                              <span>Edit</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-white text-center py-12 rounded">
              <Search className="w-8 h-8 text-gray-300 mx-auto mb-3" />
              <p className="text-xs font-bold font-mono text-gray-800 uppercase tracking-wider">No Employees Match Filter Queries</p>
              <p className="text-[10px] text-gray-400 mt-1 max-w-md mx-auto">Try typing a different name, designation, or modifying the program department filter parameters.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => {
              const staffFullName = user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.name;
              const initials = staffFullName
                .split(' ')
                .filter(n => n.length > 0)
                .map(n => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
              
              // Generate a persistent nice tone color based on email string hash value
              let hash = 0;
              for (let i = 0; i < user.email.length; i++) {
                hash = user.email.charCodeAt(i) + ((hash << 5) - hash);
              }
              const colors = [
                'bg-[#004851]/10 text-[#004851]',
                'bg-[#009fad]/10 text-[#009fad]',
                'bg-[#f37021]/10 text-[#f37021]',
                'bg-blue-100 text-blue-700',
                'bg-indigo-100 text-indigo-700',
                'bg-purple-100 text-purple-700',
                'bg-emerald-100 text-emerald-700',
                'bg-teal-100 text-teal-700',
              ];
              const colorClass = colors[Math.abs(hash) % colors.length];

              const isCurrentStaffAdmin = sRole === 'admin';

              return (
                <div 
                  key={user.id} 
                  className={`bg-white rounded border border-gray-200 relative overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col group ${
                    user.status === 'inactive' ? 'opacity-65 grayscale bg-slate-50/50' : ''
                  }`}
                >
                  {/* Horizontal status accent bar */}
                  <div className={`h-1 w-full ${user.status === 'inactive' ? 'bg-gray-300' : 'bg-brand-accent'}`} />

                  {/* Top Badge Indicators */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    {user.status === 'inactive' && (
                      <span className="bg-rose-50 border border-rose-250 text-rose-750 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase">
                        Inactive
                      </span>
                    )}
                    {user.id === currentUser.id && (
                      <span className="bg-[#009fad]/10 border border-[#009fad]/20 text-[#009fad] text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase">
                        You
                      </span>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    {/* Top info row */}
                    <div className="flex gap-4 items-start">
                      {/* Circle Avatar */}
                      {user.passportPhoto ? (
                        <img 
                          src={user.passportPhoto} 
                          alt={staffFullName} 
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover shrink-0 select-none border border-slate-200/80 shadow-3xs"
                        />
                      ) : (
                        <div className={`w-11 h-11 rounded-full flex items-center justify-center font-mono font-bold text-xs shrink-0 select-none ${colorClass}`}>
                          {initials}
                        </div>
                      )}

                      <div className="space-y-1 min-w-0 pr-8">
                        <h3 className="font-bold text-xs leading-tight text-brand-ink font-sans-brand truncate group-hover:text-brand-accent transition-colors" title={staffFullName}>
                          {staffFullName}
                        </h3>
                        <div className="flex items-center gap-1 text-[9px] text-gray-500 font-medium">
                          <Briefcase className="w-3 h-3 text-gray-400 shrink-0" />
                          <span className="truncate">{user.designation || 'Staff Member'}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[9px] text-gray-500 font-mono uppercase tracking-wide">
                          <Building2 className="w-3 h-3 text-gray-400 shrink-0" />
                          <span>Dept: <strong className="text-brand-ink/90">{user.department}</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* Biometric & Placement Grid details */}
                    <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-50/60 p-2.5 rounded border border-gray-150 font-sans-brand">
                      <div className="flex items-center gap-1 text-slate-700 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 animate-pulse" />
                        <span className="truncate font-semibold" title={user.locationDistrict || 'Dhaka HQ'}>
                          {user.locationDistrict || 'Dhaka HQ'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-slate-700 min-w-0">
                        <span className="font-mono text-[9px] font-bold text-gray-400 shrink-0 uppercase">ID:</span>
                        <span className="font-mono font-bold text-slate-800 truncate">
                          {user.empId || 'N/A'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-slate-700 min-w-0">
                        <span className="text-[11px] shrink-0">🩸</span>
                        <span className="truncate">
                          Blood: <strong className="text-rose-600 font-black">{user.bloodGroup || 'N/A'}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-slate-700 min-w-0">
                        <Building2 className="w-3.5 h-3.5 text-[#009fad] shrink-0" />
                        <span className="truncate font-medium text-slate-800" title={user.deptProgram || user.department}>
                          {user.deptProgram || user.department || 'N/A'}
                        </span>
                      </div>
                    </div>

                    {/* Partition line */}
                    <div className="border-t border-gray-100"></div>

                    {/* Contacts Column */}
                    <div className="space-y-2 text-[10px]">
                      {/* Email */}
                      <div className="flex items-center justify-between gap-2 text-gray-655 bg-slate-50 hover:bg-slate-100 p-1.5 rounded transition-all group/cli">
                        <a 
                          href={`mailto:${user.email}`}
                          className="flex items-center gap-2 truncate text-xs hover:text-brand-accent hover:underline font-mono"
                        >
                          <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span>{user.email}</span>
                        </a>
                        <button
                          onClick={() => handleCopyText(user.email, `${user.id}-email`)}
                          className="opacity-0 group-hover/cli:opacity-100 text-gray-400 hover:text-brand-accent p-0.5"
                          title="Copy email to clipboard"
                        >
                          {copiedId === `${user.id}-email` ? (
                            <Check className="w-3 h-3 text-emerald-600 font-bold" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      {/* Phone phone line */}
                      <div className="flex items-center justify-between gap-2 text-gray-655 bg-slate-50 hover:bg-slate-100 p-1.5 rounded transition-all group/cli">
                        {user.phone ? (
                          <a 
                            href={`tel:${user.phone}`}
                            className="flex items-center gap-2 truncate text-xs hover:text-brand-accent hover:underline font-mono"
                          >
                            <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span>{user.phone}</span>
                          </a>
                        ) : (
                          <div className="flex items-center gap-2 text-gray-400 font-mono text-[9px] italic">
                            <Phone className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                            <span>No Number Listed</span>
                          </div>
                        )}
                        
                        {user.phone && (
                          <button
                            onClick={() => handleCopyText(user.phone || '', `${user.id}-phone`)}
                            className="opacity-0 group-hover/cli:opacity-100 text-gray-400 hover:text-brand-accent p-0.5"
                            title="Copy phone number to clipboard"
                          >
                            {copiedId === `${user.id}-phone` ? (
                              <Check className="w-3 h-3 text-emerald-600 font-bold" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Footer for Admin operations */}
                  {isCurrentStaffAdmin && (
                    <div className="bg-slate-50 border-t border-gray-150 p-2.5 px-4 flex justify-between items-center text-[10px]">
                      <span className="text-gray-400 font-mono">ID: {user.id}</span>
                      <button
                        onClick={() => onEditUser(user)}
                        className="flex items-center gap-1 text-xs text-brand-accent hover:text-[#002d33] font-bold"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Credentials</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="bg-white border border-gray-200 text-center py-12 col-span-3 rounded">
              <Search className="w-8 h-8 text-gray-300 mx-auto mb-3" />
              <p className="text-xs font-bold font-mono text-gray-800 uppercase tracking-wider">No Employees Match Filter Queries</p>
              <p className="text-[10px] text-gray-400 mt-1 max-w-md mx-auto">Try typing a different name, designation, or modifying the program department filter parameters.</p>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
