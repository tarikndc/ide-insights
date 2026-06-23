import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, FileText, Package, BarChart3, Users, LogOut, 
  Search, RefreshCw, AlertTriangle, ChevronRight, Bell, Mail, 
  Clock, Shield, Key, Eye, EyeOff, Check, X, Plus, Trash2, 
  Building2, UserCheck, Settings, CornerDownRight, CheckCircle2, ListFilter,
  Car, ArrowLeft, Handshake, ShieldCheck
} from 'lucide-react';
import { 
  User, InventoryItem, Requisition, StockTransaction, 
  Notification, Department, VehicleBooking, Vehicle, TravelTicket, MoU, SLA
} from './types';

// Importing child components
import AdminInventory from './components/AdminInventory';
import AdminRequisitions from './components/AdminRequisitions';
import AdminReports from './components/AdminReports';
import UserRequisitions from './components/UserRequisitions';
import NotificationCenter from './components/NotificationCenter';
import CarPoolService from './components/CarPoolService';
import StaffDirectory from './components/StaffDirectory';
import CategoryManagerModal from './components/CategoryManagerModal';
import TicketManagement from './components/TicketManagement';
import MoUManagement from './components/MoUManagement';
import SLAManagement from './components/SLAManagement';

const PRESET_USERS = [
  {
    name: "Tarik Aziz",
    email: "tarikndc@gmail.com",
    designation: "Super Admin",
    role: "admin",
    team: "IT Operation Hub",
    description: "Full master-platform privileges: Configure rosters, manage team roles, allocate store codes, and inspect system audit ledgers."
  },
  {
    name: "Farzana Chowdhury",
    email: "fchowdhury@ideglobal.org",
    designation: "App Admin / Logistics Coordinator",
    role: "admin",
    team: "Administration & Logistics",
    description: "Approve pending stationery stock requisitions, manage primary inventory items lists, and inspect automated store reports."
  },
  {
    name: "Abdullah Al Mansur",
    email: "aamansur@ideglobal.org",
    designation: "App Admin / Fleet Assistant",
    role: "admin",
    team: "Operations Transport Division",
    description: "Administers vehicle dispatch pools, reviews requisitions, and oversees the complete organizational car bookings queue."
  },
  {
    name: "Nazmul Huda",
    email: "nhuda@ideglobal.org",
    role: "user",
    designation: "CCSU Officer",
    team: "Climate-Smart Agriculture (CCSU)",
    description: "Standard employee access: Request stationery, submit new store requisitions, and book corporate car pool slots."
  },
  {
    name: "Shahnaz Rafia",
    email: "shahnaz.rafia@ideglobal.org",
    role: "user",
    designation: "TLTN Member",
    team: "Technical Services Unit (TLTN)",
    description: "Standard employee access: Instantly submit requisitions, check contact numbers, and view public vehicle availability."
  },
  {
    name: "Mayaz Kabir",
    email: "mkabir@ideglobal.org",
    role: "user",
    designation: "Oporajita Project Lead",
    team: "Oporajita Women's Empowerment",
    description: "Standard employee access: Manage personal requisitions, check team contact info, and create travel booking requests."
  }
];

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('shq_token'));
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('shq_user');
      if (!saved || saved === 'undefined') return null;
      return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse cached user payload:', e);
      localStorage.removeItem('shq_user');
      localStorage.removeItem('shq_token');
      return null;
    }
  });

  // UI state
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [initialReportTab, setInitialReportTab] = useState<'inventory' | 'requisitions' | 'lowstock' | 'department' | 'user' | 'carpool' | 'tickets'>('inventory');

  const handleNavigateToReports = (subTab: 'inventory' | 'requisitions' | 'lowstock' | 'department' | 'user' | 'carpool' | 'tickets') => {
    setInitialReportTab(subTab);
    setActiveTab('reports');
  };
  const [notifOpen, setNotifOpen] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiSuccess, setApiSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Custom Confirmation Dialog State
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const requestConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmState({
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmState(null);
      }
    });
  };

  // Clear notification bulletins when the current screen (tab) is switched
  useEffect(() => {
    setApiSuccess(null);
    setApiError(null);
  }, [activeTab]);

  // Timed auto-dismiss to ensure the general notification area remains clear once operations are completed
  useEffect(() => {
    if (apiSuccess) {
      const timer = setTimeout(() => {
        setApiSuccess(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [apiSuccess]);

  useEffect(() => {
    if (apiError) {
      const timer = setTimeout(() => {
        setApiError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [apiError]);

  // Authentication form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginMethod, setLoginMethod] = useState<'sso' | 'password'>('password');
  const [hoveredAppNode, setHoveredAppNode] = useState<string | null>(null);
  const [isSlaHovered, setIsSlaHovered] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [showSandboxPool, setShowSandboxPool] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerDept, setRegisterDept] = useState('Shared');

  // Profile completion form states
  const [showProfileUpdateForceModal, setShowProfileUpdateForceModal] = useState(false);
  const [profFirstName, setProfFirstName] = useState('');
  const [profLastName, setProfLastName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profBloodGroup, setProfBloodGroup] = useState('');
  const [profEmpId, setProfEmpId] = useState('');
  const [profDesignation, setProfDesignation] = useState('');
  const [profDeptProgram, setProfDeptProgram] = useState('');
  const [profLocationDistrict, setProfLocationDistrict] = useState('');
  const [profPassportPhoto, setProfPassportPhoto] = useState('');
  const [profPhotoError, setProfPhotoError] = useState<string | null>(null);
  const [profFormError, setProfFormError] = useState<string | null>(null);
  const [profSaving, setProfSaving] = useState(false);

  // Synchronize profile form state when currentUser changes or logs in
  useEffect(() => {
    if (currentUser) {
      // Split display name if first/last are missing initially
      const nameParts = (currentUser.name || '').split(' ');
      const fName = currentUser.firstName || nameParts[0] || '';
      const lName = currentUser.lastName || nameParts.slice(1).join(' ') || '';
      
      setProfFirstName(fName);
      setProfLastName(lName);
      setProfPhone(currentUser.phone || '');
      setProfBloodGroup(currentUser.bloodGroup || '');
      setProfEmpId(currentUser.empId || '');
      setProfDesignation(currentUser.designation || '');
      setProfDeptProgram(currentUser.deptProgram || currentUser.department || '');
      setProfLocationDistrict(currentUser.locationDistrict || 'Dhaka HQ');
      setProfPassportPhoto(currentUser.passportPhoto || '');
    } else {
      setProfFirstName('');
      setProfLastName('');
      setProfPhone('');
      setProfBloodGroup('');
      setProfEmpId('');
      setProfDesignation('');
      setProfDeptProgram('');
      setProfLocationDistrict('');
      setProfPassportPhoto('');
    }
    setProfPhotoError(null);
    setProfFormError(null);
  }, [currentUser]);

  // Photo size, aspects & dimensions processor supplying auto-cropping/compressing
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setProfPhotoError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      
      const img = new Image();
      img.onload = () => {
        try {
          // Create offscreen canvas corresponding strictly to biometric format (591x709px)
          const canvas = document.createElement('canvas');
          canvas.width = 591;
          canvas.height = 709;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setProfPhotoError('Failed initializing graphic processing canvas.');
            return;
          }

          // Calculate aspect cover scale and positioning to center crop
          const srcWidth = img.width;
          const srcHeight = img.height;
          const scale = Math.max(591 / srcWidth, 709 / srcHeight);
          
          const destWidth = srcWidth * scale;
          const destHeight = srcHeight * scale;
          const xOffset = (591 - destWidth) / 2;
          const yOffset = (709 - destHeight) / 2;

          // Render canvas context
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, 591, 709);
          ctx.drawImage(img, xOffset, yOffset, destWidth, destHeight);

          // Progressive quality optimization to stay strictly under 100KB
          let quality = 0.85;
          let compressedBase64 = canvas.toDataURL('image/jpeg', quality);
          let estimatedSize = compressedBase64.length * 0.75;

          while (estimatedSize > 95 * 1024 && quality > 0.1) {
            quality -= 0.15;
            compressedBase64 = canvas.toDataURL('image/jpeg', quality);
            estimatedSize = compressedBase64.length * 0.75;
          }

          setProfPassportPhoto(compressedBase64);
          setProfPhotoError(null);
        } catch (err) {
          setProfPhotoError('An issue occurred while crop-formatting. Please select another image.');
        }
      };
      img.onerror = () => {
        setProfPhotoError('Failed reading image structure. Try selecting a different PNG/JPG file.');
      };
      img.src = dataUrl;
    };
    reader.onerror = () => {
      setProfPhotoError('FileReader failure while loading file payload.');
    };
    reader.readAsDataURL(file);
  };

  // Admin-specific photo uploader for user profile edits
  const handleEditUserPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditUserPhotoError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      
      const img = new Image();
      img.onload = () => {
        try {
          // Create offscreen canvas corresponding strictly to biometric format (591x709px)
          const canvas = document.createElement('canvas');
          canvas.width = 591;
          canvas.height = 709;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setEditUserPhotoError('Failed initializing graphic processing canvas.');
            return;
          }

          // Calculate aspect cover scale and positioning to center crop
          const srcWidth = img.width;
          const srcHeight = img.height;
          const scale = Math.max(591 / srcWidth, 709 / srcHeight);
          
          const destWidth = srcWidth * scale;
          const destHeight = srcHeight * scale;
          const xOffset = (591 - destWidth) / 2;
          const yOffset = (709 - destHeight) / 2;

          // Render canvas context
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, 591, 709);
          ctx.drawImage(img, xOffset, yOffset, destWidth, destHeight);

          // Progressive quality optimization to stay strictly under 100KB
          let quality = 0.85;
          let compressedBase64 = canvas.toDataURL('image/jpeg', quality);
          let estimatedSize = compressedBase64.length * 0.75;

          while (estimatedSize > 95 * 1024 && quality > 0.1) {
            quality -= 0.15;
            compressedBase64 = canvas.toDataURL('image/jpeg', quality);
            estimatedSize = compressedBase64.length * 0.75;
          }

          setEditUserPhoto(compressedBase64);
          setEditUserPhotoError(null);
        } catch (err) {
          setEditUserPhotoError('An issue occurred while crop-formatting. Please select another image.');
        }
      };
      img.onerror = () => {
        setEditUserPhotoError('Failed reading image structure. Try selecting a different PNG/JPG file.');
      };
      img.src = dataUrl;
    };
    reader.onerror = () => {
      setEditUserPhotoError('FileReader failure while loading file payload.');
    };
    reader.readAsDataURL(file);
  };

  // Programmatic generator to create strict 591x709px image for testing convenience
  const handleGenerateSamplePassportPhoto = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 591;
    canvas.height = 709;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // 1. Background (Classic corporate studio backdrop)
      const gradient = ctx.createRadialGradient(295, 354, 100, 295, 354, 400);
      gradient.addColorStop(0, '#e0f2fe'); // sky-50
      gradient.addColorStop(1, '#0284c7'); // sky-600
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 591, 709);

      // 2. Decorative grid/vibe for security clearance passport photo
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.3;
      for (let i = 50; i < 591; i += 50) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 709);
        ctx.stroke();
      }
      for (let j = 50; j < 709; j += 50) {
        ctx.beginPath();
        ctx.moveTo(0, j);
        ctx.lineTo(591, j);
        ctx.stroke();
      }
      ctx.globalAlpha = 1.0;

      // 3. User Avatar Outline - Head
      ctx.fillStyle = '#1e293b'; // slate-800 suit / avatar dark outline
      ctx.beginPath();
      ctx.arc(295, 270, 110, 0, Math.PI * 2);
      ctx.fill();

      // Face inner
      ctx.fillStyle = '#fed7aa'; // orange-200 skin tone
      ctx.beginPath();
      ctx.arc(295, 270, 95, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(260, 255, 10, 0, Math.PI * 2);
      ctx.arc(330, 255, 10, 0, Math.PI * 2);
      ctx.fill();

      // Sharp details
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(263, 252, 3, 0, Math.PI * 2);
      ctx.arc(333, 252, 3, 0, Math.PI * 2);
      ctx.fill();

      // Smiling mouth
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(295, 290, 40, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();

      // Hair silhouette
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(295, 205, 50, 0, Math.PI * 2); 
      ctx.fill();
      ctx.fillRect(200, 195, 190, 80);

      // 4. Suit shoulders
      ctx.fillStyle = '#0f172a'; 
      ctx.beginPath();
      ctx.moveTo(110, 709);
      ctx.quadraticCurveTo(160, 450, 295, 450);
      ctx.quadraticCurveTo(430, 450, 481, 709);
      ctx.closePath();
      ctx.fill();

      // White collar
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(250, 450);
      ctx.lineTo(295, 510);
      ctx.lineTo(340, 450);
      ctx.closePath();
      ctx.fill();

      // Red tie
      ctx.fillStyle = '#f37021';
      ctx.beginPath();
      ctx.moveTo(280, 500);
      ctx.lineTo(295, 650);
      ctx.lineTo(310, 500);
      ctx.closePath();
      ctx.fill();

      // 5. Official Passport labels
      ctx.fillStyle = '#f37021';
      ctx.font = 'bold 22px Courier New';
      ctx.textAlign = 'center';
      ctx.fillText('iDE BANGLADESH', 295, 50);

      ctx.fillStyle = '#004851';
      ctx.font = 'bold 16px Courier New';
      ctx.fillText('BIOMETRIC VALIDATED', 295, 80);

      ctx.strokeStyle = '#004851';
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, 591, 709); 

      // Convert to base64 jpeg under 100KB
      const photoBase64 = canvas.toDataURL('image/jpeg', 0.85);
      setProfPassportPhoto(photoBase64);
      setProfPhotoError(null);
    }
  };

  // Profile save request dispatcher
  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setProfFormError(null);

    // Validate EMP ID format matching iDE0123 (iDE followed by strictly 4 digits)
    const empIdRegex = /^iDE\d{4}$/;
    if (!empIdRegex.test(profEmpId)) {
      setProfFormError('Employee ID must strictly match format iDE0123 (capital "iDE" followed by exactly 4 digits).');
      return;
    }

    if (!profFirstName.trim() || !profLastName.trim()) {
      setProfFormError('First Name and Last Name are required.');
      return;
    }

    if (!profPhone.trim()) {
      setProfFormError('Phone Number is required.');
      return;
    }

    if (!profBloodGroup) {
      setProfFormError('Blood Group selection is required.');
      return;
    }

    if (!profDesignation.trim()) {
      setProfFormError('Designation is required.');
      return;
    }

    if (!profDeptProgram.trim()) {
      setProfFormError('Department / Program is required.');
      return;
    }

    if (!profLocationDistrict.trim()) {
      setProfFormError('Location / District is required.');
      return;
    }

    if (!profPassportPhoto) {
      setProfFormError('Passport photograph is required. Please upload a 591×709px file or generate one instantly.');
      return;
    }

    setProfSaving(true);
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          firstName: profFirstName.trim(),
          lastName: profLastName.trim(),
          phone: profPhone.trim(),
          bloodGroup: profBloodGroup,
          empId: profEmpId.trim(),
          designation: profDesignation.trim(),
          deptProgram: profDeptProgram.trim(),
          locationDistrict: profLocationDistrict.trim(),
          passportPhoto: profPassportPhoto
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to update profile details.');
      }

      const updatedUser = await response.json();
      setCurrentUser(updatedUser);
      localStorage.setItem('shq_user', JSON.stringify(updatedUser));
      setShowProfileUpdateForceModal(false);
      
      // Update global users list
      setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
      
      setApiSuccess('Profile completed and updated successfully!');
      setTimeout(() => setApiSuccess(null), 4000);
    } catch (err: any) {
      setProfFormError(err.message || 'Connection or system failure.');
    } finally {
      setProfSaving(false);
    }
  };

  // Password Reset Modal states
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetCurrentPass, setResetCurrentPass] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [resetSubmitting, setResetSubmitting] = useState(false);

  const [adminPassSuccess, setAdminPassSuccess] = useState<string | null>(null);
  const [adminPassError, setAdminPassError] = useState<string | null>(null);
  const [adminPassSubmitting, setAdminPassSubmitting] = useState(false);

  const openPasswordChangeModal = () => {
    setResetCurrentPass('');
    setResetNewPass('');
    setResetConfirmPass('');
    setResetError(null);
    setResetSuccess(null);
    setShowResetPasswordModal(true);
  };

  // Database core state lists
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [bookings, setBookings] = useState<VehicleBooking[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [dbCategories, setDbCategories] = useState<string[]>([]);
  const [tickets, setTickets] = useState<TravelTicket[]>([]);
  const [mous, setMous] = useState<MoU[]>([]);
  const [slas, setSLAs] = useState<SLA[]>([]);

  // Stats dashboard state
  const [stats, setStats] = useState({
    totalInventory: 0,
    stockValue: 0,
    pendingRequests: 0,
    lowStockAlerts: 0
  });

  // Search filter for transactions ledger dashboard side
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [userSearchText, setUserSearchText] = useState('');

  // Team & User administration panel states
  const [newDeptId, setNewDeptId] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserDept, setNewUserDept] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'user'>('user');
  const [newUserPass, setNewUserPass] = useState('12345');
  const [newUserPhone, setNewUserPhone] = useState('');

  // User Editing state variables
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserEmail, setEditUserEmail] = useState('');
  const [editUserDept, setEditUserDept] = useState('');
  const [editUserRole, setEditUserRole] = useState<'admin' | 'user'>('user');
  const [editUserStatus, setEditUserStatus] = useState<'active' | 'inactive'>('active');
  const [editUserPass, setEditUserPass] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserDesignation, setEditUserDesignation] = useState('');
  const [editUserInventoryRole, setEditUserInventoryRole] = useState<'admin' | 'user' | 'none'>('user');
  const [editUserCarPoolRole, setEditUserCarPoolRole] = useState<'admin' | 'user' | 'none'>('user');
  const [editUserStaffDirectoryRole, setEditUserStaffDirectoryRole] = useState<'admin' | 'user' | 'none'>('user');
  const [editUserMoURole, setEditUserMoURole] = useState<'admin' | 'user' | 'none'>('user');
  const [editUserSLARole, setEditUserSLARole] = useState<'admin' | 'user' | 'none'>('none');
  const [editUserPhoto, setEditUserPhoto] = useState('');
  const [editUserPhotoError, setEditUserPhotoError] = useState<string | null>(null);
  const [editUserFirstName, setEditUserFirstName] = useState('');
  const [editUserLastName, setEditUserLastName] = useState('');
  const [editUserEmpId, setEditUserEmpId] = useState('');
  const [editUserBloodGroup, setEditUserBloodGroup] = useState('');
  const [editUserDeptProgram, setEditUserDeptProgram] = useState('');
  const [editUserLocationDistrict, setEditUserLocationDistrict] = useState('');

  // Application-wide Context & Hub Routing
  const [appContext, setAppContext] = useState<'portal' | 'inventory_hub' | 'carpool_hub' | 'staff_directory' | 'super_admin' | 'ticket_hub' | 'mou_hub' | 'sla_hub'>('portal');
  const [addUserModalOpen, setAddUserModalOpen] = useState(false);
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);

  // New User Creation Extended states
  const [newUserDesignation, setNewUserDesignation] = useState('');
  const [newUserInventoryRole, setNewUserInventoryRole] = useState<'admin' | 'user' | 'none'>('user');
  const [newUserCarPoolRole, setNewUserCarPoolRole] = useState<'admin' | 'user' | 'none'>('user');
  const [newUserStaffDirectoryRole, setNewUserStaffDirectoryRole] = useState<'admin' | 'user' | 'none'>('user');
  const [newUserMoURole, setNewUserMoURole] = useState<'admin' | 'user' | 'none'>('user');
  const [newUserSLARole, setNewUserSLARole] = useState<'admin' | 'user' | 'none'>('none');

  const startEditingUser = (u: User) => {
    setEditingUser(u);
    setEditUserName(u.name);
    setEditUserEmail(u.email);
    setEditUserDept(u.department);
    setEditUserRole(u.role);
    setEditUserStatus(u.status);
    setEditUserPhone(u.phone || '');
    setEditUserPass('');
    setEditUserDesignation(u.designation || 'Staff Member');
    setEditUserInventoryRole(u.inventoryRole || 'user');
    setEditUserCarPoolRole(u.carPoolRole || 'user');
    setEditUserStaffDirectoryRole(u.staffDirectoryRole || 'user');
    setEditUserMoURole(u.mouRole || 'user');
    setEditUserSLARole(u.slaRole || 'none');
    setEditUserPhoto(u.passportPhoto || '');
    setEditUserPhotoError(null);
    setEditUserFirstName(u.firstName || u.name.split(' ')[0] || '');
    setEditUserLastName(u.lastName || u.name.split(' ').slice(1).join(' ') || '');
    setEditUserEmpId(u.empId || '');
    setEditUserBloodGroup(u.bloodGroup || '');
    setEditUserDeptProgram(u.deptProgram || u.department || '');
    setEditUserLocationDistrict(u.locationDistrict || 'Dhaka HQ');
  };

  // Listen for message from Google OAuth popup window
  useEffect(() => {
    const handleGoogleMessage = (event: MessageEvent) => {
      // Trust messages originating from the same system domain
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
        return;
      }

      const data = event.data;
      if (!data) return;

      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        setLoading(true);
        setAuthError(null);
        try {
          localStorage.setItem('shq_token', data.token);
          localStorage.setItem('shq_user', JSON.stringify(data.user));
          setToken(data.token);
          setCurrentUser(data.user);
          setActiveTab('dashboard');
        } catch (e: any) {
          setAuthError('Failed to parse Google Workspace session credentials.');
        } finally {
          setLoading(false);
        }
      } else if (data.type === 'OAUTH_AUTH_FAILURE') {
        setAuthError(data.error || 'Google Authentication failed.');
        setLoading(false);
      }
    };

    window.addEventListener('message', handleGoogleMessage);
    return () => window.removeEventListener('message', handleGoogleMessage);
  }, []);

  // Fetch public departments on mount for registration forms
  useEffect(() => {
    const fetchPublicDepts = async () => {
      try {
        const response = await fetch('/api/public/departments');
        if (response.ok) {
          const data = await response.json();
          setDepartments(data);
        }
      } catch (e) {
        console.error("Failed fetching public departments on mount:", e);
      }
    };
    fetchPublicDepts();
  }, []);

  // Request credentials URL from client and present popup
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      let fetchUrl = '/api/auth/google/url';
      if (loginEmail && loginEmail.trim()) {
        const emailToVerify = loginEmail.trim().toLowerCase();
        if (!isAllowedEmail(emailToVerify)) {
          setAuthError('Access restricted. Please use an official iDE email or registered directory email.');
          setLoading(false);
          return;
        }
        fetchUrl += `?login_hint=${encodeURIComponent(emailToVerify)}`;
      }

      const response = await fetch(fetchUrl);
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to initialize Google Authentication provider.');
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
        throw new Error('Sign-In popup blocked. Please check your browser popup blocker settings.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Google authentication error occurred.');
      setLoading(false);
    }
  };

  const isAllowedEmail = (email: string): boolean => {
    if (!email) return false;
    const normalized = email.toLowerCase().trim();
    return (
      normalized.endsWith('@ideglobal.org') || 
      normalized.endsWith('@idebangladesh.org') || 
      normalized === 'tarikndc@gmail.com' ||
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
    );
  };

  // Trigger quick login matching identity profile
  const handleQuickLogin = async (email: string) => {
    if (!isAllowedEmail(email)) {
      setAuthError('Access restricted. Only official iDE emails (@ideglobal.org, @idebangladesh.org) or registered directory users are permitted.');
      return;
    }
    setAuthError(null);
    setLoading(true);
    try {
      const response = await fetch('/api/auth/quick-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Identity matching authentication failed.');
      }
      localStorage.setItem('shq_token', data.token);
      localStorage.setItem('shq_user', JSON.stringify(data.user));
      setToken(data.token);
      setCurrentUser(data.user);
      
      // Default to main portal dashboard
      setAppContext('portal');
      setActiveTab('dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'System identity matching error.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger quick manual sign up and register flow
  const handleQuickRegister = async (name: string, email: string, passwordString: string, department: string) => {
    if (!isAllowedEmail(email)) {
      setAuthError('Registration denied. Only official @ideglobal.org accounts or authorized emails are permitted.');
      return;
    }
    setAuthError(null);
    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: passwordString, department })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Registration and identity creation failed.');
      }
      localStorage.setItem('shq_token', data.token);
      localStorage.setItem('shq_user', JSON.stringify(data.user));
      setToken(data.token);
      setCurrentUser(data.user);
      
      // Default views configuration
      setAppContext('portal');
      setActiveTab('dashboard');
      setApiSuccess(`Successfully registered workspace identity and linked to email "${email}".`);
    } catch (err: any) {
      setAuthError(err.message || 'System identity registration error.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger login API call
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAllowedEmail(loginEmail)) {
      setAuthError('Access restricted. Only @ideglobal.org accounts or authorized emails are permitted.');
      return;
    }
    setAuthError(null);
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed. Check credentials.');
      }
      localStorage.setItem('shq_token', data.token);
      localStorage.setItem('shq_user', JSON.stringify(data.user));
      setToken(data.token);
      setCurrentUser(data.user);
      
      // Force change default active tab based on role
      setActiveTab('dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'Network connection issues.');
    } finally {
      setLoading(false);
    }
  };

  // Perform full logout
  const handleLogout = () => {
    localStorage.removeItem('shq_token');
    localStorage.removeItem('shq_user');
    setToken(null);
    setCurrentUser(null);
    setInventory([]);
    setRequisitions([]);
    setNotifications([]);
    setTransactions([]);
    setDepartments([]);
    setUsers([]);
    setAuditLogs([]);
    setApiError(null);
    setApiSuccess(null);
  };

  // Submit password change
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetSuccess(null);

    if (resetNewPass !== resetConfirmPass) {
      setResetError("New passwords do not match.");
      return;
    }

    if (resetNewPass.length < 4) {
      setResetError("New password must be at least 4 characters long.");
      return;
    }

    setResetSubmitting(true);
    try {
      await fetchWithAuth('/api/profile/password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: resetCurrentPass,
          newPassword: resetNewPass
        })
      });
      setResetSuccess("Your password has been successfully updated.");
      setResetCurrentPass('');
      setResetNewPass('');
      setResetConfirmPass('');
      setTimeout(() => {
        setShowResetPasswordModal(false);
        setResetSuccess(null);
      }, 1500);
    } catch (err: any) {
      setResetError(err.message || "Failed to reset password.");
    } finally {
      setResetSubmitting(false);
    }
  };

  // Admin Quick password reset only (bypasses full profile validation)
  const handleAdminResetPasswordOnly = async () => {
    if (!editingUser) return;
    if (!editUserPass.trim()) {
      setAdminPassError("Please enter a new password first.");
      return;
    }
    if (editUserPass.trim().length < 4) {
      setAdminPassError("Password must be at least 4 characters long.");
      return;
    }
    setAdminPassSubmitting(true);
    setAdminPassError(null);
    setAdminPassSuccess(null);
    try {
      await fetchWithAuth(`/api/users/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          password: editUserPass
        })
      });
      setAdminPassSuccess(`Password successfully changed to "${editUserPass}" for ${editingUser.name}!`);
      setEditUserPass('');
      setTimeout(() => setAdminPassSuccess(null), 4000);
      await syncRepository();
    } catch (err: any) {
      setAdminPassError(err.message || "Failed to update user password.");
    } finally {
      setAdminPassSubmitting(false);
    }
  };

  // Global helper for standard authentication queries
  const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    const activeToken = token || localStorage.getItem('shq_token');
    if (!activeToken) {
      handleLogout();
      throw new Error('Active session expired. Please sign in again.');
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${activeToken}`,
      ...(options.headers || {})
    };

    const response = await fetch(url, { ...options, headers });
    
    if (response.status === 401 || response.status === 403) {
      handleLogout();
      throw new Error('Session unauthorized or revoked. Returning to safety.');
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Server processed operation with errors.');
    }
    return data;
  };

  // Pull system data
  const syncRepository = async () => {
    if (!token) return;
    setApiError(null);
    try {
      // 1. Get Inventory
      const invData = await fetchWithAuth('/api/inventory');
      setInventory(invData);

      // 2. Get Requisitions
      const reqsData = await fetchWithAuth('/api/requisitions');
      // Sort requisitions by date (newest first)
      const sortedReqs = [...reqsData].sort((a: Requisition, b: Requisition) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      setRequisitions(sortedReqs);

      // 3. Get Notifications
      const notifsData = await fetchWithAuth('/api/notifications');
      setNotifications(notifsData);

      // 4. Get Departments
      const deptsData = await fetchWithAuth('/api/departments');
      setDepartments(deptsData);

      // Get Categories
      try {
        const catsData = await fetchWithAuth('/api/categories');
        setDbCategories(catsData || []);
      } catch (e) {
        console.error("Failed loading categories list", e);
      }

      // 5. Get Car Pool Bookings
      try {
        const bookingsData = await fetchWithAuth('/api/vehicles/bookings');
        setBookings(bookingsData || []);
      } catch (e) {
        console.error("Failed loading vehicle bookings data for dashboard", e);
      }

      // 6. Get Vehicles Fleet
      try {
        const vehiclesData = await fetchWithAuth('/api/vehicles');
        setVehicles(vehiclesData || []);
      } catch (e) {
        console.error("Failed loading vehicles data for dashboard", e);
      }

      // 7. Fetch users list (always fetch so directory works for both admin and regular users)
      try {
        const usersData = await fetchWithAuth('/api/users');
        setUsers(usersData);
      } catch (e) {
        console.error("Failed loading users directory", e);
      }

      // 8. Fetch travel tickets register for validation counts
      try {
        const ticketsData = await fetchWithAuth('/api/tickets');
        setTickets(ticketsData || []);
      } catch (e) {
        console.error("Failed loading travel tickets data", e);
      }

      // 9. Fetch MoUs registry list
      try {
        const mousData = await fetchWithAuth('/api/mous');
        setMous(mousData || []);
      } catch (e) {
        console.error("Failed loading MoUs data", e);
      }

      // 10. Fetch SLAs list
      try {
        const slasData = await fetchWithAuth('/api/slas');
        setSLAs(slasData || []);
      } catch (e) {
        console.error("Failed loading SLAs data", e);
      }

      // Admin specific endpoints
      if (currentUser?.role === 'admin') {
        // Fetch transactions (for logging/audit sidebar)
        try {
          const txsData = await fetchWithAuth('/api/inventory/transactions');
          // Sort transactions (newest first)
          const sortedTxs = [...txsData].sort((a: StockTransaction, b: StockTransaction) => 
            new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          setTransactions(sortedTxs);
        } catch (e) {
          console.error("Failed loading transaction metrics", e);
        }

        // Fetch audit logs
        try {
          const audits = await fetchWithAuth('/api/audit-logs');
          setAuditLogs(audits);
        } catch (e) {
          console.error("Failed loading structural trails", e);
        }

        // Compile aggregated stats summary dashboard cards
        try {
          const summary = await fetchWithAuth('/api/reports/summary');
          setStats({
            totalInventory: (summary.totalInventory !== undefined ? summary.totalInventory : summary.totalItemsCount) || 0,
            stockValue: (summary.stockValue !== undefined ? summary.stockValue : summary.totalStockValue) || 0,
            pendingRequests: (summary.pendingRequests !== undefined ? summary.pendingRequests : summary.pendingCount) || 0,
            lowStockAlerts: (summary.lowStockAlerts !== undefined ? summary.lowStockAlerts : summary.lowStockCount) || 0
          });
        } catch (e) {
          // fallback client-side stats calculator if summary endpoint reports blank
          const totalStock = invData.reduce((sum: number, item: InventoryItem) => sum + item.currentStock, 0);
          const stockVal = invData.reduce((sum: number, item: InventoryItem) => sum + (item.currentStock * (item.price || 4.99)), 0);
          const pendingCount = reqsData.filter((r: Requisition) => r.status === 'pending').length;
          const lowStockCount = invData.filter((item: InventoryItem) => item.currentStock < item.minStock).length;
          setStats({
            totalInventory: totalStock,
            stockValue: Math.round(stockVal),
            pendingRequests: pendingCount,
            lowStockAlerts: lowStockCount
          });
        }
      } else {
        // Client-side stats for regular user
        const totalStock = invData.reduce((sum: number, item: InventoryItem) => sum + item.currentStock, 0);
        const myPending = reqsData.filter((r: Requisition) => r.status === 'pending').length;
        const lowStockCount = invData.filter((item: InventoryItem) => item.currentStock < item.minStock).length;
        setStats({
          totalInventory: totalStock,
          stockValue: 0,
          pendingRequests: myPending,
          lowStockAlerts: lowStockCount
        });
      }

    } catch (err: any) {
      setApiError(err.message || 'Communication error during dynamic repository synchronization.');
    }
  };

  // Sync initial configuration on login or token refresh
  useEffect(() => {
    if (token) {
      syncRepository();
    }
  }, [token, currentUser?.role]);

  // Automatically calculate and set the next department code when departments list changes
  useEffect(() => {
    if (departments && departments.length > 0) {
      let maxNum = 0;
      departments.forEach(d => {
        const match = d.id.match(/^dept-(\d+)$/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) {
            maxNum = num;
          }
        }
      });
      const nextNum = maxNum + 1;
      setNewDeptId(`dept-${String(nextNum).padStart(3, '0')}`);
    } else {
      setNewDeptId('dept-001');
    }
  }, [departments]);

  // Dynamic automatic background check every 25 seconds for notifications and status changes
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      syncRepository();
    }, 25000);
    return () => clearInterval(interval);
  }, [token]);

  // Notification methods
  const handleMarkRead = async (id: string) => {
    try {
      await fetchWithAuth(`/api/notifications/${id}/read`, { method: 'PUT' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (e: any) {
      console.error(e.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetchWithAuth('/api/notifications/read-all', { method: 'PUT' });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e: any) {
      console.error(e.message);
    }
  };

  // Requisitions (User submit workflow)
  const handleSubmitRequisition = async (itemsPayload: { itemCode: string; requestedQty: number }[], remarks: string) => {
    setApiError(null);
    try {
      await fetchWithAuth('/api/requisitions', {
        method: 'POST',
        body: JSON.stringify({ items: itemsPayload, remarks })
      });
      setApiSuccess("Your requisition request has been successfully created and queued for manager review.");
      await syncRepository();
    } catch (err: any) {
      throw new Error(err.message || 'Submission failed.');
    }
  };

  // Requisitions (Admin process workflow)
  const handleProcessRequisition = async (reqId: string, payload: { itemDecisions: any[]; remarks: string }) => {
    setApiError(null);
    try {
      await fetchWithAuth(`/api/requisitions/${reqId}/approve`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setApiSuccess(`Requisition ${reqId} successfully evaluated and updated.`);
      await syncRepository();
    } catch (err: any) {
      throw new Error(err.message || 'Approval dispatch failed.');
    }
  };

  // Inventory (Admin CRUD workflows)
  const handleCreateInventoryItem = async (itemData: any) => {
    setApiError(null);
    try {
      await fetchWithAuth('/api/inventory', {
        method: 'POST',
        body: JSON.stringify(itemData)
      });
      setApiSuccess(`Successfully created inventory catalog item ${itemData.code || ''}.`);
      await syncRepository();
    } catch (err: any) {
      throw new Error(err.message || 'Creation of catalog item failed.');
    }
  };

  const handleUpdateInventoryItem = async (code: string, itemData: any) => {
    setApiError(null);
    try {
      await fetchWithAuth(`/api/inventory/${code}`, {
        method: 'PUT',
        body: JSON.stringify(itemData)
      });
      setApiSuccess(`Successfully updated inventory catalog item ${code}.`);
      await syncRepository();
    } catch (err: any) {
      throw new Error(err.message || 'Update of catalog item failed.');
    }
  };

  const handleDeleteInventoryItem = async (code: string) => {
    setApiError(null);
    try {
      await fetchWithAuth(`/api/inventory/${code}`, {
        method: 'DELETE'
      });
      setApiSuccess(`Successfully retired catalog item ${code} from the system.`);
      await syncRepository();
    } catch (err: any) {
      throw new Error(err.message || 'Deletion of catalog item failed.');
    }
  };

  const handleStockIn = async (stockInPayload: any) => {
    setApiError(null);
    try {
      await fetchWithAuth('/api/inventory/stock-in', {
        method: 'POST',
        body: JSON.stringify(stockInPayload)
      });
      setApiSuccess(`Successfully topped-up item ${stockInPayload.itemCode} with +${stockInPayload.quantity} units.`);
      await syncRepository();
    } catch (err: any) {
      throw new Error(err.message || 'Failed to complete physical stock receipt transaction.');
    }
  };

  // Admin reports callback
  const handleFetchMonthlyReportData = async () => {
    return await fetchWithAuth('/api/reports/monthly-store');
  };

  // Administration of Departments
  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptId || !newDeptName) return;
    setApiError(null);
    try {
      await fetchWithAuth('/api/departments', {
        method: 'POST',
        body: JSON.stringify({ id: newDeptId, name: newDeptName })
      });
      setApiSuccess(`Department "${newDeptName}" successfully registered.`);
      setNewDeptId('');
      setNewDeptName('');
      await syncRepository();
    } catch (err: any) {
      setApiError(err.message || "Failed registering department.");
    }
  };

  const handleDeleteDepartment = (id: string) => {
    requestConfirm(
      "Retire Department?",
      "Are you sure you want to retire this department? Outstanding employees will need to be reassigned to other active departments.",
      async () => {
        setApiError(null);
        try {
          await fetchWithAuth(`/api/departments/${id}`, {
            method: 'DELETE'
          });
          setApiSuccess(`Department successfully retired.`);
          await syncRepository();
        } catch (err: any) {
          setApiError(err.message || "Failed retiring department.");
        }
      }
    );
  };

  // Administration of Users
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail || !newUserName || !newUserDept) {
      setApiError("All user details must be supplied.");
      return;
    }
    setApiError(null);
    try {
      await fetchWithAuth('/api/users', {
        method: 'POST',
        body: JSON.stringify({
          id: 'usr-' + Math.floor(100 + Math.random() * 900),
          email: newUserEmail,
          name: newUserName,
          role: newUserRole,
          department: newUserDept,
          password: newUserPass,
          phone: newUserPhone,
          designation: newUserDesignation || 'Staff Member',
          inventoryRole: newUserInventoryRole,
          carPoolRole: newUserCarPoolRole,
          staffDirectoryRole: newUserStaffDirectoryRole,
          mouRole: newUserMoURole,
          slaRole: newUserSLARole
        })
      });
      setApiSuccess(`Employee "${newUserName}" has been assigned a profile.`);
      setNewUserEmail('');
      setNewUserName('');
      setNewUserPhone('');
      setNewUserPass('12345');
      setNewUserDesignation('');
      setNewUserInventoryRole('user');
      setNewUserCarPoolRole('user');
      setNewUserStaffDirectoryRole('user');
      setNewUserMoURole('user');
      setNewUserSLARole('none');
      setAddUserModalOpen(false); // Close modal if open
      await syncRepository();
    } catch (err: any) {
      setApiError(err.message || "Failed creating user.");
    }
  };

  const handleToggleUserStatus = async (userToUpdate: User) => {
    setApiError(null);
    try {
      const nextStatus = userToUpdate.status === 'active' ? 'inactive' : 'active';
      await fetchWithAuth(`/api/users/${userToUpdate.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: userToUpdate.name,
          email: userToUpdate.email,
          role: userToUpdate.role,
          department: userToUpdate.department,
          status: nextStatus
        })
      });
      setApiSuccess(`Toggled ${userToUpdate.name} status to ${nextStatus}.`);
      await syncRepository();
    } catch (err: any) {
      setApiError(err.message || "Failed updating employee directory state.");
    }
  };

  const handleEditUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setApiError(null);
    try {
      const payload: any = {
        name: `${editUserFirstName.trim()} ${editUserLastName.trim()}`,
        firstName: editUserFirstName.trim(),
        lastName: editUserLastName.trim(),
        email: editUserEmail,
        role: editUserRole,
        department: editUserDept,
        status: editUserStatus,
        phone: editUserPhone,
        designation: editUserDesignation,
        inventoryRole: editUserInventoryRole,
        carPoolRole: editUserCarPoolRole,
        staffDirectoryRole: editUserStaffDirectoryRole,
        mouRole: editUserMoURole,
        slaRole: editUserSLARole,
        passportPhoto: editUserPhoto,
        empId: editUserEmpId.trim(),
        bloodGroup: editUserBloodGroup,
        deptProgram: editUserDeptProgram.trim(),
        locationDistrict: editUserLocationDistrict.trim()
      };
      if (editUserPass) {
        payload.password = editUserPass;
      }
      await fetchWithAuth(`/api/users/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      setApiSuccess(`User profile updated successfully.`);
      setEditingUser(null);
      setEditUserPass('');
      setEditUserPhone('');
      setEditUserDesignation('');
      setEditUserPhoto('');
      setEditUserPhotoError(null);
      setEditUserFirstName('');
      setEditUserLastName('');
      setEditUserEmpId('');
      setEditUserBloodGroup('');
      setEditUserDeptProgram('');
      setEditUserLocationDistrict('');
      await syncRepository();
    } catch (err: any) {
      setApiError(err.message || "Failed updating user profile.");
    }
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === currentUser?.id) {
      setApiError("Cannot delete your own active supervisor profile.");
      return;
    }
    const target = users.find(u => u.id === userId);
    if (!target) return;
    requestConfirm(
      "Permanently Remove Access Credentials?",
      `Are you absolutely sure you want to permanently delete the profile credentials of standard resource user "${target.name}"? This action is irreversible.`,
      async () => {
        setApiError(null);
        try {
          await fetchWithAuth(`/api/users/${userId}`, {
            method: 'DELETE'
          });
          setApiSuccess(`Permanently removed profile credentials for "${target.name}".`);
          await syncRepository();
        } catch (err: any) {
          setApiError(err.message || "Failed deleting user profile.");
        }
      }
    );
  };

  const handleCreateCategory = async (newCat: string) => {
    setApiError(null);
    try {
      await fetchWithAuth('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: newCat })
      });
      setApiSuccess(`Successfully created category "${newCat}".`);
      await syncRepository();
    } catch (err: any) {
      setApiError(err.message || "Failed creating category.");
      throw err;
    }
  };

  const handleUpdateCategory = async (oldName: string, newName: string) => {
    setApiError(null);
    try {
      await fetchWithAuth(`/api/categories/${encodeURIComponent(oldName)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: newName })
      });
      setApiSuccess(`Successfully updated category from "${oldName}" to "${newName}".`);
      await syncRepository();
    } catch (err: any) {
      setApiError(err.message || "Failed updating category.");
      throw err;
    }
  };

  const handleDeleteCategory = async (catName: string) => {
    setApiError(null);
    try {
      await fetchWithAuth(`/api/categories/${encodeURIComponent(catName)}`, {
        method: 'DELETE'
      });
      setApiSuccess(`Successfully deleted category "${catName}".`);
      await syncRepository();
    } catch (err: any) {
      setApiError(err.message || "Failed deleting category.");
      throw err;
    }
  };

  const handleExportDatabaseBackup = async () => {
    setLoading(true);
    try {
      const activeToken = token || localStorage.getItem('shq_token');
      if (!activeToken) {
        throw new Error('Active session expired. Please sign in again.');
      }
      
      const response = await fetch('/api/db/export', {
        headers: {
          'Authorization': `Bearer ${activeToken}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to download database backup file.');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ide_logistics_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setApiSuccess("Full database backup JSON download initiated!");
    } catch (e: any) {
      setApiError(e.message || "Failed to download backup.");
    } finally {
      setLoading(false);
    }
  };

  const handleImportDatabaseBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== 'string') return;
        
        const parsedJson = JSON.parse(text);
        
        requestConfirm(
          "🚨 RESTORE DATABASE BACKUP?",
          "WARNING: Restoring a backup will completely overwrite the active system data (all user profiles, logistics inventories, active travel tickets, car pool bookings, and requisition records) with the backup state. There is no undo! Are you absolutely sure?",
          async () => {
            setLoading(true);
            try {
              await fetchWithAuth('/api/db/restore', {
                method: 'POST',
                body: JSON.stringify(parsedJson)
              });
              setApiSuccess("Database restored successfully from backup! Syncing updated data...");
              await syncRepository();
            } catch (err: any) {
              setApiError(err.message || "Failed to restore backup.");
            } finally {
              setLoading(false);
            }
          }
        );
      } catch (parseErr) {
        setApiError("Invalid file format. Please upload a valid JSON backup file.");
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  // Dynamic values inside the application
  const uniqueCategories: string[] = dbCategories.length > 0 ? dbCategories : inventory.reduce((acc: string[], item) => {
    const cat = String(item.category || '');
    if (!acc.includes(cat)) acc.push(cat);
    return acc;
  }, []);

  // Filter transactions in sidebar log
  const filteredTxs = transactions.filter(tx => {
    if (!ledgerSearch) return true;
    const term = ledgerSearch.toLowerCase();
    return (
      tx.itemCode.toLowerCase().includes(term) ||
      tx.reference.toLowerCase().includes(term) ||
      tx.remarks.toLowerCase().includes(term)
    );
  });

  // Calculate unread notice count and custom profile compliance percentage notifications list
  const getProfileCompletionPercentage = (user: User | null): number => {
    if (!user) return 0;
    const fields = [
      user.firstName,
      user.lastName,
      user.phone,
      user.bloodGroup,
      user.empId,
      user.designation,
      user.deptProgram || user.department,
      user.locationDistrict,
      user.passportPhoto
    ];
    const filled = fields.filter(val => val && typeof val === 'string' && val.trim() !== '');
    return Math.round((filled.length / fields.length) * 100);
  };

  const completionPct = getProfileCompletionPercentage(currentUser);

  // Augment notifications list if profile is incomplete
  const augmentedNotifications: Notification[] = [...notifications];
  if (currentUser && completionPct < 100) {
    const profileReminder: Notification = {
      id: 'profile-completion-reminder',
      userId: currentUser.id || 'virtual',
      title: `⚠️ Profile Completion: ${completionPct}%`,
      message: `Your workspace identity profile is currently ${completionPct}% complete. Click here to update your designated details and upload an approved passport photograph.`,
      read: false,
      type: 'in_app',
      date: new Date().toISOString()
    };
    // Add to the front of notifications list
    augmentedNotifications.unshift(profileReminder);
  }

  const unreadNotifs = augmentedNotifications.filter(n => !n.read).length;

  // -------------------------------------------------------------------
  // RENDER SPLIT: LOGGED OUT VIEW
  // -------------------------------------------------------------------
  if (!token || !currentUser) {
    return (
      <div className="min-h-screen w-full text-[rgb(43,47,51)] flex flex-col md:flex-row font-sans antialiased select-none relative overflow-hidden bg-gradient-to-b from-[#e3f2fd] via-[#f7faf6] to-[#edf0ea]">
        
        {/* Full-width Panoramic Agricultural Pivot Irrigation + Connected City Blueprint Background */}
        <div className="absolute inset-0 w-full h-full pointer-events-none select-none z-0">
          <svg className="w-full h-full object-cover opacity-90" viewBox="0 0 1440 900" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax slice">
            <defs>
              <linearGradient id="skyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#d1eaff" />
                <stop offset="35%" stopColor="#f4f9f2" />
                <stop offset="70%" stopColor="#f7f5ed" />
                <stop offset="100%" stopColor="#dfebd8" />
              </linearGradient>
              <linearGradient id="cropRowGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#9ccc65" />
                <stop offset="100%" stopColor="#689f38" stopOpacity="0.6"/>
              </linearGradient>
              <linearGradient id="cityGlowGrad" x1="50%" y1="100%" x2="50%" y2="0%">
                <stop offset="0%" stopColor="#ffe8cc" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Main Sky and Background Base */}
            <rect width="1440" height="900" fill="url(#skyGradient)" />

            {/* --- TOP HALF: BEAUTIFUL AGRICULTURAL CROPS & CENTER-PIVOT IRRIGATION --- */}
            
            {/* Horizon blur line */}
            <rect x="0" y="320" width="1440" height="20" fill="#aed581" opacity="0.15" />

            {/* Rolling green crop field stripes fading in perspective from horizon to lower middle */}
            <path d="M0 340 L1440 340 L1440 520 L0 520 Z" fill="#e8f5e9" opacity="0.6" />
            
            {/* Perspective organic crop fields */}
            <path d="M-100 340 Q300 290, 720 340 T1540 340 L1540 500 L-100 500 Z" fill="#d0e7be" opacity="0.4" />
            
            {/* Crop field curved stripes */}
            <path d="M-200 480 C 100 350, 400 350, 680 430 Q 1000 520, 1640 450 L 1640 530 L -200 530 Z" fill="url(#cropRowGrad1)" opacity="0.35" />
            <path d="M-200 505 C 150 405, 450 395, 750 475 Q 1100 560, 1640 490 L 1640 540 L -200 540 Z" fill="#558b2f" opacity="0.12" />
            
            {/* Green radiating tracks representing tilled agriculture rows */}
            <path d="M720 340 L-100 520" stroke="#8cb86d" strokeWidth="8" opacity="0.25" />
            <path d="M720 340 L100 520" stroke="#8cb86d" strokeWidth="11" opacity="0.2" />
            <path d="M720 340 L350 520" stroke="#8cb86d" strokeWidth="14" opacity="0.25" />
            <path d="M720 340 L600 520" stroke="#7cb342" strokeWidth="18" opacity="0.22" />
            <path d="M720 340 L850 520" stroke="#7cb342" strokeWidth="18" opacity="0.22" />
            <path d="M720 340 L1100 520" stroke="#8cb86d" strokeWidth="14" opacity="0.25" />
            <path d="M720 340 L1350 520" stroke="#8cb86d" strokeWidth="11" opacity="0.2" />
            <path d="M720 340 L1540 520" stroke="#8cb86d" strokeWidth="8" opacity="0.25" />

            {/* Pivot Irrigation mechanical structure on the left */}
            {/* Steel trusses and wheels */}
            <path d="M-50 250 L380 330 M380 330 L720 340" stroke="#90a4ae" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M-50 262 L380 332" stroke="#b0bec5" strokeWidth="1" strokeDasharray="3 3" />
            
            {/* Truss supporting triangles */}
            <polygon points="50,270 70,300 90,278" stroke="#90a4ae" strokeWidth="1.2" fill="none" />
            <polygon points="130,286 150,314 170,296" stroke="#90a4ae" strokeWidth="1.2" fill="none" />
            <polygon points="210,302 230,326 250,308" stroke="#90a4ae" strokeWidth="1.2" fill="none" />
            <polygon points="290,314 310,332 330,320" stroke="#90a4ae" strokeWidth="1.2" fill="none" />

            {/* Standard circular wheels supporting the structure */}
            <circle cx="150" cy="316" r="6" fill="#37474f" />
            <circle cx="150" cy="316" r="3" fill="#cfd8dc" />
            <line x1="150" y1="290" x2="150" y2="316" stroke="#546e7a" strokeWidth="1.5" />
            
            <circle cx="310" cy="334" r="5.5" fill="#37474f" />
            <circle cx="310" cy="334" r="2.5" fill="#cfd8dc" />
            <line x1="310" y1="316" x2="310" y2="334" stroke="#546e7a" strokeWidth="1.5" />

            {/* Dynamic Water Sprinklers spraying fine mist down */}
            {/* Water mist tracks */}
            <path d="M30 280 C 20 300, 10 320, 5 330 M80 290 C 70 310, 60 325, 55 335 M140 305 L135 328 M200 312 Q 190 325, 185 338 M260 320 L255 342 M320 326 Q315 336, 312 345" stroke="#e0f3ff" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="1 3" opacity="0.8" />
            <path d="M40 282 C 45 298, 50 315, 52 332 M100 294 C 105 310, 110 322, 112 336 M160 307 L162 334 M220 314 Q 224 326, 226 340 M280 322 L282 343" stroke="#e0f3ff" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 2" opacity="0.75" />

            {/* Silhouettes of local farmers and iDE representatives */}
            <path d="M1250 340 C1250 325, 1262 325, 1262 340 L1265 375 L1247 375 Z" fill="#37474f" opacity="0.65" />
            <circle cx="1256" cy="323" r="5" fill="#37474f" opacity="0.65" />
            <path d="M1225 341 C1225 328, 1235 328, 1235 341 L1237 375 L1223 375 Z" fill="#4e342e" opacity="0.7" />
            <circle cx="1230" cy="325" r="4.5" fill="#4e342e" opacity="0.7" />
            <path d="M1200 342 C1200 330, 1210 330, 1210 342 L1212 373 L1200 373 Z" fill="#263238" opacity="0.6" />
            <circle cx="1205" cy="327" r="4.2" fill="#263238" opacity="0.6" />
            <path d="M1175 344 C1175 333, 1184 333, 1184 344 L1186 372 L1175 372 Z" fill="#004d40" opacity="0.65" />
            <circle cx="1180" cy="330" r="3.8" fill="#004d40" opacity="0.65" />

            {/* --- BOTTOM HALF: ABSTRACT TECH CITY BLUEPRINTS --- */}
            <rect x="0" y="520" width="1440" height="380" fill="#f5f5f3" opacity="0.95" />
            <rect x="0" y="520" width="1440" height="380" fill="url(#cityGlowGrad)" />

            {/* Left Blueprint Blocks */}
            <rect x="-80" y="620" width="220" height="300" fill="none" stroke="#cfd8dc" strokeWidth="1.2" opacity="0.35" />
            <rect x="-50" y="650" width="160" height="260" fill="none" stroke="#cfd8dc" strokeWidth="1" opacity="0.4" />
            <line x1="-80" y1="670" x2="140" y2="670" stroke="#cfd8dc" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.3" />
            <line x1="-80" y1="730" x2="140" y2="730" stroke="#cfd8dc" strokeWidth="0.8" opacity="0.3" />
            <line x1="-80" y1="790" x2="140" y2="790" stroke="#cfd8dc" strokeWidth="0.8" opacity="0.3" />

            {/* Right Blueprint Blocks */}
            <rect x="1220" y="580" width="280" height="340" fill="none" stroke="#b0bec5" strokeWidth="1.5" opacity="0.3" />
            <rect x="1260" y="640" width="200" height="280" fill="none" stroke="#cfd8dc" strokeWidth="1" opacity="0.4" />
            <line x1="1220" y1="630" x2="1500" y2="630" stroke="#b0bec5" strokeWidth="1" opacity="0.3" />
            <line x1="1220" y1="700" x2="1500" y2="700" stroke="#cfd8dc" strokeWidth="0.8" strokeDasharray="4 4" opacity="0.3" />
            <line x1="1220" y1="770" x2="1500" y2="770" stroke="#cfd8dc" strokeWidth="0.8" opacity="0.3" />
            <line x1="1220" y1="840" x2="1500" y2="840" stroke="#cfd8dc" strokeWidth="0.8" opacity="0.3" />

            {/* Neural digital connection waves */}
            <circle cx="720" cy="800" r="300" fill="none" stroke="#b0bec5" strokeWidth="1" strokeDasharray="3 9" opacity="0.3" />
            <circle cx="720" cy="800" r="220" fill="none" stroke="#cfd8dc" strokeWidth="0.8" opacity="0.3" />
            <circle cx="720" cy="800" r="140" fill="none" stroke="#cfd8dc" strokeWidth="1.2" strokeDasharray="1 5" opacity="0.4" />

            {/* Connecting lines rising up */}
            <line x1="720" y1="800" x2="620" y2="660" stroke="#b0bec5" strokeWidth="1.2" strokeDasharray="2 3" opacity="0.4" />
            <line x1="720" y1="800" x2="820" y2="660" stroke="#b0bec5" strokeWidth="1.2" strokeDasharray="2 3" opacity="0.4" />
            <line x1="720" y1="800" x2="720" y2="600" stroke="#a7c0cd" strokeWidth="1" opacity="0.35" />
            
            <circle cx="620" cy="660" r="3" fill="#f37021" opacity="0.6" />
            <circle cx="820" cy="660" r="3" fill="#009fad" opacity="0.6" />
            <circle cx="720" cy="600" r="2.5" fill="#cfd8dc" opacity="0.7" />
          </svg>
        </div>

        {/* Ambient background blur and glass overlay covering both columns seamlessly */}
        <div className="absolute inset-0 bg-white/5 backdrop-blur-[0.5px] z-1 pointer-events-none"></div>

        {/* LEFT COLUMN: CRISP SECURITY ENTRY AND DOMAIN CONTROLS - NOW TRANSITIONED TO GORGEOUS GLASS PANEL */}
        <section className="w-full md:w-[45%] xl:w-[40%] bg-[rgb(242,244,244)]/90 backdrop-blur-md border-r border-[rgb(148,157,156)]/35 p-6 sm:p-12 lg:p-16 flex flex-col justify-between min-h-screen relative overflow-hidden shrink-0 z-10">
          
          {/* Subtle background glow */}
          <div className="absolute top-0 left-0 w-80 h-80 bg-[rgb(38,124,201)]/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

          {/* Top Brand Logo System Layout */}
          <div className="flex flex-col items-start gap-1.5 z-10 select-none">
            <div className="flex flex-col items-start leading-none">
              <span className="font-sans text-3xl font-black text-[#f37021] tracking-tight leading-none uppercase">
                i<span className="uppercase">DE</span>
              </span>
              <span className="font-sans text-[17px] font-black italic text-zinc-900 tracking-widest uppercase leading-none mt-1.5">
                INSIGHTS
              </span>
            </div>
            <div className="h-[3px] w-12 bg-[#8be1bd] rounded-full my-1"></div>
            <span className="text-[10px] text-zinc-600 font-medium tracking-wide">
              Digital Solution for Daily Tasks
            </span>
          </div>

          {/* Core Interactive Center console */}
          <div className="my-10 sm:my-auto space-y-7 z-10">
            
            {/* Header copy referencing Anima visual rhythm */}
            <div className="space-y-2">
              <h2 className="font-sans text-3xl sm:text-4.2xl text-[rgb(43,47,51)] font-extrabold tracking-tight leading-none">
                Access Workspace
              </h2>
              <p className="text-xs text-[rgb(105,116,113)] font-sans leading-relaxed">
                Connect securely to iDE Bangladesh's core application suite including Stationery Store Requisitions, Carpool Transport, and Employee Directory.
              </p>
            </div>

            {/* Direct safe password authentication */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5 text-left">
                <label htmlFor="login-email-input" className="block text-[10.5px] font-mono font-bold uppercase tracking-wider text-[rgb(105,116,113)]">
                  Enter Corporate Email Address
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <Mail className="w-4 h-4 text-slate-500" />
                  </span>
                  <input
                    id="login-email-input"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@ideglobal.org"
                    className="w-full pl-10 pr-4 py-3 bg-white border border-[rgb(148,157,156)]/30 focus:border-[#004851] rounded-xl text-xs text-[rgb(43,47,51)] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#004851]/20 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-left animate-fade-in">
                <div className="flex justify-between items-center">
                  <label htmlFor="login-password-input" className="block text-[10.5px] font-mono font-bold uppercase tracking-wider text-[rgb(105,116,113)]">
                    Password
                  </label>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <Key className="w-4 h-4 text-slate-500" />
                  </span>
                  <input
                    id="login-password-input"
                    type={showPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-3 bg-white border border-[rgb(148,157,156)]/30 focus:border-[#004851] rounded-xl text-xs text-[rgb(43,47,51)] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#004851]/20 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Real-time email domain restriction warning - triggers on any invalid input containing '@' */}
              {loginEmail.trim() !== '' && loginEmail.trim().includes('@') && !isAllowedEmail(loginEmail) && (
                <div id="email-validation-error" className="p-3.5 bg-red-50 text-red-800 border border-red-200 text-xs rounded-xl flex gap-2.5 items-start shadow-xs animate-fade-in">
                  <AlertTriangle className="w-4.5 h-4.5 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-red-800">Domain Restriction Active</p>
                    <p className="text-red-700/90 mt-0.5 leading-normal">
                      Only official corporate addresses ending in <strong>@ideglobal.org</strong>, <strong>@idebangladesh.org</strong> or the designated super admin email (<strong>tarikndc@gmail.com</strong>) are permitted. All outer domains are restricted.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 pt-2">
                <button
                  id="password-signin-btn"
                  type="submit"
                  disabled={loading || !loginEmail.trim() || !loginPassword.trim() || !isAllowedEmail(loginEmail)}
                  className="w-full flex items-center justify-center gap-3 bg-[#004851] hover:bg-[#00363d] text-white hover:-translate-y-0.5 py-3 px-4 rounded-xl text-xs font-bold tracking-tight shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:translate-y-0 disabled:cursor-not-allowed"
                >
                  <Key className="w-4 h-4" />
                  <span>{loading ? 'Authenticating...' : 'Sign In with Password'}</span>
                </button>

                <div className="flex items-center my-2">
                  <div className="flex-1 border-t border-gray-200/60"></div>
                  <span className="px-3.5 text-[9.5px] uppercase font-mono tracking-widest text-slate-400 bg-white">OR WORKSPACE SSO</span>
                  <div className="flex-1 border-t border-gray-200/60"></div>
                </div>

                <button
                  id="google-signin-btn"
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 hover:-translate-y-0.5 py-3 px-4 rounded-xl text-xs font-bold tracking-tight shadow-2xs hover:shadow-xs transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:translate-y-0 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Continue with Google Account</span>
                </button>
              </div>
            </form>

            {/* Error notifications */}
            {authError && (
              <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 text-xs rounded-xl flex gap-2.5 items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-semibold">{authError}</span>
              </div>
            )}
          </div>

          {/* Policy Compliance footer */}
          <footer className="pt-6 border-t border-[rgb(148,157,156)]/30 text-[10px] text-[rgb(105,116,113)] leading-relaxed font-mono">
            <p>© 2026 iDE Bangladesh | Unified Digital Services Portal</p>
            <p className="text-[9px] text-[rgb(38,124,201)] mt-1 uppercase tracking-widest font-bold">Secure Access Environment</p>
          </footer>

        </section>

        {/* RIGHT COLUMN: MODERN SOPHISTICATED LIGHT-THEME HERO HUB WITH INTERATIVE OPERATIONS PANELS - DESIGNED TO MATCH BG */}
        <section className="hidden md:flex flex-1 items-center justify-center p-8 lg:p-14 relative overflow-hidden text-[rgb(43,47,51)] bg-white/5 backdrop-blur-[0.5px] z-10">
          
          {/* Gentle white overlay for exquisite visual target readability */}
          <div className="absolute inset-0 bg-white/30 backdrop-blur-[1px] z-1 pointer-events-none"></div>

          <div className="max-w-2xl w-full flex flex-col items-center justify-center space-y-4 text-center z-10 relative">
            
            {/* Minimal-themed Header */}
            <div className="space-y-1.5 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-[rgb(240,85,68)]/10 text-[rgb(240,85,68)] border border-[rgb(148,157,156)]/20 shadow-xs">
                iDE Bangladesh Connected Workspace
              </span>
              <h3 className="font-sans text-[rgb(43,47,51)] text-2xl tracking-tight font-black uppercase">
                Unified Operations Dashboard
              </h3>
              <p className="text-[11px] text-slate-550 max-w-sm mx-auto">
                Hover over any module circle on the operations wheel to instantly overview system integrations.
              </p>
            </div>

            {/* Interactive Operations Hub-and-Spoke Wheel layout */}
            <div className="relative w-[500px] h-[500px] select-none scale-95 origin-center">
              
              {/* Backside spoke lines and rings */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 500 500">
                <defs>
                  <linearGradient id="trackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#94a3b8" />
                    <stop offset="100%" stopColor="#cbd5e1" />
                  </linearGradient>
                </defs>
                <circle cx="250" cy="250" r="215" fill="none" stroke="url(#trackGrad)" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.4" />
                <circle cx="250" cy="250" r="150" fill="none" stroke="url(#trackGrad)" strokeWidth="1" strokeDasharray="2 2" opacity="0.3" />
                <circle cx="250" cy="250" r="85" fill="none" stroke="url(#trackGrad)" strokeWidth="1.2" opacity="0.25" />

                {/* Straight connectors to Node 1 (Directory) & Node 4 (Inventory) */}
                <line x1="250" y1="165" x2="250" y2="82" stroke="#475569" strokeWidth="1.8" opacity="0.5" strokeLinecap="round" />
                <line x1="250" y1="335" x2="250" y2="418" stroke="#475569" strokeWidth="1.8" opacity="0.5" strokeLinecap="round" />

                {/* Spandrel connectors (L-paths) */}
                <path d="M335 190 L395 190 L395 142" fill="none" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
                <path d="M165 190 L105 190 L105 142" fill="none" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
                
                <path d="M335 310 L395 310 L395 358" fill="none" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
                <path d="M165 310 L105 310 L105 358" fill="none" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
              </svg>

              {/* Centre Grouping Avatars */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-white/95 rounded-full border border-slate-200 p-1 flex items-center justify-center shadow-lg hover:shadow-xl transition-shadow duration-300 z-20">
                <svg viewBox="0 0 160 140" className="w-[110px] h-[110px]" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <clipPath id="center-avatar-clip">
                      <circle cx="80" cy="70" r="63" />
                    </clipPath>
                  </defs>
                  
                  {/* Circular background */}
                  <circle cx="80" cy="70" r="63" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
                  
                  {/* Group with Clip applied to keep all shoulders within the frame */}
                  <g clipPath="url(#center-avatar-clip)">
                    
                    {/* 1. BACK ROW - LEFT WOMAN */}
                    <g id="back-left-woman">
                      {/* Hair Back */}
                      <path d="M58 53 C52 53, 44 60, 44 72 C44 80, 52 82, 58 84" fill="#a1b5be" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Body */}
                      <path d="M40 85 C40 76, 76 76, 76 85 L76 115 L40 115 Z" fill="#b1c2cb" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Neck */}
                      <path d="M53 74 L53 85 M63 74 L63 85" stroke="#1e293b" strokeWidth="1.5" />
                      {/* Face */}
                      <path d="M48 58 C48 50, 68 50, 68 58 C68 68, 64 74, 58 74 C52 74, 48 68, 48 58 Z" fill="#fbd3bd" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Hair Front */}
                      <path d="M47 56 C47 48, 69 48, 69 56 C69 56, 64 52, 58 53 C52 54, 47 56, 47 56" fill="#a1b5be" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
                    </g>
                    
                    {/* 2. BACK ROW - RIGHT MAN */}
                    <g id="back-right-man">
                      {/* Body */}
                      <path d="M84 85 C84 76, 120 76, 120 85 L120 115 L84 115 Z" fill="#b1c2cb" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Neck */}
                      <path d="M97 74 L97 85 M107 74 L107 85" stroke="#1e293b" strokeWidth="1.5" />
                      {/* Face */}
                      <path d="M92 58 C92 50, 112 50, 112 58 C112 68, 108 74, 102 74 C96 74, 92 68, 92 58 Z" fill="#fbd3bd" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Hair */}
                      <path d="M91 54 C91 46, 113 46, 113 54 C113 52, 106 50, 102 51 C98 52, 91 54, 91 54" fill="#a1b5be" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
                    </g>
                    
                    {/* 3. MIDDLE ROW - LEFT MAN */}
                    <g id="mid-left-man">
                      {/* Body */}
                      <path d="M12 110 C12 98, 62 98, 62 110 L62 145 L12 145 Z" fill="#9faeb5" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      {/* White Shirt Collar */}
                      <polygon points="28,110 37,110 37,122 32,116" fill="#ffffff" stroke="#1e293b" strokeWidth="1.4" strokeLinejoin="round" />
                      <polygon points="46,110 37,110 37,122 42,116" fill="#ffffff" stroke="#1e293b" strokeWidth="1.4" strokeLinejoin="round" />
                      {/* Necktie */}
                      <polygon points="34,116 40,116 41,138 33,138" fill="#3a484e" stroke="#1e293b" strokeWidth="1.4" strokeLinejoin="round" />
                      {/* Neck */}
                      <path d="M31 98 L31 110 M43 98 L43 110" stroke="#1e293b" strokeWidth="1.5" />
                      {/* Face */}
                      <path d="M26 82 C26 72, 48 72, 48 82 C48 95, 43 100, 37 100 C31 100, 26 95, 26 82 Z" fill="#fad2bc" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Hair */}
                      <path d="M24 79 C24 69, 50 69, 50 79 C50 79, 45 73, 37 75 C29 77, 24 79, 24 79" fill="#a1b5be" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
                    </g>
                    
                    {/* 4. FRONT ROW - LEADER (CENTER) */}
                    <g id="front-leader">
                      {/* Body */}
                      <path d="M46 116 C46 102, 114 102, 114 116 L114 148 L46 148 Z" fill="#9faeb5" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      {/* White Collar */}
                      <polygon points="68,116 80,116 80,131 74,124" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" strokeLinejoin="round" />
                      <polygon points="92,116 80,116 80,131 86,124" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" strokeLinejoin="round" />
                      {/* Necktie */}
                      <polygon points="76,124 84,124 85,148 75,148" fill="#3a484e" stroke="#1e293b" strokeWidth="1.5" strokeLinejoin="round" />
                      {/* Neck */}
                      <polygon points="74,103 74,116 86,116 86,103" fill="none" stroke="#1e293b" strokeWidth="1.5" />
                      {/* Face */}
                      <path d="M68 87 C68 76, 92 76, 92 87 C92 101, 86 106, 80 106 C74 106, 68 101, 68 87 Z" fill="#fad2bc" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Hair */}
                      <path d="M66 84 C66 72, 94 72, 94 84 C94 84, 88 75, 80 78 C72 81, 66 84, 66 84" fill="#a1b5be" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
                    </g>
                    
                    {/* 5. FRONT ROW - RIGHT WOMAN */}
                    <g id="front-right-woman">
                      {/* Body */}
                      <path d="M96 116 C96 102, 146 102, 146 116 L146 148 L96 148 Z" fill="#9faeb5" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Lapel details */}
                      <path d="M110 116 L121 133 L132 116" fill="none" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Inner shirt collar */}
                      <path d="M114 116 C114 122, 128 122, 128 116 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="1.4" />
                      {/* Neck */}
                      <polygon points="115,103 115,116 127,116 127,103" fill="none" stroke="#1e293b" strokeWidth="1.5" />
                      {/* Face */}
                      <path d="M109 87 C109 76, 131 76, 131 87 C131 101, 126 106, 120 106 C114 106, 109 101, 109 87 Z" fill="#fad2bc" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Hair */}
                      <path d="M104 87 C104 74, 136 74, 136 87 C136 98, 130 102, 130 105 C130 101, 132 91, 120 92 C108 93, 110 101, 110 105 C110 102, 104 98, 104 87 Z" fill="#a1b5be" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                    
                    {/* 6. FRONT ROW - FAR RIGHT WOMAN */}
                    <g id="front-far-right-woman">
                      {/* Body */}
                      <path d="M130 114 C130 102, 178 102, 178 114 L178 145 L130 145 Z" fill="#9faeb5" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* V-neck collar */}
                      <path d="M146 114 L154 125 L162 114" fill="none" stroke="#1e293b" strokeWidth="1.4" strokeLinecap="round" />
                      {/* Neck */}
                      <polygon points="148,103 148,114 160,114 160,103" fill="none" stroke="#1e293b" strokeWidth="1.4" />
                      {/* Face */}
                      <path d="M142 87 C142 77, 164 77, 164 87 C164 100, 160 104, 154 104 C148 104, 142 100, 142 87 Z" fill="#fad2bc" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Hair */}
                      <path d="M138 87 C138 73, 168 73, 168 87 C168 98, 164 100, 164 103 C164 99, 166 89, 153 90 C140 91, 142 99, 142 103 C142 100, 138 98, 138 87 Z" fill="#a1b5be" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                    
                  </g>
                  
                  {/* Circular Border */}
                  <circle cx="80" cy="70" r="63" fill="none" stroke="#1e293b" strokeWidth="2" />
                </svg>
              </div>

              {/* Node 1: STAFF DIRECTORY (Top Center) */}
              <div 
                className="absolute top-[2%] left-1/2 -translate-x-1/2 flex flex-col items-center group cursor-pointer z-25"
                onMouseEnter={() => setHoveredAppNode('directory')}
                onMouseLeave={() => setHoveredAppNode(null)}
              >
                <div className="w-[74px] h-[74px] bg-[#f37021] rounded-full flex items-center justify-center shadow-lg border-2 border-white group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                  <Users className="w-8 h-8 text-white" />
                </div>
                <span className="mt-1.5 text-[9.5px] font-black tracking-wider uppercase font-mono text-zinc-800 drop-shadow-xs">
                  Staff Directory
                </span>
              </div>

              {/* Node 2: TICKET MANAGEMENT (Top Right) */}
              <div 
                className="absolute top-[18%] right-[2%] flex flex-col items-center group cursor-pointer z-25"
                onMouseEnter={() => setHoveredAppNode('tickets')}
                onMouseLeave={() => setHoveredAppNode(null)}
              >
                <div className="w-[74px] h-[74px] bg-white rounded-full flex items-center justify-center shadow-md border-2 border-slate-700/80 group-hover:scale-110 transition-all duration-300">
                  <div className="relative">
                    <FileText className="w-7 h-7 text-slate-800" />
                    <Settings className="w-3.5 h-3.5 text-[#f37021] absolute -bottom-1 -right-1" />
                  </div>
                </div>
                <span className="mt-1.5 text-[9.5px] font-black tracking-wider uppercase font-mono text-zinc-800 drop-shadow-xs">
                  Ticket Management
                </span>
              </div>

              {/* Node 3: MoU MANAGEMENT (Bottom Right) */}
              <div 
                className="absolute bottom-[18%] right-[2%] flex flex-col items-center group cursor-pointer z-25"
                onMouseEnter={() => setHoveredAppNode('mou')}
                onMouseLeave={() => setHoveredAppNode(null)}
                onClick={() => {
                  setAppContext('mou_hub');
                  setActiveTab('mou');
                }}
              >
                <div className="w-[74px] h-[74px] bg-white rounded-full flex items-center justify-center shadow-md border-2 border-slate-700/80 group-hover:scale-110 transition-all duration-300 font-bold text-slate-800 text-xs">
                  <div className="flex flex-col items-center justify-center leading-none">
                    <Handshake className="w-8 h-8 text-slate-800" />
                  </div>
                </div>
                <span className="mt-1.5 text-[9.5px] font-black tracking-wider font-mono text-zinc-800 drop-shadow-xs">
                  MoU Management
                </span>
              </div>

              {/* Node 4: INVENTORY MANAGEMENT (Bottom Center) */}
              <div 
                className="absolute bottom-[2%] left-1/2 -translate-x-1/2 flex flex-col items-center group cursor-pointer z-25"
                onMouseEnter={() => setHoveredAppNode('inventory')}
                onMouseLeave={() => setHoveredAppNode(null)}
              >
                <div className="w-[74px] h-[74px] bg-white rounded-full flex items-center justify-center shadow-md border-2 border-slate-700/80 group-hover:scale-110 transition-all duration-300">
                  <Package className="w-8 h-8 text-slate-800" />
                </div>
                <span className="mt-1.5 text-[9.5px] font-black tracking-wider uppercase font-mono text-zinc-800 drop-shadow-xs">
                  Inventory Management
                </span>
              </div>

              {/* Node 5: SLA & AGREEMENTS (Bottom Left) */}
              <div 
                className="absolute bottom-[18%] left-[2%] flex flex-col items-center group cursor-pointer z-25"
                onMouseEnter={() => setHoveredAppNode('sla_node')}
                onMouseLeave={() => setHoveredAppNode(null)}
                onClick={() => {
                  setAppContext('sla_hub');
                  setActiveTab('sla');
                }}
              >
                <div className="w-[74px] h-[74px] bg-[#004851] rounded-full flex items-center justify-center shadow-lg border-2 border-white group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                  <div className="relative">
                    <ShieldCheck className="w-7 h-7 text-white" />
                  </div>
                </div>
                <span className="mt-1.5 text-[9.5px] font-black tracking-wider uppercase font-mono text-zinc-800 drop-shadow-xs">
                  SLA &amp; Agreements
                </span>
              </div>

              {/* Node 6: CARPOOL REQUEST (Top Left) */}
              <div 
                className="absolute top-[18%] left-[2%] flex flex-col items-center group cursor-pointer z-25"
                onMouseEnter={() => setHoveredAppNode('carpool')}
                onMouseLeave={() => setHoveredAppNode(null)}
              >
                <div className="w-[74px] h-[74px] bg-white rounded-full flex items-center justify-center shadow-md border-2 border-slate-700/80 group-hover:scale-110 transition-all duration-300">
                  <div className="relative">
                    <Car className="w-8 h-8 text-slate-800" />
                    <span className="absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                    </span>
                  </div>
                </div>
                <span className="mt-1.5 text-[9.5px] font-black tracking-wider uppercase font-mono text-zinc-800 drop-shadow-xs">
                  Carpool Request
                </span>
              </div>

            </div>

            {/* Dynamic visual app detail showcase */}
            <div className="bg-white/90 border border-slate-200/80 rounded-2xl p-4 w-full max-w-lg min-h-[90px] flex flex-col justify-center items-center text-center shadow-sm relative transition-all duration-300 mb-2">
              <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r from-[#f37021] via-amber-400 to-[#009fad]"></div>
              
              {!hoveredAppNode ? (
                <div className="space-y-1">
                  <span className="text-[9px] font-mono tracking-widest uppercase bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-bold animate-pulse">
                    Connected Ecosystem
                  </span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    Designed by iDE Bangladesh IT focal for optimal, automated resource sharing, stationery request, digital logging, and staff directory browsing.
                  </p>
                </div>
              ) : hoveredAppNode === 'directory' ? (
                <div className="space-y-1 animate-fade-in">
                  <span className="text-[9px] font-mono tracking-widest uppercase bg shadow-3xs bg-orange-100 text-[#f37021] px-2 py-0.5 rounded font-extrabold">
                    Roster Hub Module
                  </span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    <strong>Staff Directory:</strong> Seamlessly browse, filter, and inspect detailed profiles across all operating Bangladesh workspace branches, programs, and strategic leadership networks.
                  </p>
                </div>
              ) : hoveredAppNode === 'tickets' ? (
                <div className="space-y-1 animate-fade-in">
                  <span className="text-[9px] font-mono tracking-widest uppercase bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded font-bold">
                    IT &amp; Logistics Workorders
                  </span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    <strong>Ticket Management:</strong> Promptly draft and log technical assistance queries, office repairs, internet troubleshooting, or general assets service requests.
                  </p>
                </div>
              ) : hoveredAppNode === 'mou' ? (
                <div className="space-y-1 animate-fade-in">
                  <span className="text-[9px] font-mono tracking-widest bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded font-bold">
                    STRATEGIC ALLIANCES &amp; MoUs
                  </span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    <strong>MoU Management:</strong> Register institutional partnerships, log primary Memorandums of Understanding, associate collaborative documents, and assign administrative oversight.
                  </p>
                </div>
              ) : hoveredAppNode === 'inventory' ? (
                <div className="space-y-1 animate-fade-in">
                  <span className="text-[9px] font-mono tracking-widest uppercase bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded font-bold">
                    Store Supply &amp; Stock
                  </span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    <strong>Inventory &amp; procurement:</strong> Administer organization-wide stationery collections, map transactional ledgers, set minimal safety-stock alert rates, and inspect monthly summaries.
                  </p>
                </div>
              ) : hoveredAppNode === 'sla_node' ? (
                <div className="space-y-1 animate-fade-in">
                  <span className="text-[9px] font-mono tracking-widest uppercase bg-teal-100 text-[#004851] px-2 py-0.5 rounded font-bold">
                    SLA &amp; Compliance Protocols
                  </span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    <strong>SLA &amp; Agreements:</strong> Access modern, real-time shared corporate agreements. File contract timelines, check compliance stamp records, and browse registered SLA documentation.
                  </p>
                </div>
              ) : hoveredAppNode === 'carpool' ? (
                <div className="space-y-1 animate-fade-in">
                  <span className="text-[9px] font-mono tracking-widest uppercase bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded font-bold">
                    Active Travel Booking
                  </span>
                  <p className="text-xs text-slate-600 font-sans leading-relaxed">
                    <strong>Carpool Dispatch:</strong> Complete modern, real-time shared transit queues. Track travel routes, confirm available pool seats, and organize dispatch schedules.
                  </p>
                </div>
              ) : null}
            </div>

            {/* Developed by Tarik Aziz, Officer - IT */}
            <footer className="text-[10.5px] text-zinc-650 font-mono italic tracking-wide mt-2 pt-3 border-t border-[rgb(148,157,156)]/20 w-full text-center max-w-sm">
              Developed by <span className="font-bold text-zinc-800">Tarik Aziz</span>, Officer - IT
            </footer>

          </div>

        </section>

      </div>
    );
  }


  // -------------------------------------------------------------------
  // RENDER SPLIT: MAIN APPLICATION LOGGED IN
  // -------------------------------------------------------------------
  // -------------------------------------------------------------------
  // RENDER SPLIT: MAIN APPLICATION LOGGED IN
  // -------------------------------------------------------------------
  const isSuperAdminEmail = (email: string | undefined): boolean => {
    if (!email) return false;
    const normalized = email.toLowerCase();
    return normalized === 'taaziz@ideglobal.org' || 
           normalized === 'bangladesh.itsupport@ideglobal.org' || 
           normalized === 'tarikndc@gmail.com';
  };

  const getInventoryRole = (user: User) => user.inventoryRole || (isSuperAdminEmail(user.email) ? 'admin' : user.role);
  const getCarPoolRole = (user: User) => user.carPoolRole || (isSuperAdminEmail(user.email) ? 'admin' : user.role);
  const getStaffDirectoryRole = (user: User) => user.staffDirectoryRole || (isSuperAdminEmail(user.email) ? 'admin' : (user.role === 'admin' ? 'admin' : 'user'));
  const getMoURole = (user: User) => user.mouRole || (isSuperAdminEmail(user.email) ? 'admin' : user.role);

  const isProfileIncomplete = currentUser && (
    !currentUser.firstName || 
    !currentUser.lastName || 
    !currentUser.phone || 
    !currentUser.bloodGroup || 
    !currentUser.empId || 
    !currentUser.designation || 
    !currentUser.deptProgram || 
    !currentUser.locationDistrict || 
    !currentUser.passportPhoto
  );

  const renderChangePasswordModal = () => {
    if (!showResetPasswordModal) return null;

    return (
      <div className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-xs font-sans-brand">
        <div className="bg-white rounded-2xl border border-gray-250 shadow-2xl max-w-sm w-full p-6 space-y-4 animate-scale-up text-zinc-800 text-left">
          <div className="flex justify-between items-center pb-2 border-b border-gray-150">
            <h3 className="font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-1.5 text-zinc-800">
              <Key className="w-4 h-4 text-[#009fad]" />
              Change Password
            </h3>
            <button 
              onClick={() => setShowResetPasswordModal(false)}
              className="text-gray-400 hover:text-gray-600 font-bold p-1 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleResetPassword} className="space-y-4">
            {resetError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs font-mono">
                {resetError}
              </div>
            )}
            {resetSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-mono font-bold">
                {resetSuccess}
              </div>
            )}

            <div className="space-y-1 text-left">
              <label className="block text-[10px] text-gray-500 uppercase font-bold mb-0.5">Current Password</label>
              <input 
                type="password"
                required
                value={resetCurrentPass}
                onChange={(e) => setResetCurrentPass(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
              />
            </div>

            <div className="space-y-1 text-left">
              <label className="block text-[10px] text-gray-500 uppercase font-bold mb-0.5">New Password</label>
              <input 
                type="password"
                required
                value={resetNewPass}
                onChange={(e) => setResetNewPass(e.target.value)}
                placeholder="Min 4 characters"
                className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
              />
            </div>

            <div className="space-y-1 text-left">
              <label className="block text-[10px] text-gray-500 uppercase font-bold mb-0.5">Confirm New Password</label>
              <input 
                type="password"
                required
                value={resetConfirmPass}
                onChange={(e) => setResetConfirmPass(e.target.value)}
                placeholder="Re-type new password"
                className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
              />
            </div>

            <button 
              type="submit"
              disabled={resetSubmitting}
              className="w-full bg-[#004851] hover:bg-[#00363d] text-white font-bold py-2 rounded text-[10px] uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
            >
              {resetSubmitting ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    );
  };

  const renderProfileModal = () => {
    const showModal = showProfileUpdateForceModal;
    if (!showModal) return null;

    return (
      <div className="fixed inset-0 bg-[#004851]/85 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto animate-fade-in select-none">
        <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200/80 shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto relative animate-scale-up text-left">
          
          {/* Close button always active */}
          <button
            onClick={() => setShowProfileUpdateForceModal(false)}
            className="absolute top-5 right-5 text-gray-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-2 rounded-full cursor-pointer transition-colors"
            title="Close form"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Modal Header */}
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-[#f37021] text-white text-xs font-mono font-black px-2.5 py-0.5 rounded tracking-wider shadow-xs">iDE</div>
              <span className="text-[10px] uppercase font-mono tracking-widest font-extrabold text-[#009fad]">Bangladesh Identity System</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-[#004851] tracking-tight">
              {isProfileIncomplete ? 'Complete Your iDE Employee Profile' : 'Update Your Workspace Profile'}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              To adhere to compliance policies at iDE Bangladesh, all personnel are required to complete their contact details, work context, and upload a valid biometric passport photograph (strictly 25x30mm).
            </p>
          </div>

          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveProfile();
            }} 
            className="space-y-6"
          >
            
            {/* Form Error Notice */}
            {profFormError && (
              <div 
                id="profile-form-error-banner"
                className="p-4 bg-rose-50/70 border border-rose-200/90 rounded-2xl flex items-start gap-3.5 text-rose-800 text-xs animate-fade-in leading-relaxed shadow-sm transition-all"
              >
                <div id="profile-form-error-icon-wrapper" className="bg-rose-100 p-1.5 rounded-xl shrink-0 text-rose-600">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                </div>
                <div id="profile-form-error-message" className="space-y-0.5 font-sans text-left">
                  <span className="font-sans font-extrabold text-[13.5px] text-rose-900 tracking-tight leading-none block">Validation Blocked</span>
                  <p className="font-sans text-[11.5px] text-rose-700/90 font-semibold leading-relaxed block mt-1">{profFormError}</p>
                </div>
              </div>
            )}

            {/* BLOCK 1: PERSONAL & CONTACT INFO */}
            <div className="space-y-4">
              <h4 className="text-xs uppercase font-mono font-bold tracking-widest text-[#f37021]">Personal & Contact Info</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 tracking-tight block">First Name <span className="text-[#f37021]">*</span></label>
                  <input
                    type="text"
                    required
                    value={profFirstName}
                    onChange={(e) => setProfFirstName(e.target.value)}
                    placeholder="Enter first name"
                    className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-300 focus:border-[#004851] rounded-xl text-slate-900 focus:outline-hidden font-sans focus:ring-1 focus:ring-[#004851]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 tracking-tight block">Last Name <span className="text-[#f37021]">*</span></label>
                  <input
                    type="text"
                    required
                    value={profLastName}
                    onChange={(e) => setProfLastName(e.target.value)}
                    placeholder="Enter last name/surname"
                    className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-300 focus:border-[#004851] rounded-xl text-slate-900 focus:outline-hidden font-sans focus:ring-1 focus:ring-[#004851]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 tracking-tight block">Email Address (Read-only)</label>
                  <input
                    type="email"
                    disabled
                    value={currentUser?.email || ''}
                    className="w-full text-xs px-3 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-450 font-sans cursor-not-allowed"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 tracking-tight block">Phone Number <span className="text-[#f37021]">*</span></label>
                  <input
                    type="text"
                    required
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    placeholder="+880 1XXX-XXXXXX"
                    className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-300 focus:border-[#004851] rounded-xl text-slate-900 focus:outline-hidden font-sans focus:ring-1 focus:ring-[#004851]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 tracking-tight block">Blood Group <span className="text-[#f37021]">*</span></label>
                <select
                  required
                  value={profBloodGroup}
                  onChange={(e) => setProfBloodGroup(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-300 focus:border-[#004851] rounded-xl text-slate-900 focus:outline-hidden font-sans focus:ring-1 focus:ring-[#004851]"
                >
                  <option value="">-- Select Blood Group --</option>
                  <option value="A+">A+ (A Positive)</option>
                  <option value="A-">A- (A Negative)</option>
                  <option value="B+">B+ (B Positive)</option>
                  <option value="B-">B- (B Negative)</option>
                  <option value="AB+">AB+ (AB Positive)</option>
                  <option value="AB-">AB- (AB Negative)</option>
                  <option value="O+">O+ (O Positive)</option>
                  <option value="O-">O- (O Negative)</option>
                </select>
              </div>
            </div>

            {/* BLOCK 2: WORK & LOCATION DETAILS */}
            <div className="space-y-4 border-t border-slate-100 pt-5">
              <h4 className="text-xs uppercase font-mono font-bold tracking-widest text-[#f37021]">Work & Location Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-bold text-slate-700 tracking-tight block">Employee ID <span className="text-[#f37021]">*</span></label>
                    <span className="text-[8.5px] text-[#009fad] font-mono leading-none tracking-tight">Format: iDE0123</span>
                  </div>
                  <input
                    type="text"
                    required
                    pattern="^iDE\d{4}$"
                    value={profEmpId}
                    onChange={(e) => setProfEmpId(e.target.value)}
                    placeholder="e.g. iDE0123"
                    className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-300 focus:border-[#004851] rounded-xl text-slate-900 focus:outline-hidden font-sans focus:ring-1 focus:ring-[#004851]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 tracking-tight block">Designation <span className="text-[#f37021]">*</span></label>
                  <input
                    type="text"
                    required
                    value={profDesignation}
                    onChange={(e) => setProfDesignation(e.target.value)}
                    placeholder="e.g. Technology Specialist"
                    className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-300 focus:border-[#004851] rounded-xl text-slate-900 focus:outline-hidden font-sans focus:ring-1 focus:ring-[#004851]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 tracking-tight block">Dept / Program <span className="text-[#f37021]">*</span></label>
                  <select
                    required
                    value={profDeptProgram}
                    onChange={(e) => setProfDeptProgram(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-300 focus:border-[#004851] rounded-xl text-slate-900 focus:outline-hidden font-sans focus:ring-1 focus:ring-[#004851]"
                  >
                    <option value="">-- Select Dept / Program --</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.name}>{dept.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 tracking-tight block">Location / District <span className="text-[#f37021]">*</span></label>
                  <select
                    required
                    value={profLocationDistrict}
                    onChange={(e) => setProfLocationDistrict(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-300 focus:border-[#004851] rounded-xl text-slate-900 focus:outline-hidden font-sans focus:ring-1 focus:ring-[#004851]"
                  >
                    <option value="">-- Select Location / District --</option>
                    <option value="Dhaka HQ">Dhaka HQ Office</option>
                    <option value="Khulna FO">Khulna Field Office</option>
                    <option value="Barishal FO">Barishal Field Office</option>
                    <option value="Rangpur FO">Rangpur Field Office</option>
                    <option value="Rajshahi FO">Rajshahi Field Office</option>
                    <option value="Mymensingh FO">Mymensingh Field Office</option>
                    <option value="Cox's Bazar FO">Cox's Bazar Field Office</option>
                    <option value="Jessore FO">Jessore Field Office</option>
                  </select>
                </div>
              </div>
            </div>

            {/* BLOCK 3: SECURITY & BIOMETRICS (PASSPORT IMAGE UPLOAD) */}
            <div className="space-y-4 border-t border-slate-100 pt-5">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-xs uppercase font-mono font-bold tracking-widest text-[#AB978C]">Security & Biometrics</h4>
                  <p className="text-[10px] text-slate-500 leading-normal mt-0.5">
                    Passport photograph upload context (must be strictly 25×30mm / 591×709px and size under 100KB).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center bg-slate-50 border border-slate-200/80 p-4 rounded-2xl">
                
                {/* Image Display Panel */}
                <div className="flex flex-col items-center justify-center space-y-2">
                  {profPassportPhoto ? (
                    <div className="relative group ring-4 ring-[#6B7C98]/10 rounded-lg overflow-hidden w-[125px] h-[150px] bg-[#6B7C98]/5 flex items-center justify-center">
                      <img 
                        src={profPassportPhoto} 
                        alt="Passport Biometric Spec" 
                        referrerPolicy="no-referrer"
                        className="object-cover w-[125px] h-[150px]" 
                      />
                      <button
                        type="button"
                        onClick={() => setProfPassportPhoto('')}
                        className="absolute bottom-1 right-1 bg-red-600 hover:bg-red-700 text-white p-1 rounded-full cursor-pointer shadow-md transition-colors"
                        title="Remove photograph"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <polyline points="3 6 5 6 21 6" strokeWidth="2.5" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" strokeWidth="2.5" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <div className="w-[125px] h-[150px] border-2 border-dashed border-slate-300 rounded-lg bg-teal-50/15 flex flex-col items-center justify-center text-slate-400">
                      <svg className="w-8 h-8 opacity-45" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <circle cx="12" cy="10" r="4" strokeWidth="2" />
                        <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" strokeWidth="2" />
                      </svg>
                      <span className="text-[8.5px] font-bold text-center mt-1 uppercase tracking-wider">No Photo</span>
                    </div>
                  )}
                  <span className="text-[9px] text-slate-500 font-mono">Biometric Spec: 25x30mm</span>
                </div>

                {/* Photograph Selection Controls */}
                <div className="space-y-2 text-left">
                  <label className="text-[11px] font-bold text-slate-700 tracking-tight block">Upload Photo File</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border file:border-slate-200 file:text-[10px] file:font-mono file:font-bold file:uppercase file:bg-slate-100 file:text-[#6B7C98] hover:file:bg-[#6B7C98]/10 file:cursor-pointer cursor-pointer font-mono"
                  />
                  <div className="text-[9.5px] text-slate-500 space-y-0.75 leading-normal">
                    <p>• File type must be JPEG or PNG.</p>
                    <p>• Size must be <strong className="text-[#AB978C]">under 100KB</strong>.</p>
                    <p>• Dimensions must be <strong className="text-slate-800">exactly 591×709px</strong>.</p>
                  </div>

                  {profPhotoError && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-[9.5px] font-sans leading-normal">
                      ❌ {profPhotoError}
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* SUBMIT ACTIONS */}
            <div className="flex gap-3 justify-end items-center border-t border-slate-100 pt-5">
              {!isProfileIncomplete && (
                <button
                  type="button"
                  onClick={() => setShowProfileUpdateForceModal(false)}
                  className="px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-[#004851] border border-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer font-sans"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={profSaving}
                className="px-6 py-2.5 bg-[#f37021] hover:bg-[#d65f1a] text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] disabled:opacity-50 font-sans uppercase tracking-widest"
              >
                {profSaving ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Profile...</span>
                  </>
                ) : (
                  <span>Save & Verify Credentials</span>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>
    );
  };

  if (appContext === 'portal') {
    const isSuper = isSuperAdminEmail(currentUser.email);
    const iRole = getInventoryRole(currentUser);
    const cRole = getCarPoolRole(currentUser);
    const sRole = getStaffDirectoryRole(currentUser);
    const mRole = getMoURole(currentUser);

    // Compute pending counts for glance notifications
    const pendingInventoryCount = iRole === 'admin'
      ? requisitions.filter(r => r.status === 'pending').length
      : requisitions.filter(r => r.status === 'pending' && r.userId === currentUser.id).length;

    const pendingCarpoolCount = cRole === 'admin'
      ? bookings.filter(b => b.status === 'pending').length
      : bookings.filter(b => b.status === 'pending' && b.userId === currentUser.id).length;

    const pendingTicketCount = (currentUser.role === 'admin' || isSuper)
      ? tickets.filter(t => t.status === 'pending').length
      : tickets.filter(t => t.status === 'pending' && t.userId === currentUser.id).length;

    const pendingMouCount = mRole !== 'none'
      ? mous.filter(m => {
          if (!m.expirationDate) return false;
          const expDate = new Date(m.expirationDate);
          const thirtyDaysFromNow = new Date();
          thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
          return expDate <= thirtyDaysFromNow;
        }).length
      : 0;

    const pendingSlaCount = slas.filter(s => !s.legal_compliance.stamp_serial_number).length;

    return (
      <div className="min-h-screen w-full bg-[#f4f7f6] flex flex-col font-sans-brand select-none overflow-y-auto">
        {/* Top Header */}
        <header className="h-[64px] bg-white border-b border-[#cbd5e1] px-6 sm:px-8 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="bg-[#f37021] text-white rounded font-extrabold font-mono px-2 py-0.5 text-sm tracking-tight shadow-xs">iDE</div>
            <div>
              <h1 className="font-extrabold text-[#004851] text-sm sm:text-base leading-none tracking-tight">
                iDE<span className="text-[#f37021] font-serif italic font-bold ml-0.5">Bangladesh</span>
              </h1>
              <p className="text-[9px] text-[#009fad] font-mono tracking-widest font-bold uppercase mt-1">Enterprise Application Gateway</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-gray-800 font-sans-brand">{currentUser.firstName && currentUser.lastName ? `${currentUser.firstName} ${currentUser.lastName}` : currentUser.name}</div>
              <div className="text-[9.5px] text-gray-400 font-mono tracking-tight">{currentUser.email}</div>
            </div>

            <button
              onClick={() => {
                setProfFirstName(currentUser.firstName || currentUser.name.split(' ')[0] || '');
                setProfLastName(currentUser.lastName || currentUser.name.split(' ').slice(1).join(' ') || '');
                setProfPhone(currentUser.phone || '');
                setProfBloodGroup(currentUser.bloodGroup || '');
                setProfEmpId(currentUser.empId || '');
                setProfDesignation(currentUser.designation || '');
                setProfDeptProgram(currentUser.deptProgram || '');
                setProfLocationDistrict(currentUser.locationDistrict || '');
                setProfPassportPhoto(currentUser.passportPhoto || '');
                setProfFormError('');
                setProfPhotoError('');
                setShowProfileUpdateForceModal(true);
              }}
              className="flex items-center gap-1.5 bg-teal-50 hover:bg-teal-100/80 text-[#004851] border border-[#004851]/25 hover:border-[#004851]/45 rounded shadow-3xs font-bold font-mono text-[10px] uppercase tracking-wider py-1.5 px-3 cursor-pointer transition-all"
              title="Configure physical biometric ID details"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#f37021]" />
              <span>Identity Profile</span>
            </button>

            <button
              onClick={openPasswordChangeModal}
              className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100/80 text-amber-800 border border-amber-200 hover:border-amber-350 rounded shadow-3xs font-bold font-mono text-[10px] uppercase tracking-wider py-1.5 px-3 cursor-pointer transition-all"
              title="Change your account password"
            >
              <Key className="w-3.5 h-3.5 text-[#009fad]" />
              <span>Change Password</span>
            </button>
            
            <div className="h-4 border-l border-gray-350 hidden sm:block"></div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 bg-slate-50 hover:bg-rose-50 text-gray-600 hover:text-rose-700 font-bold font-mono text-[10px] uppercase tracking-wider py-1.5 px-3 border border-gray-250 hover:border-rose-300 rounded shadow-3xs cursor-pointer transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </header>

        {/* Welcome Section */}
        <div className="max-w-7xl mx-auto w-full px-6 py-8 sm:py-12 flex-1 flex flex-col justify-center">
          <div className="text-center space-y-3 mb-10 animate-fade-in">
            <span className="text-[10px] bg-[#004851]/10 border border-[#004851]/25 text-[#004851] font-bold font-mono px-2 py-0.75 rounded-full uppercase tracking-widest w-fit mx-auto block">
              Logged in as {currentUser.firstName && currentUser.lastName ? `${currentUser.firstName} ${currentUser.lastName}` : currentUser.name}
            </span>
            <h2 className="text-lg sm:text-2xl font-black uppercase font-mono tracking-tight text-[#004d33]">
              iDE Bangladesh operations hub
            </h2>
            <p className="text-xs text-gray-500 max-w-2xl mx-auto">
              Welcome back, <strong className="text-[#004851]">{currentUser.firstName && currentUser.lastName ? `${currentUser.firstName} ${currentUser.lastName}` : currentUser.name}</strong>. Access departmental resources or request credentials below. Contact support for assistance.
            </p>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-6 gap-6 animate-fade-in">
            {/* Card 1: Inventory Management */}
            <div className={`bg-white border text-left p-5 rounded relative overflow-hidden flex flex-col justify-between min-h-[215px] h-auto shadow-xs group transition-all ${
              iRole === 'none' 
                ? 'opacity-65 bg-slate-50 border-gray-200' 
                : 'hover:shadow-md hover:border-[#004851]/50 border-gray-200'
            }`}>
              <div>
                <div className="flex justify-between items-start">
                  <span className="p-1.5 bg-[#004851]/10 text-brand-accent rounded">
                    <Package className="w-5 h-5" />
                  </span>
                  
                  <div className="flex flex-col items-end gap-1">
                    {iRole === 'none' ? (
                      <span className="bg-rose-50 border border-rose-200 text-rose-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase">
                        Restricted
                      </span>
                    ) : iRole === 'admin' ? (
                      <span className="bg-[#004851]/10 border border-[#004851]/20 text-[#004851] text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase">
                        Admin
                      </span>
                    ) : (
                      <span className="bg-blue-50 border border-blue-200 text-blue-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase">
                        Standard
                      </span>
                    )}

                    {/* Admin Unattended Badges */}
                    {iRole === 'admin' && (
                      <div className="flex flex-col gap-0.5 items-end">
                        {requisitions.filter(r => r.status === 'pending').length > 0 && (
                          <span className="bg-red-50 border border-red-100 text-red-700 text-[7.5px] font-mono font-extrabold px-1.5 py-0.5 rounded shrink-0 animate-pulse" title="Pending partner stationery requests">
                            {requisitions.filter(r => r.status === 'pending').length} REQS PENDING
                          </span>
                        )}
                        {inventory.filter(i => i.currentStock < i.minStock).length > 0 && (
                          <span className="bg-amber-50 border border-amber-100 text-amber-700 text-[7.5px] font-mono font-extrabold px-1.5 py-0.5 rounded shrink-0" title="Low inventory stock alerts">
                            {inventory.filter(i => i.currentStock < i.minStock).length} LOW STOCK
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#002d33] font-mono leading-none">
                    Central Store Inventory
                  </h3>
                  {pendingInventoryCount > 0 && (
                    <span className="bg-rose-500 text-white text-[9px] font-black font-mono px-1.5 py-0.5 rounded-full animate-pulse" title={`${pendingInventoryCount} pending requisitions requiring attention`}>
                      {pendingInventoryCount}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-1.5 leading-relaxed">
                  Request stationery supplies, monitor physical stock levels, and authorize departmental requisitions.
                </p>
              </div>

              <button
                disabled={iRole === 'none'}
                onClick={() => {
                  setAppContext('inventory_hub');
                  setActiveTab('dashboard');
                }}
                className={`w-full font-bold font-mono text-[9px] uppercase tracking-wider py-1.5 rounded transition-all cursor-pointer ${
                  iRole === 'none'
                    ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                    : 'bg-[#047857] hover:bg-[#065f46] text-white'
                }`}
              >
                Launch Inventory Hub
              </button>
            </div>

            {/* Card 2: Car Pool Services */}
            <div className={`bg-white border text-left p-5 rounded relative overflow-hidden flex flex-col justify-between min-h-[215px] h-auto shadow-xs group transition-all ${
              cRole === 'none' 
                ? 'opacity-65 bg-slate-50 border-gray-200' 
                : 'hover:shadow-md hover:border-[#009fad]/50 border-gray-200'
            }`}>
              <div>
                <div className="flex justify-between items-start">
                  <span className="p-1.5 bg-[#009fad]/10 text-[#009fad] rounded">
                    <Car className="w-5 h-5" />
                  </span>
                  
                  <div className="flex flex-col items-end gap-1">
                    {cRole === 'none' ? (
                      <span className="bg-rose-50 border border-rose-200 text-rose-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase">
                        Restricted
                      </span>
                    ) : cRole === 'admin' ? (
                      <span className="bg-[#009fad]/10 border border-[#009fad]/20 text-[#009fad] text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase">
                        Fleet Operator
                      </span>
                    ) : (
                      <span className="bg-blue-50 border border-blue-200 text-blue-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase">
                        Requester
                      </span>
                    )}

                    {/* Admin Unattended Badges */}
                    {cRole === 'admin' && bookings.filter(b => b.status === 'pending').length > 0 && (
                      <span className="bg-red-50 border border-red-100 text-red-700 text-[7.5px] font-mono font-extrabold px-1.5 py-0.5 rounded shrink-0 animate-pulse" title="Pending vehicle booking request queue">
                        {bookings.filter(b => b.status === 'pending').length} BOOKINGS PENDING
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#002d33] font-mono leading-none">
                    Car Pool Schedule
                  </h3>
                  {pendingCarpoolCount > 0 && (
                    <span className="bg-rose-500 text-white text-[9px] font-black font-mono px-1.5 py-0.5 rounded-full animate-pulse" title={`${pendingCarpoolCount} pending bookings requiring attention`}>
                      {pendingCarpoolCount}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-1.5 leading-relaxed">
                  Book official vehicle transport and schedule interdepartmental travel requests across Bangladesh.
                </p>
              </div>

              <button
                disabled={cRole === 'none'}
                onClick={() => {
                  setAppContext('carpool_hub');
                  setActiveTab('carpool');
                }}
                className={`w-full font-bold font-mono text-[9px] uppercase tracking-wider py-1.5 rounded transition-all cursor-pointer ${
                  cRole === 'none'
                    ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                    : 'bg-[#4338ca] hover:bg-[#3730a3] text-white'
                }`}
              >
                Launch Car Pool
              </button>
            </div>

            {/* Card 3: Staff Directory */}
            <div className={`bg-white border text-left p-5 rounded relative overflow-hidden flex flex-col justify-between min-h-[215px] h-auto shadow-xs group transition-all ${
              sRole === 'none' 
                ? 'opacity-65 bg-slate-50 border-gray-200' 
                : 'hover:shadow-md hover:border-[#f37021]/50 border-gray-200'
            }`}>
              <div>
                <div className="flex justify-between items-start">
                  <span className="p-1.5 bg-[#f37021]/10 text-[#f37021] rounded">
                    <Users className="w-5 h-5" />
                  </span>
                  
                  <div className="flex flex-col items-end gap-1">
                    {sRole === 'none' ? (
                      <span className="bg-rose-50 border border-rose-200 text-rose-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase font-mono">
                        Restricted
                      </span>
                    ) : sRole === 'admin' ? (
                      <span className="bg-[#f37021]/10 border border-[#f37021]/20 text-[#f37021] text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase font-mono">
                        Directory Admin
                      </span>
                    ) : (
                      <span className="bg-blue-50 border border-blue-200 text-blue-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase font-mono">
                        Directory Viewer
                      </span>
                    )}

                    {/* Admin Headcount Informational Badge */}
                    {sRole === 'admin' && users.length > 0 && (
                      <span className="bg-orange-50 border border-orange-150 text-orange-700 text-[7.5px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0" title="Active directory records count">
                        {users.length} MEMBERS REGISTERED
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="font-bold text-xs mt-3 uppercase tracking-wider text-[#002d33] font-mono leading-none">
                  Staff Directory App
                </h3>
                <p className="text-[10px] text-gray-400 mt-1.5 leading-relaxed">
                  Search corporate cell directories, copy workspace email credentials, and export staff listings.
                </p>
              </div>

              <button
                disabled={sRole === 'none'}
                onClick={() => {
                  setAppContext('staff_directory');
                  setActiveTab('directory');
                }}
                className={`w-full font-bold font-mono text-[9px] uppercase tracking-wider py-1.5 rounded transition-all cursor-pointer ${
                  sRole === 'none'
                    ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                    : 'bg-[#f37021] hover:bg-[#d65e18] text-white'
                }`}
              >
                Launch directory
              </button>
            </div>

            {/* Card 4: Ticket Management System */}
            <div className="bg-white border text-left p-5 rounded relative overflow-hidden flex flex-col justify-between min-h-[215px] h-auto shadow-xs group transition-all hover:shadow-md hover:border-emerald-500/50 border-gray-200">
              <div>
                <div className="flex justify-between items-start">
                  <span className="p-1.5 bg-emerald-50 text-emerald-800 rounded">
                    <FileText className="w-5 h-5 text-[#004851]" />
                  </span>
                  
                  <div className="flex flex-col items-end gap-1">
                    {currentUser.role === 'admin' || isSuper ? (
                      <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase font-mono">
                        Ticket Admin
                      </span>
                    ) : (
                      <span className="bg-teal-50 border border-teal-200 text-teal-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase font-mono">
                        Staff Member
                      </span>
                    )}

                    {/* Admin Unattended Badges */}
                    {(currentUser.role === 'admin' || isSuper) && tickets.filter(t => t.status === 'pending').length > 0 && (
                      <span className="bg-red-50 border border-red-100 text-red-700 text-[7.5px] font-mono font-extrabold px-1.5 py-0.5 rounded shrink-0 animate-pulse" title="Post-travel documents awaiting audit checks">
                        {tickets.filter(t => t.status === 'pending').length} TICKETS UNRESOLVED
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#002d33] font-mono leading-none">
                    Ticket Management
                  </h3>
                  {pendingTicketCount > 0 && (
                    <span className="bg-rose-500 text-white text-[9px] font-black font-mono px-1.5 py-0.5 rounded-full animate-pulse" title={`${pendingTicketCount} unresolved tickets requiring attention`}>
                      {pendingTicketCount}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-1.5 leading-relaxed line-clamp-2">
                  Upload boarding passes or travel tickets post-journey. Supports standard sizes under 200KB limit and auto formatting.
                </p>
              </div>

              <button
                onClick={() => {
                  setAppContext('ticket_hub');
                  setActiveTab('tickets');
                }}
                className="w-full font-bold font-mono text-[9px] uppercase tracking-wider py-1.5 rounded transition-all cursor-pointer bg-[#1d4ed8] hover:bg-[#1e40af] text-white"
              >
                Launch Ticket Center
              </button>
            </div>

            {/* Card 5: Partnership & MoU Registry */}
            <div className={`bg-white border text-left p-5 rounded relative overflow-hidden flex flex-col justify-between min-h-[215px] h-auto shadow-xs group transition-all ${
              mRole === 'none'
                ? 'opacity-65 bg-slate-50 border-gray-200'
                : 'hover:shadow-md hover:border-orange-500/50 border-gray-200'
            }`}>
              <div>
                <div className="flex justify-between items-start">
                  <span className="p-1.5 bg-orange-50 text-[#f37021] rounded">
                    <Handshake className="w-5 h-5 animate-pulse" />
                  </span>
                  
                  <div className="flex flex-col items-end gap-1">
                    {mRole === 'none' ? (
                      <span className="bg-rose-50 border border-rose-200 text-rose-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded uppercase font-mono">
                        Restricted
                      </span>
                    ) : mRole === 'admin' ? (
                      <span className="bg-orange-50 border border-orange-200 text-orange-800 text-[8px] font-bold font-mono px-1 py-0.5 rounded font-mono">
                        MoU Admin
                      </span>
                    ) : (
                      <span className="bg-blue-50 border border-blue-200 text-blue-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded font-mono">
                        MoU Viewer
                      </span>
                    )}

                    {/* Admin Unattended Badges - Expired or Expiring in 30 Days */}
                    {mRole === 'admin' && mous.filter(m => {
                      if (!m.expirationDate) return false;
                      const expDate = new Date(m.expirationDate);
                      const thirtyDaysFromNow = new Date();
                      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
                      return expDate <= thirtyDaysFromNow;
                    }).length > 0 && (
                      <span className="bg-amber-50 border border-amber-100 text-amber-700 text-[7.5px] font-mono font-extrabold px-1.5 py-0.5 rounded shrink-0" title="MoUs expiring within 30 days or already expired">
                        {mous.filter(m => {
                          if (!m.expirationDate) return false;
                          const expDate = new Date(m.expirationDate);
                          const thirtyDaysFromNow = new Date();
                          thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
                          return expDate <= thirtyDaysFromNow;
                        }).length} EXPIRING/EXPIRED
                      </span>
                    )}
                  </div>
                </div>
 
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <h3 className="font-bold text-xs tracking-wider text-[#002d33] font-mono leading-none">
                    PARTNERSHIP &amp; MoUs
                  </h3>
                  {pendingMouCount > 0 && (
                    <span className="bg-amber-500 text-white text-[9px] font-black font-mono px-1.5 py-0.5 rounded-full animate-pulse" title={`${pendingMouCount} MoUs expiring/expired`}>
                      {pendingMouCount}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-1.5 leading-relaxed line-clamp-2">
                  Browse Memorandums of Understanding for country operations, review operational agreements, and download active files.
                </p>
              </div>
 
              <button
                disabled={mRole === 'none'}
                onClick={() => {
                  setAppContext('mou_hub');
                  setActiveTab('mou');
                }}
                className={`w-full font-bold font-mono text-[9px] tracking-wider py-1.5 rounded transition-all cursor-pointer ${
                  mRole === 'none'
                    ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                    : 'bg-[#6d28d9] hover:bg-[#5b21b6] text-white'
                }`}
              >
                LAUNCH MoU GATEWAY
              </button>
            </div>

            {/* Card 6: SLA & Agreements Registry */}
            <div 
              onMouseEnter={() => setIsSlaHovered(true)}
              onMouseLeave={() => setIsSlaHovered(false)}
              className="bg-white border text-left p-5 rounded relative overflow-hidden flex flex-col justify-between min-h-[215px] h-auto shadow-xs group transition-all hover:shadow-md hover:border-[#004851]/50 border-gray-200"
            >
              <div>
                <div className="flex justify-between items-start">
                  <span className="p-1.5 bg-[#004851]/10 text-brand-accent rounded">
                    <ShieldCheck className="w-5 h-5 text-[#f37021]" />
                  </span>
                  
                  <div className="flex flex-col items-end gap-1">
                    {currentUser.role === 'admin' || isSuper ? (
                      <span className="bg-[#004851]/10 border border-[#004851]/20 text-[#004851] text-[8px] font-bold font-mono px-1 py-0.5 rounded font-mono uppercase">
                        SLA Admin
                      </span>
                    ) : (
                      <span className="bg-blue-50 border border-blue-200 text-blue-700 text-[8px] font-bold font-mono px-1 py-0.5 rounded font-mono uppercase">
                        SLA Viewer
                      </span>
                    )}

                    {/* Unattended Badges - Unstamped SLAs needing official stamps */}
                    {pendingSlaCount > 0 && (
                      <span className="bg-red-50 border border-red-100 text-red-700 text-[7.5px] font-mono font-extrabold px-1.5 py-0.5 rounded shrink-0 animate-pulse" title="SLAs registered without official duty stamp codes">
                        {pendingSlaCount} UNSTAMPED
                      </span>
                    )}
                  </div>
                </div>
 
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <h3 className="font-bold text-xs tracking-wider text-[#002d33] font-mono leading-none">
                    SLA &amp; Agreements
                  </h3>
                  {pendingSlaCount > 0 && (
                    <span className="bg-amber-500 text-white text-[9px] font-black font-mono px-1.5 py-0.5 rounded-full animate-pulse" title={`${pendingSlaCount} SLAs missing official stamps`}>
                      {pendingSlaCount}
                    </span>
                  )}
                </div>
                <p 
                  className={`text-[10px] mt-1.5 leading-relaxed transition-all duration-300 ease-in-out cursor-help ${
                    isSlaHovered ? 'text-[#004851] line-clamp-none' : 'text-gray-400 line-clamp-2'
                  }`}
                  title="Maintain the central index of corporate Service Level Agreements, stamp values, legal compliance entities, and partner contractor metadata."
                >
                  Maintain the central index of corporate Service Level Agreements, stamp values, legal compliance entities, and partner contractor metadata.
                </p>
              </div>
 
              <button
                onClick={() => {
                  setAppContext('sla_hub');
                  setActiveTab('sla');
                }}
                className="w-full font-bold font-mono text-[9px] tracking-wider py-1.5 rounded transition-all cursor-pointer bg-[#004851] hover:bg-[#00363d] text-white mt-4"
              >
                LAUNCH SLA GATEWAY
              </button>
            </div>
          </div>

          {/* Super Admin Control panel banner */}
          {isSuper && (
            <div className="mt-8 bg-gradient-to-r from-[#004851] to-[#002d33] text-white rounded p-6 shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left border border-[#002226] animate-fade-in relative overflow-hidden group">
              <div className="absolute right-0 top-0 text-[#002226] translate-x-1/4 -translate-y-1/4 select-none pointer-events-none group-hover:scale-105 transition-transform duration-300">
                <Shield className="w-48 h-48 opacity-15" />
              </div>
              
              <div className="space-y-1.5 z-10">
                <span className="bg-[#f37021] text-white text-[8px] font-bold font-mono px-1.5 py-0.5 rounded uppercase tracking-wider">
                  Super Admin Exclusive
                </span>
                <h3 className="font-extrabold uppercase font-mono tracking-wider text-sm flex items-center gap-1.5 text-zinc-100">
                  <Shield className="w-4 h-4 text-[#f37021]" />
                  Central Credentials Control Dashboard
                </h3>
                <p className="text-[10px] text-zinc-400 max-w-xl">
                  As a master platform manager, you can configure team rosters, assign app roles, review real-time audit logs, and allocate stationery storage codes.
                </p>
              </div>

              <button 
                onClick={() => {
                  setAppContext('super_admin');
                  setActiveTab('teams'); // Maps to Super Admin panel containing User List, Departments, and Logs!
                }}
                className="bg-white hover:bg-zinc-100 text-zinc-950 font-bold font-mono text-[10px] uppercase tracking-wider py-2.5 px-4 rounded shadow-xs cursor-pointer select-none whitespace-nowrap z-10 transition-colors"
              >
                Manage Permissions
              </button>
            </div>
          )}
        </div>
        {/* Render Profile Complete / Update Modal if incomplete or manually toggled */}
        {renderProfileModal()}
        {/* Render Change Password overlay if active */}
        {renderChangePasswordModal()}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex text-brand-ink bg-brand-bg font-sans-brand antialiased h-screen overflow-hidden">
      
      {/* SIDEBAR NAVIGATION PANEL */}
      <aside className="w-[220px] bg-brand-sidebar text-zinc-700 flex flex-col h-full shrink-0 print-hidden border-r border-[#d2dad0]">
        
        {/* LOGO */}
        <div className="h-[60px] flex items-center px-4 gap-2 border-b border-[#d2dad0]">
          <div className="bg-[#f37021] text-white rounded px-2 py-0.5 font-extrabold font-mono text-xs tracking-tight shadow-xs">iDE</div>
          <div>
            <div className="font-extrabold text-sm tracking-tight text-[#004851] leading-none">
              iDE<span className="text-[#f37021] font-serif tracking-normal italic font-bold ml-0.5">Bangladesh</span>
            </div>
            <div className="text-[8px] text-zinc-500 font-mono tracking-widest uppercase mt-1">Operations Hub</div>
          </div>
        </div>

        {/* User Role Badge Banner */}
        <div className="px-4 py-2 bg-brand-sidebar/40 border-b border-[#d1dad0] flex items-center justify-between text-[10px] text-zinc-500 font-mono">
          <div className="flex items-center gap-1.5 truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-success"></span>
            <span className="font-semibold uppercase tracking-wider">{currentUser.role}</span>
          </div>
          <span className="text-[9px] font-bold bg-brand-accent/10 px-1 py-0.5 rounded text-brand-accent">
            v1.2
          </span>
        </div>

        {/* Portal Back Button Toolbar */}
        <div className="px-4 pb-3 pt-2.5 border-b border-[#cbd5e1]/65">
          <button
            onClick={() => {
              setAppContext('portal');
              setActiveTab('dashboard');
            }}
            className="w-full text-center text-[9px] font-extrabold font-mono tracking-wider uppercase py-2 bg-[#004851] text-white hover:bg-[#00363d] rounded shadow-sm hover:shadow-md cursor-pointer flex items-center justify-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>hub portal home</span>
          </button>
        </div>

        {/* NAV LIST */}
        <nav className="flex-1 py-4 space-y-0.5 overflow-y-auto font-sans-brand">
          {appContext === 'inventory_hub' && (
            <>
              {getInventoryRole(currentUser) === 'admin' ? (
                <>
                  <div className="px-4 py-1 text-[9px] text-[#004851] font-mono font-bold uppercase tracking-widest mb-1.5 border-b border-gray-100 pb-1">
                    Admin Mode
                  </div>
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`w-full text-left px-5 py-2 text-xs font-semibold flex items-center justify-between border-l-2 transition-colors cursor-pointer ${
                      activeTab === 'dashboard'
                        ? 'bg-brand-accent/10 text-brand-accent border-brand-accent'
                        : 'text-zinc-650 hover:bg-brand-accent/5 border-transparent hover:text-brand-accent'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                      <span>Dashboard Overview</span>
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveTab('requisitions')}
                    className={`w-full text-left px-5 py-2 text-xs font-semibold flex items-center justify-between border-l-2 transition-colors cursor-pointer ${
                      activeTab === 'requisitions'
                        ? 'bg-brand-accent/10 text-brand-accent border-brand-accent'
                        : 'text-zinc-650 hover:bg-brand-accent/5 border-transparent hover:text-brand-accent'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>Queued Requisitions</span>
                    </div>
                    {requisitions.filter(r => r.status === 'pending').length > 0 && (
                      <span className="bg-brand-accent text-white font-mono font-bold text-[9px] px-1.5 py-0.5 rounded shrink-0">
                        {requisitions.filter(r => r.status === 'pending').length}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setActiveTab('inventory')}
                    className={`w-full text-left px-5 py-2 text-xs font-semibold flex items-center justify-between border-l-2 transition-colors cursor-pointer ${
                      activeTab === 'inventory'
                        ? 'bg-brand-accent/10 text-brand-accent border-brand-accent'
                        : 'text-zinc-650 hover:bg-brand-accent/5 border-transparent hover:text-brand-accent'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Package className="w-3.5 h-3.5 shrink-0" />
                      <span>Inventory Master</span>
                    </div>
                    {inventory.filter(i => i.currentStock < i.minStock).length > 0 && (
                      <span className="bg-rose-100 text-rose-700 font-mono font-bold text-[9px] px-1.5 py-0.5 rounded border border-rose-200 shrink-0" title="Low Stock alerts">
                        {inventory.filter(i => i.currentStock < i.minStock).length}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setActiveTab('reports')}
                    className={`w-full text-left px-5 py-2 text-xs font-semibold flex items-center justify-between border-l-2 transition-colors cursor-pointer ${
                      activeTab === 'reports'
                        ? 'bg-brand-accent/10 text-brand-accent border-brand-accent'
                        : 'text-zinc-650 hover:bg-brand-accent/5 border-transparent hover:text-brand-accent'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                      <span>Reports & Analytics</span>
                    </div>
                  </button>
                </>
              ) : (
                <>
                  <div className="px-4 py-1 text-[9px] text-[#004851] font-mono font-bold uppercase tracking-widest mb-1.5 border-b border-gray-100 pb-1">
                    Employee Access
                  </div>
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`w-full text-left px-5 py-2 text-xs font-semibold flex items-center justify-between border-l-2 transition-colors cursor-pointer ${
                      activeTab === 'dashboard'
                        ? 'bg-brand-accent/10 text-brand-accent border-brand-accent'
                        : 'text-zinc-650 hover:bg-brand-accent/5 border-transparent hover:text-brand-accent'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                      <span>Requisitions Panel</span>
                    </div>
                  </button>
                </>
              )}
            </>
          )}

          {appContext === 'carpool_hub' && (
            <>
              <div className="px-4 py-1 text-[9px] text-[#009fad] font-mono font-bold uppercase tracking-widest mb-1.5 border-b border-gray-100 pb-1">
                Car Pool Fleet Service
              </div>
              <button
                onClick={() => setActiveTab('carpool')}
                className="w-full text-left px-5 py-2 text-xs font-bold border-l-2 border-l-[#009fad] bg-[#009fad]/10 text-[#009fad] cursor-default"
              >
                <div className="flex items-center gap-2">
                  <Car className="w-3.5 h-3.5 shrink-0 text-[#f37021]" />
                  <span>Fleet Bookings Console</span>
                </div>
              </button>
            </>
          )}

          {appContext === 'staff_directory' && (
            <>
              <div className="px-4 py-1 text-[9px] text-[#f37021] font-mono font-bold uppercase tracking-widest mb-1.5 border-b border-gray-100 pb-1">
                Staff Communication
              </div>
              <button
                onClick={() => setActiveTab('directory')}
                className="w-full text-left px-5 py-2 text-xs font-bold border-l-2 border-l-[#f37021] bg-[#f37021]/10 text-[#f37021] cursor-default"
              >
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Staff Contact Directory</span>
                </div>
              </button>
            </>
          )}

          {appContext === 'ticket_hub' && (
            <>
              <div className="px-4 py-1 text-[9px] text-[#004851] font-mono font-bold uppercase tracking-widest mb-1.5 border-b border-gray-100 pb-1">
                Travel & Compliance
              </div>
              <button
                onClick={() => setActiveTab('tickets')}
                className="w-full text-left px-5 py-2 text-xs font-bold border-l-2 border-l-[#009fad] bg-[#009fad]/10 text-slate-800 cursor-default"
              >
                <div className="flex items-center gap-2">
                  <Car className="w-3.5 h-3.5 shrink-0 text-[#f37021]" />
                  <span>Ticket Management</span>
                </div>
              </button>
            </>
          )}

          {appContext === 'mou_hub' && (
            <>
              <div className="px-4 py-1 text-[9px] text-[#004851] font-mono font-bold uppercase tracking-widest mb-1.5 border-b border-gray-100 pb-1">
                Strategic Alliance
              </div>
              <button
                onClick={() => setActiveTab('mou')}
                className="w-full text-left px-5 py-2 text-xs font-bold border-l-2 border-l-[#f37021] bg-[#f37021]/10 text-slate-805 cursor-default"
              >
                <div className="flex items-center gap-2">
                  <Handshake className="w-4 h-4 shrink-0 text-[#f37021]" />
                  <span>MoU Registry</span>
                </div>
              </button>
            </>
          )}

          {appContext === 'sla_hub' && (
            <>
              <div className="px-4 py-1 text-[9px] text-[#004851] font-mono font-bold uppercase tracking-widest mb-1.5 border-b border-gray-100 pb-1">
                Legal &amp; Compliance
              </div>
              <button
                onClick={() => setActiveTab('sla')}
                className="w-full text-left px-5 py-2 text-xs font-bold border-l-2 border-l-[#f37021] bg-[#f37021]/10 text-slate-850 cursor-default"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-[#f37021]" />
                  <span>SLA Directory</span>
                </div>
              </button>
            </>
          )}

          {appContext === 'super_admin' && (
            <>
              <div className="px-4 py-1 text-[9px] text-zinc-550 font-mono font-bold uppercase tracking-widest mb-1.5 border-b border-zinc-200 pb-1">
                Super Admin Panel
              </div>
              <button
                onClick={() => setActiveTab('teams')}
                className={`w-full text-left px-5 py-2 text-xs font-semibold flex items-center justify-between border-l-2 transition-colors cursor-pointer ${
                  activeTab === 'teams'
                    ? 'bg-zinc-150 text-zinc-900 border-[#f37021]'
                    : 'text-zinc-650 hover:bg-zinc-100 hover:text-zinc-900 border-transparent'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 shrink-0 text-[#f37021]" />
                  <span>Teams & Employees</span>
                </div>
                <span className="text-[9px] font-bold font-mono bg-[#d5ddd3] text-zinc-700 px-1.5 py-0.5 rounded border border-[#b8c5b6]">
                  {users.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('departments')}
                className={`w-full text-left px-5 py-2 text-xs font-semibold flex items-center justify-between border-l-2 transition-colors cursor-pointer ${
                  activeTab === 'departments'
                    ? 'bg-zinc-150 text-zinc-900 border-[#f37021]'
                    : 'text-zinc-650 hover:bg-zinc-100 hover:text-zinc-900 border-transparent'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Departments Setup</span>
                </div>
              </button>

              <button
                onClick={() => setActiveTab('logs')}
                className={`w-full text-left px-5 py-2 text-xs font-semibold flex items-center justify-between border-l-2 transition-colors cursor-pointer ${
                  activeTab === 'logs'
                    ? 'bg-zinc-150 text-zinc-900 border-[#f37021]'
                    : 'text-zinc-650 hover:bg-zinc-100 hover:text-zinc-900 border-transparent'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Audit Action Logs</span>
                </div>
              </button>
            </>
          )}
        </nav>

        {/* NOTIFICATION FEED POPUP SWITCHER FOR COMPACT STATUS UPDATES */}
        <div className="p-3 border-t border-[#d2dad0] bg-brand-sidebar/80 font-sans-brand text-xs">
          <div className="flex items-center justify-between text-zinc-500 font-mono text-[9px] mb-2 uppercase tracking-wide">
            <span>System State</span>
            <button 
              onClick={() => syncRepository()}
              className="hover:text-brand-accent transition-colors cursor-pointer p-0.5 text-zinc-400"
              title="Force sync records"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          </div>
          
          <div className="bg-[#e2e8e0] p-2 rounded text-zinc-700 font-mono text-[10px] leading-tight flex items-center justify-between border border-[#cbd5c9]">
            <span className="truncate text-zinc-600">Inventory Feed</span>
            <span className="text-[9px] text-brand-success font-bold">active</span>
          </div>
        </div>

        {/* LOGGED IN USER PROFILE FOOTER */}
        <div className="border-t border-[#d2dad0] bg-brand-sidebar/90 p-3 mt-auto">
          <div className="flex items-center gap-2.5 mb-2 min-w-0">
            <div className="w-7 h-7 rounded bg-[#d5e2d6] flex items-center justify-center font-bold text-[#344a35] text-xs shrink-0 font-mono border border-[#bcd0be]">
              {(currentUser.firstName && currentUser.lastName ? `${currentUser.firstName} ${currentUser.lastName}` : currentUser.name).charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-zinc-800 truncate leading-none">{currentUser.firstName && currentUser.lastName ? `${currentUser.firstName} ${currentUser.lastName}` : currentUser.name}</div>
              <div className="text-[9px] text-zinc-550 truncate mt-1 leading-none">{currentUser.department}</div>
            </div>
          </div>

          <button
            onClick={() => {
              setProfFirstName(currentUser.firstName || currentUser.name.split(' ')[0] || '');
              setProfLastName(currentUser.lastName || currentUser.name.split(' ').slice(1).join(' ') || '');
              setProfPhone(currentUser.phone || '');
              setProfBloodGroup(currentUser.bloodGroup || '');
              setProfEmpId(currentUser.empId || '');
              setProfDesignation(currentUser.designation || '');
              setProfDeptProgram(currentUser.deptProgram || '');
              setProfLocationDistrict(currentUser.locationDistrict || '');
              setProfPassportPhoto(currentUser.passportPhoto || '');
              setProfFormError('');
              setProfPhotoError('');
              setShowProfileUpdateForceModal(true);
            }}
            className="w-full mb-1 bg-teal-50 hover:bg-teal-100/85 border border-[#004851]/25 hover:border-[#004851]/45 text-[#004851] text-[9.5px] font-bold py-1.5 px-2 rounded uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#f37021]" />
            <span>Update Workspace Profile</span>
          </button>

          <button
            onClick={openPasswordChangeModal}
            className="w-full mb-1 bg-amber-50 hover:bg-amber-100/85 border border-amber-200 hover:border-amber-350 text-amber-800 text-[9.5px] font-bold py-1.5 px-2 rounded uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Key className="w-3.5 h-3.5 text-[#009fad]" />
            <span>Change Password</span>
          </button>

          <div className="mt-2">
            <button
              onClick={handleLogout}
              className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-zinc-750 text-[9.5px] font-bold py-1.5 px-2.5 rounded uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout from Workspace
            </button>
          </div>
        </div>

      </aside>

      {/* MAIN VIEW CONTENT CONTAINER */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden h-full">
        
        {/* TOP COMPACT ACTIONS BAR */}
        <header className="h-[60px] bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between shrink-0 print-hidden">
          
          {/* Pathing Breadcrumbs */}
          <div className="flex items-center text-xs font-semibold">
            <span className="text-gray-400">Organization / Campus Store</span>
            <ChevronRight className="w-3 h-3 text-gray-400 mx-1 px-0" />
            <span className="text-gray-800 uppercase font-mono tracking-wider">
              {currentUser.role === 'admin' ? 'Central Management Panel' : 'Employee Requisitions'}
            </span>
            <ChevronRight className="w-3 h-3 text-gray-400 mx-1 px-0" />
            <span className="text-blue-600 font-bold font-mono">
              {activeTab.toUpperCase()}
            </span>
          </div>

          {/* Quick Stats Trigger Notification & Role toggle */}
          <div className="flex items-center gap-4">
            
            {/* Direct toggle between Admin / User modes in developer environment to simplify testing! */}
            <div className="hidden lg:flex items-center gap-1 bg-slate-150 border border-slate-200 p-0.5 rounded-sm">
              <span className="text-[9px] text-gray-500 font-bold uppercase px-2 font-mono">Simulate Role:</span>
              <button
                onClick={() => {
                  const updatedUser = { ...currentUser, role: 'admin' as const };
                  setCurrentUser(updatedUser);
                  localStorage.setItem('shq_user', JSON.stringify(updatedUser));
                  setActiveTab('dashboard');
                }}
                className={`px-1.5 py-0.5 text-[10px] font-bold rounded-xs cursor-pointer ${
                  currentUser.role === 'admin' ? 'bg-emerald-600 text-white' : 'text-gray-700 hover:bg-slate-200'
                }`}
              >
                Admin
              </button>
              <button
                onClick={() => {
                  const updatedUser = { ...currentUser, role: 'user' as const };
                  setCurrentUser(updatedUser);
                  localStorage.setItem('shq_user', JSON.stringify(updatedUser));
                  setActiveTab('dashboard'); // Requisitions Client
                }}
                className={`px-1.5 py-0.5 text-[10px] font-bold rounded-xs cursor-pointer ${
                  currentUser.role === 'user' ? 'bg-blue-655 text-white' : 'text-gray-700 hover:bg-slate-200'
                }`}
              >
                Employee
              </button>
            </div>

            {/* Notification Bell with Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-1.5 border border-gray-250 hover:bg-gray-50 rounded text-gray-600 hover:text-gray-800 transition-colors cursor-pointer shrink-0"
              >
                <Bell className="w-3.5 h-3.5" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-bold font-mono h-4 w-4 rounded-full flex items-center justify-center border border-white animate-pulse">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              {/* Float-over Popover Notification Menu */}
              <div className="relative">
                <NotificationCenter
                  notifications={augmentedNotifications}
                  onMarkRead={handleMarkRead}
                  onMarkAllRead={handleMarkAllRead}
                  isOpen={notifOpen}
                  onClose={() => setNotifOpen(false)}
                  onProfileClick={() => {
                    setNotifOpen(false);
                    // Populate profile form from current user and open the modal
                    setProfFirstName(currentUser.firstName || currentUser.name.split(' ')[0] || '');
                    setProfLastName(currentUser.lastName || currentUser.name.split(' ').slice(1).join(' ') || '');
                    setProfPhone(currentUser.phone || '');
                    setProfBloodGroup(currentUser.bloodGroup || '');
                    setProfEmpId(currentUser.empId || '');
                    setProfDesignation(currentUser.designation || '');
                    setProfDeptProgram(currentUser.deptProgram || currentUser.department || '');
                    setProfLocationDistrict(currentUser.locationDistrict || '');
                    setProfPassportPhoto(currentUser.passportPhoto || '');
                    setProfFormError(null);
                    setProfPhotoError(null);
                    setShowProfileUpdateForceModal(true);
                  }}
                />
              </div>
            </div>

            {/* Sync Button */}
            <button
              onClick={() => syncRepository()}
              className="p-1.5 border border-gray-250 hover:bg-gray-50 rounded text-gray-500 hover:text-gray-800 cursor-pointer transition-all"
              title="Refresh ledger database items"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

        </header>

        {/* HIGH-DENSITY ERROR/SUCCESS TICKER BULLETINS */}
        <div className="shrink-0 font-sans-brand px-6 pt-3 space-y-2 print-hidden">
          {apiError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-950 font-medium text-xs rounded-xs flex gap-2 items-center justify-between transition-colors">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span><strong className="font-mono text-rose-800 uppercase">[Synchronization Fault]</strong> {apiError}</span>
              </div>
              <button onClick={() => setApiError(null)} className="text-gray-400 hover:text-gray-700 font-bold px-1 py-0.5 cursor-pointer">✕</button>
            </div>
          )}
          {apiSuccess && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-950 font-medium text-xs rounded-xs flex gap-2 items-center justify-between transition-colors">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span><strong className="font-mono text-emerald-800 uppercase">[Success Log]</strong> {apiSuccess}</span>
              </div>
              <button onClick={() => setApiSuccess(null)} className="text-gray-400 hover:text-gray-700 font-bold px-1 py-0.5 cursor-pointer">✕</button>
            </div>
          )}
        </div>

        {/* ROOT MAIN INTERACTIVE PANE (SCROLLABLE & HIGH DENSITY FITTING) */}
        <section className="flex-1 overflow-y-auto p-4 sm:p-6 min-h-0">
          
          {/* ===================================================================
              PAGE 1: ADMIN/USER COMBINED MAIN DASHBOARD OVERVIEW VIEW
             =================================================================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-fade-in">
              
              {/* COMPACT BENTO METRIC STATS ROW */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                
                {/* Central Store Logistics Group */}
                <div className="xl:col-span-2 space-y-2">
                  <div className="flex justify-between items-end h-5">
                    <span className="text-[10px] text-gray-400 font-mono block uppercase tracking-wider font-bold">
                      Central Store Inventory & Requisitions
                    </span>
                    {getInventoryRole(currentUser) === 'admin' && (
                      <button
                        onClick={() => setIsCategoryManagerOpen(true)}
                        className="text-[10px] text-[#004851] hover:text-[#002f35] bg-[#004851]/5 hover:bg-[#004851]/10 px-2 py-0.5 rounded border border-[#004851]/10 font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0 select-none pb-1 font-mono uppercase tracking-wider"
                      >
                        ⚙️ Manage Categories
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Metric Card 1: Total Core Inventory */}
                    <div className="bg-white border border-gray-200 p-3.5 rounded shadow-xs overflow-hidden">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none truncate">Total Core Inventory</div>
                      <div className="text-gray-900 font-mono-brand text-2xl font-black mt-2 leading-none">
                        {stats.totalInventory.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-emerald-655 font-semibold mt-2.5 flex items-center gap-1.5 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                        <span className="truncate" title="Across catalog selection">Across catalog selection</span>
                      </div>
                    </div>

                    {/* Metric Card 2: Active Catalog Items */}
                    <div className="bg-white border border-gray-200 p-3.5 rounded shadow-xs overflow-hidden">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none truncate">Active Catalog Items</div>
                      <div className="text-gray-900 font-mono-brand text-2xl font-black mt-2 leading-none">
                        {inventory.length}
                      </div>
                      <div className="text-[10px] text-indigo-650 font-semibold mt-2.5 flex items-center gap-1.5 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                        <span className="truncate" title="Classified items in circulation">Classified items in circulation</span>
                      </div>
                    </div>

                    {/* Metric Card 3: Pending Approvals */}
                    <div className="bg-white border border-gray-200 p-3.5 rounded shadow-xs overflow-hidden">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none truncate">Pending Approvals</div>
                      <div className={`font-mono-brand text-2xl font-black mt-2 leading-none ${stats.pendingRequests > 0 ? 'text-amber-600' : 'text-gray-900'}`}>
                        {stats.pendingRequests}
                      </div>
                      <div className="text-[10px] text-amber-600 font-semibold mt-2.5 flex items-center gap-1.5 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                        <span className="truncate" title="Priority queue awaiting reviews">Priority queue awaiting reviews</span>
                      </div>
                    </div>

                    {/* Metric Card 4: Low Safety Alerts */}
                    <div className="bg-white border border-gray-200 p-3.5 rounded shadow-xs overflow-hidden">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none truncate">Low Safety Alerts</div>
                      <div className={`font-mono-brand text-2xl font-black mt-2 leading-none ${stats.lowStockAlerts > 0 ? 'text-rose-600 animate-pulse' : 'text-gray-900'}`}>
                        {stats.lowStockAlerts}
                      </div>
                      <div className="text-[10px] text-rose-600 font-semibold mt-2.5 flex items-center gap-1.5 min-w-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                        <span className="truncate" title="Require stock replenishment">Require stock replenishment</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Car Pool & Fleet Logistics Group */}
                <div className="xl:col-span-1 space-y-2">
                  <span className="text-[10px] text-gray-400 font-mono block uppercase tracking-wider font-bold">
                    Car Pool & Fleet Journeys Status
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Metric Card 5: Fleet Size */}
                    <div className="bg-white border border-gray-200 p-3.5 rounded shadow-xs">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none flex items-center gap-1.5">
                        <Car className="w-3.5 h-3.5 text-[#f37021] shrink-0" />
                        Active Fleet Vehicles
                      </div>
                      <div className="text-gray-900 font-mono-brand text-2xl font-black mt-2 leading-none">
                        {vehicles.length > 0 ? vehicles.length : 4}
                      </div>
                      <div className="text-[10px] text-emerald-650 font-semibold mt-2.5 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span>
                          {vehicles.length > 0 
                            ? `${vehicles.filter(v => v.status === 'available').length} fully ready & active`
                            : "3 ready and available"
                          }
                        </span>
                      </div>
                    </div>

                    {/* Metric Card 6: Car Bookings Pending / Approvals */}
                    <div className="bg-white border border-gray-200 p-3.5 rounded shadow-xs">
                      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none">
                        {currentUser?.role === 'admin' ? "Pending Car Requests" : "My Pending Travels"}
                      </div>
                      {(() => {
                        const pendingCarBookings = currentUser?.role === 'admin' 
                          ? bookings.filter(b => b.status === 'pending').length
                          : bookings.filter(b => b.userId === currentUser?.id && b.status === 'pending').length;
                        
                        const totalActiveCarBookings = currentUser?.role === 'admin'
                          ? bookings.filter(b => b.status === 'approved' || b.status === 'completed').length
                          : bookings.filter(b => b.userId === currentUser?.id && (b.status === 'approved' || b.status === 'completed')).length;

                        return (
                          <>
                            <div className={`font-mono-brand text-2xl font-black mt-2 leading-none ${pendingCarBookings > 0 ? 'text-[#f37021]' : 'text-gray-900'}`}>
                              {pendingCarBookings}
                            </div>
                            <div className="text-[10px] text-[#004851] font-semibold mt-2.5 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#f37021]"></span>
                              <span>{totalActiveCarBookings} active/completed journeys</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>

              </div>

              {currentUser.role === 'admin' ? (
                /* ADMIN VIEW: TWO COLUMN HIGH-DENSITY CODES */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Left big card: Requisition Approval Quick Summary */}
                  <div className="lg:col-span-2 bg-white rounded border border-gray-250 shadow-xs flex flex-col h-[500px] overflow-hidden">
                    <div className="px-4 py-3 bg-slate-50 border-b border-gray-200 flex items-center justify-between">
                      <div>
                        <h2 className="text-xs font-bold font-mono text-gray-800 uppercase tracking-wider">Awaiting Verification Queue</h2>
                        <p className="text-[10px] text-gray-400 mt-0.5">Approve or update quantities in real time</p>
                      </div>
                      <button
                        onClick={() => setActiveTab('requisitions')}
                        className="text-xs text-blue-600 hover:underline font-bold"
                      >
                        Enter Queue Portal →
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                      {requisitions.filter(r => r.status === 'pending').length === 0 ? (
                        <div className="p-12 text-center text-gray-500">
                          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                          <div className="font-bold text-xs uppercase tracking-wider text-gray-700">Clear Deck</div>
                          <p className="text-xs text-gray-400 mt-1">No pending supply requisitions waiting in the queue.</p>
                        </div>
                      ) : (
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider text-[10px]">
                              <th className="px-4 py-2 font-mono">Req ID</th>
                              <th className="px-4 py-2">Employee / dept</th>
                              <th className="px-4 py-2">Booked Items count</th>
                              <th className="px-4 py-2 text-right">Date Out</th>
                              <th className="px-4 py-2 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {requisitions.filter(r => r.status === 'pending').slice(0, 6).map((req) => (
                              <tr key={req.id} className="hover:bg-gray-50/50">
                                <td className="px-4 py-3 font-mono font-bold text-gray-600">{req.id}</td>
                                <td className="px-4 py-3">
                                  <div className="font-bold text-gray-800">{req.userName}</div>
                                  <div className="text-[10px] text-gray-400 font-mono">{req.userDepartment}</div>
                                </td>
                                <td className="px-4 py-3 font-semibold">
                                  {req.items.length} unique items ({req.items.reduce((sum, item) => sum + item.requestedQty, 0)} units)
                                </td>
                                <td className="px-4 py-3 text-right text-[10px] font-mono text-gray-450">
                                  {new Date(req.date).toLocaleDateString()}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <button
                                    onClick={() => {
                                      setActiveTab('requisitions');
                                      // It forces selection of this requisition in the sub-component state!
                                    }}
                                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[10px] uppercase rounded-sm cursor-pointer transition-colors"
                                  >
                                    Review Req
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                    
                    <div className="p-3 bg-slate-50 border-t border-gray-200 text-[10px] text-gray-400 text-center font-mono">
                      Real-time updates auto-configured via database server context.
                    </div>
                  </div>

                  {/* Right small card: Stores Ledger Logs & Live Search */}
                  <div className="bg-white rounded border border-gray-250 shadow-xs flex flex-col h-[500px] overflow-hidden">
                    <div className="px-4 py-3 bg-slate-50 border-b border-gray-200">
                      <h2 className="text-xs font-bold font-mono text-gray-800 uppercase tracking-wider">Physical Stores Transaction Logs</h2>
                      <p className="text-[10px] text-gray-400 mt-0.5">Historic audit of stock inflows/outflows</p>
                    </div>

                    {/* Integrated mini-search box inside the card footer/header matching Design HTML */}
                    <div className="p-3 bg-slate-50 border-b border-gray-150">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-gray-405 absolute left-2.5 top-2" />
                        <input
                          type="text"
                          placeholder="Quick lookup by item code or reference..."
                          value={ledgerSearch}
                          onChange={(e) => setLedgerSearch(e.target.value)}
                          className="w-full pl-8 pr-3 py-1 font-sans border border-gray-200 rounded text-[11px] focus:ring-1 focus:ring-blue-500 focus:outline-hidden bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                      {filteredTxs.length === 0 ? (
                        <div className="p-8 text-center text-gray-400 text-xs italic">
                          No transactions found matching reference search queries.
                        </div>
                      ) : (
                        <ul className="divide-y divide-gray-100 font-sans-brand text-xs">
                          {filteredTxs.slice(0, 15).map((tx) => {
                            const isIncoming = tx.type === 'IN';
                            return (
                              <li key={tx.id} className="p-3 hover:bg-slate-50/50 transition-colors">
                                <div className="flex items-center justify-between text-[10px] text-gray-400 font-mono mb-1">
                                  <span>{new Date(tx.date).toLocaleDateString()} • {new Date(tx.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                  <span className={`px-1 rounded-sm text-[9px] font-bold ${isIncoming ? 'bg-emerald-50 text-emerald-800' : 'bg-indigo-50 text-indigo-800'}`}>
                                    {isIncoming ? 'RECEIVED (IN)' : 'ISSUED (OUT)'}
                                  </span>
                                </div>
                                <div className="text-gray-800 leading-tight">
                                  Item <strong className="font-mono text-gray-650">{tx.itemCode}</strong> quantity scaled{' '}
                                  <strong className={isIncoming ? 'text-emerald-600' : 'text-indigo-600'}>
                                    {isIncoming ? `+${tx.quantity}` : `-${tx.quantity}`} Units
                                  </strong>.
                                </div>
                                <div className="text-[10px] text-gray-500 mt-1 italic flex items-center justify-between font-mono">
                                  <span>Ref: {tx.reference}</span>
                                  <span className="opacity-70">Stock: {tx.prevStock} → {tx.newStock}</span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* ADMIN SECTION: Active/Pending Car Pool booking requests */}
                  <div className="lg:col-span-3 bg-white rounded border border-gray-250 shadow-xs overflow-hidden mt-6">
                    <div className="px-5 py-4 bg-slate-50 border-b border-gray-200 flex items-center justify-between">
                      <div>
                        <h2 className="text-xs font-bold font-mono text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Car className="w-4 h-4 text-[#f37021]" />
                          Car Pool & Fleet Journey Requests Status
                        </h2>
                        <p className="text-[10px] text-gray-400 mt-0.5">Approve, reject, complete or review pending vehicle routes in real time</p>
                      </div>
                      <button
                        onClick={() => setActiveTab('carpool')}
                        className="text-xs text-blue-650 hover:underline font-bold"
                      >
                        Enter Car Pool Portal →
                      </button>
                    </div>

                    <div className="p-4">
                      {bookings.length === 0 ? (
                        <div className="p-8 text-center text-gray-400 text-xs italic">
                          No active or pending vehicle booking requests found.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-[#fcfdfc] border-b border-gray-200 text-gray-500 uppercase tracking-wider text-[10px] whitespace-nowrap">
                                <th className="px-4 py-2.5 font-mono">Req ID</th>
                                <th className="px-4 py-2.5 font-mono">Employee / Department</th>
                                <th className="px-4 py-2.5 font-mono">Travel Region</th>
                                <th className="px-4 py-2.5 font-mono">Route</th>
                                <th className="px-4 py-2.5 font-mono">Schedule</th>
                                <th className="px-4 py-2.5 font-mono">Assigned Vehicle</th>
                                <th className="px-4 py-2.5 font-mono text-center">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {bookings.slice(0, 10).map((b) => {
                                let statusColor = "bg-gray-100 text-gray-700";
                                if (b.status === 'approved') statusColor = "bg-emerald-50 text-emerald-800 font-bold border border-emerald-200";
                                else if (b.status === 'completed') statusColor = "bg-sky-50 text-sky-800 font-bold border border-sky-100";
                                else if (b.status === 'pending') statusColor = "bg-amber-50 text-amber-800 font-bold border border-amber-200 animate-pulse";
                                else if (b.status === 'rejected') statusColor = "bg-rose-50 text-rose-800 font-bold border border-rose-200";
                                else if (b.status === 'cancelled') statusColor = "bg-gray-100 text-gray-450 line-through";

                                return (
                                  <tr key={b.id} className="hover:bg-slate-50/40">
                                    <td className="px-4 py-3 font-mono font-bold text-gray-400">{b.id}</td>
                                    <td className="px-4 py-3">
                                      <div className="font-bold text-gray-800">{b.userName}</div>
                                      <div className="text-[10px] text-gray-405 font-mono tracking-wide uppercase">{b.userDepartment}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                      {b.travelType === 'outside_dhaka' ? (
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#f37021]/10 text-[#f37021] uppercase">Outside Dhaka</span>
                                      ) : (
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-teal-50 text-teal-700 uppercase">Inside Dhaka</span>
                                      )}
                                    </td>
                                    <td className="px-4 py-3 font-medium">
                                      <div className="text-gray-800">{b.fromLocation} ➔ {b.toLocation || b.destination || 'Unspecified'}</div>
                                      <div className="text-[10px] text-gray-400 font-normal italic" title={b.purpose}>Purpose: {b.purpose}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                      <div className="font-bold text-gray-700 text-[11px] font-mono">{b.startDate} to {b.endDate}</div>
                                      <div className="text-[9px] text-gray-400 font-mono">{b.startTime} - {b.endTime}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                      <div className="font-semibold text-gray-700">{b.vehicleId}</div>
                                      <div className="text-[10px] text-gray-400 truncate max-w-[150px]">{b.vehicleDetails}</div>
                                    </td>
                                    <td className="px-4 py-3 text-center whitespace-nowrap">
                                      <div className="flex flex-col items-center justify-center gap-1.5 min-w-[110px]">
                                        <span className={`inline-flex items-center justify-center whitespace-nowrap px-2.5 py-0.5 rounded text-[9px] uppercase tracking-wide ${statusColor}`}>
                                          {b.status}
                                        </span>
                                        {b.status === 'pending' && (
                                          <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                                            <button 
                                              onClick={async () => {
                                                try {
                                                  await fetchWithAuth(`/api/vehicles/bookings/${b.id}`, {
                                                    method: 'PUT',
                                                    body: JSON.stringify({ status: 'approved', remarks: 'Approved from main dashboard' })
                                                  });
                                                  setApiSuccess(`Vehicle booking request ${b.id} approved successfully.`);
                                                  await syncRepository();
                                                } catch (e: any) {
                                                  setApiError(e.message || 'Failed to update vehicle request status.');
                                                }
                                              }}
                                              className="px-1.5 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[2px] text-[9px] font-bold uppercase cursor-pointer"
                                              title="Approve request"
                                            >
                                              Approve
                                            </button>
                                            <button 
                                              onClick={async () => {
                                                try {
                                                  await fetchWithAuth(`/api/vehicles/bookings/${b.id}`, {
                                                    method: 'PUT',
                                                    body: JSON.stringify({ status: 'rejected', remarks: 'Rejected from main dashboard' })
                                                  });
                                                  setApiSuccess(`Vehicle booking request ${b.id} rejected successfully.`);
                                                  await syncRepository();
                                                } catch (e: any) {
                                                  setApiError(e.message || 'Failed to update vehicle request status.');
                                                }
                                              }}
                                              className="px-1.5 py-0.5 bg-rose-650 hover:bg-rose-700 text-white rounded-[2px] text-[9px] font-bold uppercase cursor-pointer"
                                              title="Reject request"
                                            >
                                              Reject
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              ) : (
                /* USER/EMPLOYEE VIEW: PLACE REQUISITION SHEET */
                <div className="space-y-6">
                  {/* Standard high density component for user requisitions */}
                  <div className="bg-white rounded border border-gray-250 shadow-xs p-4 sm:p-5">
                    <UserRequisitions
                      inventory={inventory}
                      requisitions={requisitions}
                      onSubmitRequisition={handleSubmitRequisition}
                      categories={uniqueCategories}
                    />
                  </div>

                  {/* Personal Vehicle Booking Status Display */}
                  <div className="bg-white rounded border border-gray-250 shadow-xs overflow-hidden p-4 sm:p-5">
                    <div className="border-b border-gray-100 pb-3 mb-4 flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5 font-sans">
                          <Car className="w-4 h-4 text-[#f37021]" />
                          My Vehicle Tour Bookings status
                        </h3>
                        <p className="text-[10px] text-gray-400 mt-0.5">Track, cancel, or monitor your submitted corporate travel plans</p>
                      </div>
                      <button
                        onClick={() => setActiveTab('carpool')}
                        className="text-xs text-blue-600 hover:underline font-bold"
                      >
                        Create New Travel Booking Request →
                      </button>
                    </div>

                    {bookings.filter(b => b.userId === currentUser.id).length === 0 ? (
                      <div className="p-6 text-center text-gray-400 text-xs italic">
                        No customized vehicle bookings found. Ready to coordinate your initial booking?
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-gray-100 text-gray-500 uppercase tracking-wider text-[10px] whitespace-nowrap">
                              <th className="px-4 py-2 font-mono">Req ID</th>
                              <th className="px-4 py-2 font-mono">Schedule</th>
                              <th className="px-4 py-2 font-mono">Region & Route</th>
                              <th className="px-4 py-2 font-mono">Assigned Vehicle</th>
                              <th className="px-4 py-2 font-mono text-center">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {bookings.filter(b => b.userId === currentUser.id).map((b) => {
                              let statusColor = "bg-gray-100 text-gray-650";
                              if (b.status === 'approved') statusColor = "bg-emerald-50 text-emerald-700 font-bold border border-emerald-100";
                              else if (b.status === 'completed') statusColor = "bg-blue-50 text-blue-700 font-bold border border-blue-100";
                              else if (b.status === 'pending') statusColor = "bg-amber-50 text-amber-700 font-bold border border-amber-200 animate-pulse";
                              else if (b.status === 'rejected') statusColor = "bg-rose-50 text-rose-700 font-bold border border-rose-100";
                              else if (b.status === 'cancelled') statusColor = "bg-gray-100 text-gray-400";

                              return (
                                <tr key={b.id} className="hover:bg-slate-50/30">
                                  <td className="px-4 py-2.5 font-mono font-bold text-gray-400">{b.id}</td>
                                  <td className="px-4 py-2.5">
                                    <div className="font-bold text-gray-750 font-mono text-[11px]">{b.startDate} to {b.endDate}</div>
                                    <div className="text-[10px] text-gray-400 font-mono">{b.startTime} - {b.endTime}</div>
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <div className="font-semibold text-gray-800">{b.fromLocation} ➔ {b.toLocation || b.destination || 'Unspecified'}</div>
                                    <div className="text-[10px] text-gray-450 italic">Purpose: {b.purpose}</div>
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <div className="font-bold text-gray-600 text-[11px]">{b.vehicleId}</div>
                                    <div className="text-[10px] text-gray-400">{b.vehicleDetails}</div>
                                  </td>
                                  <td className="px-4 py-2.5 text-center">
                                    <div className="flex flex-col items-center justify-center gap-1.5">
                                      <span className={`inline-flex px-2 py-0.5 rounded text-[9px] uppercase tracking-wider ${statusColor}`}>
                                        {b.status}
                                      </span>
                                      {b.status === 'pending' && (
                                        <button
                                          onClick={async () => {
                                            if (confirm("Are you sure you want to cancel this booking request?")) {
                                              try {
                                                await fetchWithAuth(`/api/vehicles/bookings/${b.id}`, {
                                                  method: 'PUT',
                                                  body: JSON.stringify({ status: 'cancelled' })
                                                });
                                                setApiSuccess(`Vehicle booking request cancelled.`);
                                                await syncRepository();
                                              } catch (e: any) {
                                                setApiError(e.message || 'Failed to cancel req.');
                                              }
                                            }
                                          }}
                                          className="text-[9px] text-[#f37021] hover:underline hover:font-bold cursor-pointer transition-all uppercase tracking-wider"
                                        >
                                          Cancel
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                </div>
              )}

            </div>
          )}

          {/* ===================================================================
              PAGE 2: ADMIN QUEUED REQUISITIONS VIEW (ADMIN-ONLY)
             =================================================================== */}
          {activeTab === 'requisitions' && currentUser.role === 'admin' && (
            <div className="animate-fade-in space-y-6">
              <div className="bg-white p-5 rounded border border-gray-250 shadow-xs">
                <AdminRequisitions
                  requisitions={requisitions}
                  inventory={inventory}
                  onProcessRequisition={handleProcessRequisition}
                  error={apiError}
                  success={apiSuccess}
                />
              </div>
            </div>
          )}

          {/* ===================================================================
              PAGE 3: ADMIN INVENTORY MASTER VIEW (ADMIN-ONLY)
             =================================================================== */}
          {activeTab === 'inventory' && getInventoryRole(currentUser) === 'admin' && (
            <div className="animate-fade-in space-y-6">
              <div className="bg-white p-5 rounded border border-gray-250 shadow-xs">
                <AdminInventory
                  items={inventory}
                  transactions={transactions}
                  categories={uniqueCategories}
                  onAddItem={handleCreateInventoryItem}
                  onUpdateItem={handleUpdateInventoryItem}
                  onDeleteItem={handleDeleteInventoryItem}
                  onStockIn={handleStockIn}
                  onManageCategories={() => setIsCategoryManagerOpen(true)}
                  error={apiError}
                  success={apiSuccess}
                  onNavigateToReports={handleNavigateToReports}
                />
              </div>
            </div>
          )}

          {/* ===================================================================
              PAGE 4: ADMIN REPORTS & ANALYTICS VIEW (ADMIN-ONLY)
             =================================================================== */}
          {activeTab === 'reports' && currentUser.role === 'admin' && (
            <div className="animate-fade-in space-y-6">
              <AdminReports
                onFetchReportData={handleFetchMonthlyReportData}
                fetchWithAuth={fetchWithAuth}
                initialActiveTab={initialReportTab}
              />
            </div>
          )}

          {/* ===================================================================
              PAGE CARPOOL: CAR POOL & TRAVEL MANAGEMENT
             =================================================================== */}
          {activeTab === 'carpool' && (
            <div className="animate-fade-in">
              <CarPoolService 
                currentUser={currentUser}
                fetchWithAuth={fetchWithAuth}
                onNavigateToReports={handleNavigateToReports}
              />
            </div>
          )}

          {/* ===================================================================
              PAGE DIRECTORY: STAFF DIRECTORY VIEW
             =================================================================== */}
          {activeTab === 'directory' && (
            <div className="animate-fade-in">
              <StaffDirectory
                currentUser={currentUser}
                users={users}
                departments={departments}
                isSuperAdmin={isSuperAdminEmail(currentUser?.email)}
                onEditUser={startEditingUser}
                onAddUserClick={
                  isSuperAdminEmail(currentUser?.email)
                    ? () => {
                        setAppContext('super_admin');
                        setActiveTab('teams');
                        setApiSuccess("Add and provision new employees in the credentials panel below.");
                      }
                    : undefined
                }
                fetchWithAuth={fetchWithAuth}
              />
            </div>
          )}

          {/* ===================================================================
              PAGE TICKETS: TICKET MANAGEMENT SYSTEM VIEW
             =================================================================== */}
          {activeTab === 'tickets' && (
            <div className="animate-fade-in">
              <TicketManagement
                currentUser={currentUser}
                isSuperAdmin={isSuperAdminEmail(currentUser?.email)}
                onRefreshNotifications={syncRepository}
                onNavigateToReports={handleNavigateToReports}
              />
            </div>
          )}

          {/* ===================================================================
              PAGE MoU: MoU REGISTRY & STRATEGIC COLLABORATION CORES
             =================================================================== */}
          {activeTab === 'mou' && (
            <div className="animate-fade-in">
              <MoUManagement
                currentUser={currentUser}
                isSuperAdmin={isSuperAdminEmail(currentUser?.email)}
                onRefreshNotifications={syncRepository}
              />
            </div>
          )}

          {/* ===================================================================
              PAGE SLA: SLA REGISTRY & CENTRAL AGREEMENTS INDEX
             =================================================================== */}
          {activeTab === 'sla' && (
            <div className="animate-fade-in">
              <SLAManagement
                currentUser={currentUser}
                isSuperAdmin={isSuperAdminEmail(currentUser?.email)}
                onRefreshNotifications={syncRepository}
              />
            </div>
          )}

          {/* ===================================================================
              PAGE 5: MANAGING TEAMS, DEPARTMENTS, & ACTIVE USERS
             =================================================================== */}
          {activeTab === 'departments' && isSuperAdminEmail(currentUser?.email) && (
            <div className="space-y-6 animate-fade-in text-xs font-sans-brand">
              
              {/* Left Card: Department Administration */}
              <div className="bg-white rounded border border-gray-250 shadow-xs flex flex-col overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-gray-200">
                  <h2 className="text-xs font-bold font-mono text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#004851]" />
                    Department Administration Setup
                  </h2>
                  <p className="text-[10px] text-gray-400 mt-0.5">Create organizational departments for stock grouping and requisition flows</p>
                </div>

                {/* Register New Department Form */}
                <form onSubmit={handleAddDepartment} className="p-4 bg-slate-50 border-b border-gray-150 space-y-3">
                  <h3 className="font-bold text-[11px] text-gray-700 uppercase tracking-wider font-mono">Register New Department</h3>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Department Code</label>
                      <input 
                        type="text" 
                        placeholder="Generating..."
                        value={newDeptId}
                        readOnly
                        required
                        className="w-full px-2.5 py-1.5 border border-gray-200 bg-slate-100/80 text-gray-500 rounded font-mono text-xs focus:outline-hidden cursor-not-allowed"
                        title="Automatically generated sequential department code"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Corporate Name</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Marketing"
                        value={newDeptName}
                        onChange={(e) => setNewDeptName(e.target.value)}
                        required
                        className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#004851] hover:bg-[#00363d] text-white font-bold py-1.5 rounded text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Register Department
                  </button>
                </form>

                {/* Registered Departments List Table */}
                <div className="flex-1 overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-gray-200 text-gray-505 uppercase tracking-wider text-[9px]">
                        <th className="px-4 py-3 font-mono">Department Code</th>
                        <th className="px-4 py-3">Department Name</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {departments.map((dept) => (
                        <tr key={dept.id} className="hover:bg-slate-50/40">
                          <td className="px-4 py-2.5 font-mono font-bold text-gray-600">{dept.id}</td>
                          <td className="px-4 py-2.5 font-semibold text-gray-800">{dept.name}</td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              onClick={() => handleDeleteDepartment(dept.id)}
                              className="text-rose-600 hover:text-rose-800 hover:underline font-bold text-[10px] font-mono uppercase tracking-wider mr-4"
                              title="retire department records"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

              </div>

            </div>
          )}

          {activeTab === 'teams' && isSuperAdminEmail(currentUser?.email) && (
            <div className="space-y-6 animate-fade-in text-xs font-sans-brand">
              
              {/* Right Card: Employee credentials profiles */}
              <div className="bg-white rounded border border-gray-250 shadow-xs flex flex-col overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-gray-200">
                  <h2 className="text-xs font-bold font-mono text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-[#009fad]" />
                    Employee Profiles & Application Privileges Manager
                  </h2>
                  <p className="text-[10px] text-gray-400 mt-0.5">Provision central enterprise logins and direct granular app access controls</p>
                </div>

                {/* Create User Profile */}
                <form onSubmit={handleAddUser} className="p-4 bg-slate-50 border-b border-gray-150 space-y-3">
                  <h3 className="font-bold text-[11px] text-gray-700 uppercase tracking-wider font-mono">Provision New Employee Account</h3>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Corporate Name</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Richard Hendricks"
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        required
                        className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Email Address</label>
                      <input 
                        type="email" 
                        placeholder="richard@company.com"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        required
                        className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs font-mono focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Contact Number</label>
                      <input 
                        type="text" 
                        placeholder="e.g. 8801732097428"
                        value={newUserPhone}
                        onChange={(e) => setNewUserPhone(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs font-mono focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Corporate Title / Designation</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Finance Officer"
                        value={newUserDesignation}
                        onChange={(e) => setNewUserDesignation(e.target.value)}
                        required
                        className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Department</label>
                      <select
                        value={newUserDept}
                        onChange={(e) => setNewUserDept(e.target.value)}
                        required
                        className="w-full px-2 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      >
                        <option value="">Select Dept...</option>
                        {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">HQ Access level</label>
                      <select
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value as any)}
                        className="w-full px-2 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      >
                        <option value="user">USER (Regular Employee)</option>
                        <option value="admin">ADMIN (Administrator privileges)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Initial Password</label>
                      <input 
                        type="password"
                        placeholder="Default is 12345"
                        value={newUserPass}
                        onChange={(e) => setNewUserPass(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs font-mono focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="bg-white/80 border border-gray-200 p-2.5 rounded-sm space-y-1.5">
                    <span className="block text-[9.5px] text-brand-accent font-extrabold uppercase font-mono tracking-wider">
                      Initial App Access Permissions (Fine-Granular Application Roles Setup)
                    </span>
                    <div className="grid grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[9px] text-gray-500 font-bold uppercase mb-0.5">Inventory Hub Access</label>
                        <select
                          value={newUserInventoryRole}
                          onChange={(e) => setNewUserInventoryRole(e.target.value as any)}
                          className="w-full px-2 py-1 border border-gray-200 bg-white rounded text-[10px] focus:outline-hidden font-semibold text-zinc-800"
                        >
                          <option value="user">Standard USER (Requisitioner)</option>
                          <option value="admin">App ADMIN (Inventory Admin)</option>
                          <option value="none">BLOCKED (No Access)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] text-gray-500 font-bold uppercase mb-0.5">Car Pool Fleet Access</label>
                        <select
                          value={newUserCarPoolRole}
                          onChange={(e) => setNewUserCarPoolRole(e.target.value as any)}
                          className="w-full px-2 py-1 border border-gray-200 bg-white rounded text-[10px] focus:outline-hidden font-semibold text-zinc-800"
                        >
                          <option value="user">Standard USER (Booker)</option>
                          <option value="admin">App ADMIN (Fleet Manager)</option>
                          <option value="none">BLOCKED (No Access)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] text-gray-500 font-bold uppercase mb-0.5">Directory Contacts Access</label>
                        <select
                          value={newUserStaffDirectoryRole}
                          onChange={(e) => setNewUserStaffDirectoryRole(e.target.value as any)}
                          className="w-full px-2 py-1 border border-gray-200 bg-white rounded text-[10px] focus:outline-hidden font-semibold text-zinc-800"
                        >
                          <option value="user">Standard USER (Viewer)</option>
                          <option value="admin">App ADMIN (Modifier)</option>
                          <option value="none">BLOCKED (No Access)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] text-gray-500 font-bold mb-0.5">MoU REGISTRY ACCESS</label>
                        <select
                          value={newUserMoURole}
                          onChange={(e) => setNewUserMoURole(e.target.value as any)}
                          className="w-full px-2 py-1 border border-gray-200 bg-white rounded text-[10px] focus:outline-hidden font-semibold text-zinc-800"
                        >
                          <option value="user">Standard USER (Viewer)</option>
                          <option value="admin">App ADMIN (Registry Guard)</option>
                          <option value="none">BLOCKED (No Access)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] text-red-500 font-extrabold mb-0.5">SLA AGREEMENTS ACCESS (BLOCKED BY DEFAULT)</label>
                        <select
                          value={newUserSLARole}
                          onChange={(e) => setNewUserSLARole(e.target.value as any)}
                          className="w-full px-2 py-1 border border-red-200 bg-red-50/20 rounded text-[10px] focus:outline-hidden font-semibold text-red-800"
                        >
                          <option value="none">BLOCKED (By Default)</option>
                          <option value="user">Standard USER (Viewer)</option>
                          <option value="admin">App ADMIN (Filer)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#004851] hover:bg-[#00363d] text-white font-bold py-1.5 rounded text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Provision System Credentials Account
                  </button>
                </form>

                {/* Search Bar for Users */}
                <div className="px-4 py-3 bg-slate-50 border-b border-gray-200 flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-gray-400 pointer-events-none">
                      <Search className="w-3.5 h-3.5 text-gray-400" />
                    </span>
                    <input
                      type="text"
                      placeholder="Search employee by name, email, department or phone..."
                      value={userSearchText}
                      onChange={(e) => setUserSearchText(e.target.value)}
                      className="w-full pl-8 pr-7 py-1.5 bg-white border border-gray-200 rounded text-xs focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                    />
                    {userSearchText && (
                      <button
                        onClick={() => setUserSearchText('')}
                        className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-400 hover:text-gray-650 cursor-pointer"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Users Directory Table */}
                <div className="flex-1 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-gray-200 text-gray-505 uppercase tracking-wider text-[9px] whitespace-nowrap">
                        <th className="px-4 py-3 font-mono">User ID</th>
                        <th className="px-4 py-3">Employee Name / Credentials</th>
                        <th className="px-4 py-3">Corporate Title</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">App Access Authorization Pills</th>
                        <th className="px-4 py-3">Logins Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {users.filter(u => {
                        const q = userSearchText.toLowerCase().trim();
                        if (!q) return true;
                        return (
                          u.name.toLowerCase().includes(q) ||
                          u.email.toLowerCase().includes(q) ||
                          u.id.toLowerCase().includes(q) ||
                          (u.department && u.department.toLowerCase().includes(q)) ||
                          (u.phone && u.phone.toLowerCase().includes(q))
                        );
                      }).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-gray-400 text-xs font-mono">
                            No matching employees found for "{userSearchText}"
                          </td>
                        </tr>
                      ) : (
                        users.filter(u => {
                          const q = userSearchText.toLowerCase().trim();
                          if (!q) return true;
                          return (
                            u.name.toLowerCase().includes(q) ||
                            u.email.toLowerCase().includes(q) ||
                            u.id.toLowerCase().includes(q) ||
                            (u.department && u.department.toLowerCase().includes(q)) ||
                            (u.phone && u.phone.toLowerCase().includes(q))
                          );
                        }).map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50/40">
                          <td className="px-4 py-3.5 font-mono font-bold text-gray-650">{u.id}</td>
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-gray-800 leading-none">{u.name}</div>
                            <div className="text-[10px] text-gray-400 mt-1">{u.email}</div>
                            {u.phone && (
                              <div className="text-[10.5px] text-zinc-650 font-mono mt-1 flex items-center gap-1 bg-zinc-100 rounded px-1.5 py-0.5 w-fit">
                                <span>📞</span> {u.phone}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-sans text-gray-700 font-semibold">{u.designation || 'Staff Member'}</td>
                          <td className="px-4 py-3.5 font-semibold text-zinc-900">{u.department}</td>
                          <td className="px-4 py-3.5">
                            <div className="flex gap-1 items-center flex-wrap">
                              <span className={`inline-block font-mono uppercase text-[8px] font-bold px-1.5 py-0.5 rounded ${
                                u.role === 'admin' ? 'bg-amber-100 text-[#f37021] border border-amber-200' : 'bg-slate-150 text-slate-800'
                              }`}>
                                HQ: {u.role}
                              </span>
                              <span className={`font-mono uppercase text-[8px] font-bold px-1.5 py-0.5 rounded border ${
                                u.inventoryRole === 'none' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-emerald-50 text-emerald-800 border-emerald-100'
                              }`}>
                                Inv: {u.inventoryRole || 'user'}
                              </span>
                              <span className={`font-mono uppercase text-[8px] font-bold px-1.5 py-0.5 rounded border ${
                                u.carPoolRole === 'none' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-[#009fad]/10 text-[#009fad] border-[#009fad]/20'
                              }`}>
                                Fleet: {u.carPoolRole || 'user'}
                              </span>
                              <span className={`font-mono uppercase text-[8px] font-bold px-1.5 py-0.5 rounded border ${
                                u.staffDirectoryRole === 'none' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-[#f37021]/10 text-[#f37021] border-[#f37021]/20'
                              }`}>
                                Dir: {u.staffDirectoryRole || 'user'}
                              </span>
                              <span className={`font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border ${
                                u.mouRole === 'none' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-purple-50 text-purple-800 border-purple-200'
                              }`}>
                                MoU: {String(u.mouRole || 'user').toUpperCase()}
                              </span>
                              <span className={`font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border ${
                                u.slaRole === 'none' || !u.slaRole ? 'bg-red-50 text-red-600 border-red-100' : 'bg-[#004851]/10 text-[#004851] border-[#004851]/20'
                              }`}>
                                SLA: {String(u.slaRole || 'none').toUpperCase()}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-medium">
                            <button
                              onClick={() => handleToggleUserStatus(u)}
                              className={`px-2 py-0.5 font-bold uppercase text-[9px] rounded border ${
                                u.status === 'active' 
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100' 
                                  : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                                } cursor-pointer`}
                            >
                              {u.status}
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => startEditingUser(u)}
                              className="text-emerald-700 hover:text-emerald-900 hover:underline font-bold text-[10px] uppercase tracking-wider cursor-pointer font-mono mr-1"
                              title="Edit user details"
                            >
                              Edit
                            </button>
                            {u.id !== currentUser?.id ? (
                              <button
                                onClick={() => handleDeleteUser(u.id)}
                                className="text-rose-600 hover:text-rose-800 hover:underline font-bold text-[10px] uppercase tracking-wider cursor-pointer font-mono"
                                title="Delete user"
                              >
                                Delete
                              </button>
                            ) : (
                              <span className="text-gray-300 font-bold text-[10px] uppercase tracking-wider font-mono select-none" title="Cannot delete active session profile">
                                Self
                              </span>
                            )}
                          </td>
                        </tr>
                      )))}
                    </tbody>
                  </table>
                </div>

              </div>

            </div>
          )}

          {activeTab === 'logs' && isSuperAdminEmail(currentUser?.email) && (
            <div className="space-y-6 animate-fade-in text-xs font-sans-brand">
              <div className="bg-white rounded border border-gray-250 shadow-xs flex flex-col overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-gray-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-xs font-bold font-mono text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#f37021]" />
                      System Activity Audit Logs
                    </h2>
                    <p className="text-[10px] text-gray-400 mt-0.5">Real-time ledger of actions, security changes, and stock operations</p>
                  </div>
                  <button
                    onClick={async () => {
                      setLoading(true);
                      try {
                        const audits = await fetchWithAuth('/api/audit-logs');
                        setAuditLogs(audits);
                        setApiSuccess("Audited ledger updated.");
                      } catch (e: any) {
                        setApiError(e.message || "Failed to update audit log.");
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="px-2.5 py-1 text-[10px] bg-slate-100 hover:bg-slate-200 border border-gray-300 rounded font-mono font-bold uppercase cursor-pointer flex items-center gap-1 transition-colors"
                  >
                    <RefreshCw className="w-3 h-3 animate-spin-once" />
                    <span>Refresh Ledger</span>
                  </button>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-gray-250 text-gray-500 uppercase tracking-wider text-[9px]">
                        <th className="px-4 py-3 font-mono">Log ID</th>
                        <th className="px-4 py-3">Timestamp</th>
                        <th className="px-4 py-3">Operator</th>
                        <th className="px-4 py-3">Action performed</th>
                        <th className="px-4 py-3">Previous State</th>
                        <th className="px-4 py-3">Updated State</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {auditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-12 text-center text-gray-400 text-xs font-mono italic">
                            No system activity audit records found.
                          </td>
                        </tr>
                      ) : (
                        [...auditLogs].reverse().map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50/40 text-[11px]">
                            <td className="px-4 py-3 font-bold text-gray-450 font-mono">{log.id}</td>
                            <td className="px-4 py-3 text-gray-500 font-mono whitespace-nowrap">{new Date(log.dateTime).toLocaleString()}</td>
                            <td className="px-4 py-3">
                              <span className="font-sans font-bold text-gray-800">{log.userName}</span>
                              <span className="block text-[9px] text-gray-400 font-mono">UID: {log.userId}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="bg-slate-100 text-zinc-950 font-mono border border-slate-200 rounded px-1.5 py-0.5 inline-block font-semibold">
                                {log.action}
                              </span>
                            </td>
                            <td className="px-4 py-3 max-w-[200px] truncate text-gray-500 font-mono" title={log.prevValue || '—'}>
                              {log.prevValue ? (
                                <div className="bg-rose-50 text-rose-800 border border-rose-100/50 rounded p-1 font-mono text-[10px] overflow-hidden whitespace-nowrap text-ellipsis max-w-[190px]">
                                  {log.prevValue}
                                </div>
                              ) : '—'}
                            </td>
                            <td className="px-4 py-3 max-w-[200px] truncate text-gray-750 font-mono" title={log.newValue || '—'}>
                              {log.newValue ? (
                                <div className="bg-emerald-50 text-emerald-800 border border-emerald-100/50 rounded p-1 font-mono text-[10px] overflow-hidden whitespace-nowrap text-ellipsis max-w-[190px]">
                                  {log.newValue}
                                </div>
                              ) : '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ENTERPRISE DATABASE BACKUP AND ACCESS CONTROLS */}
              <div className="bg-white rounded border border-gray-250 shadow-xs overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-gray-200">
                  <h2 className="text-xs font-bold font-mono text-zinc-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-[#009fad]" />
                    Enterprise Data Safety & Backup Controls
                  </h2>
                  <p className="text-[10px] text-zinc-400 mt-0.5">Manage automated raw backup files and verify disk accessibility</p>
                </div>

                <div className="p-4 space-y-4 font-sans-brand text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Backup & Recovery Actions */}
                    <div className="border border-gray-150 p-4 rounded bg-slate-50/50 flex flex-col justify-between space-y-4">
                      <div>
                        <h3 className="font-bold text-gray-700 text-[11px] uppercase tracking-wider mb-1 font-mono">Create or Deploy Backups</h3>
                        <p className="text-[10px] text-gray-500 leading-relaxed font-sans">
                          Export the entire system database (including inventories, employee profiles, requisitions, car pools, and compliance tickets) into a single portable backup file, or restore from a previous capture.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2">
                        {/* Export Button */}
                        <button
                          onClick={handleExportDatabaseBackup}
                          className="inline-flex items-center gap-1.5 bg-[#004851] text-white hover:bg-[#002d33] font-bold py-1.5 px-3 rounded text-[11px] transition-colors shadow-3xs cursor-pointer border border-[#003841]"
                        >
                          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                          <span>Export Database JSON</span>
                        </button>

                        {/* Import Button */}
                        <label className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-gray-300 font-bold py-1.5 px-3 rounded text-[11px] transition-colors shadow-3xs cursor-pointer">
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span>Restore from Backup</span>
                          <input
                            type="file"
                            accept=".json"
                            className="hidden"
                            onChange={handleImportDatabaseBackup}
                          />
                        </label>
                      </div>
                    </div>

                    {/* DB Info & Accessibility */}
                    <div className="border border-[#009fad]/20 p-4 rounded bg-[#009fad]/5 flex flex-col justify-between space-y-4">
                      <div>
                        <h3 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-1 font-mono">Database Portability & Offline Access</h3>
                        <p className="text-[10px] text-[#004851] leading-relaxed font-sans mt-1 bg-white p-2 border border-[#009fad]/10 rounded shadow-3xs">
                          <strong>Is the DB accessible without this app?</strong> Yes! The database is stored completely server-side in a plain <code className="bg-slate-100 px-1 py-0.5 text-[#004851] font-mono border rounded select-all font-bold">db.json</code> file.
                        </p>
                        <p className="text-[10px] text-zinc-550 leading-relaxed mt-2 font-sans">
                          Since the data is plain JSON, you can view, search, parse, import, or map this file directly with standard analytical tools (like Excel, Python, or Notepad) entirely independent of the logistics dashboard.
                        </p>
                      </div>

                      <div className="text-[9px] uppercase tracking-wider font-mono text-gray-400 flex items-center gap-1 pr-4">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span className="truncate">Storage Location: /server/db.json</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* SECURE PROFESSIONAL SYSTEM FOOTER */}
          <footer className="mt-12 pt-6 border-t border-zinc-200/80 flex flex-col sm:flex-row items-center justify-between gap-4 pb-4">
            <div className="flex items-center gap-2 text-zinc-455">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-300"></span>
              <p className="text-[10px] uppercase tracking-widest font-mono">
                @ 2026 iDE Bangladesh
              </p>
            </div>
            <div className="flex items-center gap-2 bg-zinc-50 border border-zinc-200/60 rounded-md px-2.5 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-success shrink-0 animate-pulse"></span>
              <p className="text-[10px] font-semibold text-zinc-650 tracking-wide font-sans">
                Developed by <span className="text-brand-accent font-black">Tarik Aziz</span>, <span className="italic">Officer - IT</span>
              </p>
            </div>
          </footer>

        </section>

        {/* USER EDIT MODAL PANEL overlay */}
        {editingUser && (
          <div className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-xs font-sans-brand">
            <div className="bg-white rounded-2xl border border-gray-250 shadow-2xl max-w-md w-full max-h-[92vh] flex flex-col overflow-hidden animate-scale-up">
              <div className="px-4 py-3 bg-[#004851] text-white flex justify-between items-center shrink-0">
                <div>
                  <h3 className="font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-[#f37021]" />
                    Edit User Profile
                  </h3>
                  <p className="text-[9px] text-teal-100/70 mt-0.5">Modify permissions, biometrics and credentials</p>
                </div>
                <button 
                  onClick={() => setEditingUser(null)} 
                  className="text-white/80 hover:text-white text-sm font-bold p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleEditUserSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
                
                {/* FIRST & LAST NAME GIVEN SEPARATELY */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">First Name</label>
                    <input 
                      type="text" 
                      value={editUserFirstName}
                      onChange={(e) => setEditUserFirstName(e.target.value)}
                      required
                      placeholder="e.g. John"
                      className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Last Name</label>
                    <input 
                      type="text" 
                      value={editUserLastName}
                      onChange={(e) => setEditUserLastName(e.target.value)}
                      required
                      placeholder="e.g. Doe"
                      className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* EMAIL & DESIGNATION */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Email Address</label>
                    <input 
                      type="email" 
                      value={editUserEmail}
                      onChange={(e) => setEditUserEmail(e.target.value)}
                      required
                      className="w-full px-2.5 py-1.5 border border-gray-200 bg-slate-50 rounded text-xs font-mono focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Title / Designation</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Technical Specialist"
                      value={editUserDesignation}
                      onChange={(e) => setEditUserDesignation(e.target.value)}
                      required
                      className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* PHONE & BLOOD GROUP */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Contact Number</label>
                    <input 
                      type="text" 
                      value={editUserPhone}
                      onChange={(e) => setEditUserPhone(e.target.value)}
                      placeholder="+880 1XXX-XXXXXX"
                      required
                      className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs font-mono focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Blood Group</label>
                    <select
                      value={editUserBloodGroup}
                      onChange={(e) => setEditUserBloodGroup(e.target.value)}
                      required
                      className="w-full px-2 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    >
                      <option value="">Select Blood Group...</option>
                      <option value="A+">A+ (A Positive)</option>
                      <option value="A-">A- (A Negative)</option>
                      <option value="B+">B+ (B Positive)</option>
                      <option value="B-">B- (B Negative)</option>
                      <option value="AB+">AB+ (AB Positive)</option>
                      <option value="AB-">AB- (AB Negative)</option>
                      <option value="O+">O+ (O Positive)</option>
                      <option value="O-">O- (O Negative)</option>
                    </select>
                  </div>
                </div>

                {/* EMPLOYEE ID & CORE SECTION DEPT */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Employee ID</label>
                    <input 
                      type="text" 
                      value={editUserEmpId}
                      onChange={(e) => setEditUserEmpId(e.target.value)}
                      pattern="^iDE\d{4}$"
                      required
                      placeholder="e.g. iDE0123"
                      className="w-full px-2.5 py-1.5 border border-gray-200 bg-white rounded text-xs font-mono focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Operational Section</label>
                    <select
                      value={editUserDept}
                      onChange={(e) => setEditUserDept(e.target.value)}
                      required
                      className="w-full px-2 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    >
                      <option value="">Select Operational Dept...</option>
                      {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                    </select>
                  </div>
                </div>

                {/* DEPT / PROGRAM & LOCATION / DISTRICT */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Dept / Program</label>
                    <select
                      value={editUserDeptProgram}
                      onChange={(e) => setEditUserDeptProgram(e.target.value)}
                      required
                      className="w-full px-2 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    >
                      <option value="">Select Dept / Program...</option>
                      {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Location / District</label>
                    <select
                      value={editUserLocationDistrict}
                      onChange={(e) => setEditUserLocationDistrict(e.target.value)}
                      required
                      className="w-full px-2 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    >
                      <option value="">Select Location...</option>
                      <option value="Dhaka HQ">Dhaka HQ Office</option>
                      <option value="Khulna FO">Khulna Field Office</option>
                      <option value="Barishal FO">Barishal Field Office</option>
                      <option value="Rangpur FO">Rangpur Field Office</option>
                      <option value="Rajshahi FO">Rajshahi Field Office</option>
                      <option value="Mymensingh FO">Mymensingh Field Office</option>
                    </select>
                  </div>
                </div>

                {/* ADMIN MANAGE PASSWORD & ACCOUNT STATUS */}
                <div className="grid grid-cols-2 gap-3 border-y border-gray-100 py-3.5 bg-amber-50/20 px-3 -mx-4">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-[10px] text-amber-800 uppercase font-black tracking-wider flex items-center gap-1">
                        <Key className="w-2.5 h-2.5 text-amber-600" />
                        Reset Password
                      </label>
                      <button
                        type="button"
                        onClick={() => setEditUserPass('12345')}
                        className="text-[9px] text-[#004851] hover:underline font-bold"
                      >
                        Set 12345
                      </button>
                    </div>
                    <div className="space-y-2">
                      <input 
                        type="password" 
                        placeholder="Leave blank to keep same"
                        value={editUserPass}
                        onChange={(e) => setEditUserPass(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-amber-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                      />
                      {editUserPass && (
                        <button
                          type="button"
                          onClick={handleAdminResetPasswordOnly}
                          disabled={adminPassSubmitting}
                          className="w-full bg-amber-600 hover:bg-amber-700 text-white font-mono font-bold py-1 px-1.5 rounded text-[9px] tracking-wider uppercase transition-colors flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          {adminPassSubmitting ? "Saving..." : "⚡ Save Password ONLY"}
                        </button>
                      )}
                    </div>
                    {adminPassSuccess && (
                      <div className="mt-1.5 p-1 px-2 bg-emerald-50 border border-emerald-150 text-emerald-800 rounded text-[9px] font-semibold animate-pulse">
                        {adminPassSuccess}
                      </div>
                    )}
                    {adminPassError && (
                      <div className="mt-1.5 p-1 px-2 bg-rose-50 border border-rose-150 text-rose-800 rounded text-[9px] font-mono">
                        {adminPassError}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase font-bold mb-1">Account Status</label>
                    <select
                      value={editUserStatus}
                      onChange={(e) => setEditUserStatus(e.target.value as any)}
                      className="w-full px-2 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase font-bold mb-1">Master Access Level</label>
                    <select
                      value={editUserRole}
                      onChange={(e) => setEditUserRole(e.target.value as any)}
                      className="w-full px-2 py-1.5 border border-gray-200 bg-white rounded text-xs focus:ring-1 focus:ring-[#004851] focus:outline-hidden"
                    >
                      <option value="user">USER (Employee)</option>
                      <option value="admin">ADMIN (Administrator)</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-end">
                    <span className="block text-[10px] text-gray-400 uppercase font-mono font-bold mb-1">Identity Access Type</span>
                    <span className="text-[10px] text-slate-500 bg-slate-50 px-2 py-1.5 rounded border border-slate-200/60 font-semibold inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#009fad] shrink-0" />
                      Local Directory Auth
                    </span>
                  </div>
                </div>

                {/* PASSPORT PHOTO MANAGEMENT FIELD FOR ADMIN */}
                <div className="border-t border-gray-100 pt-2.5">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="block text-[10px] text-gray-500 font-extrabold font-mono uppercase tracking-widest">
                      Passport Profile Photo
                    </span>
                    {editUserPhoto && (
                      <button
                        type="button"
                        onClick={() => setEditUserPhoto('')}
                        className="text-[9px] text-rose-600 hover:text-rose-800 font-bold uppercase hover:underline cursor-pointer"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-4 bg-slate-50 p-2.5 rounded border border-gray-150">
                    <div className="w-11 h-11 rounded-full bg-slate-200 overflow-hidden shrink-0 border border-slate-300 flex items-center justify-center">
                      {editUserPhoto ? (
                        <img 
                          src={editUserPhoto} 
                          alt="Edit preview" 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[8px] text-gray-400 font-mono text-center">No Image</span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <input 
                        type="file" 
                        accept="image/png, image/jpeg, image/jpg"
                        onChange={handleEditUserPhotoUpload}
                        className="block w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[9px] file:font-mono file:font-semibold file:bg-[#004851]/10 file:text-[#004851] hover:file:bg-[#004851]/15 cursor-pointer"
                      />
                      <p className="text-[8px] text-gray-400 mt-1">Biometric portrait aspect format (JPG/PNG under 100KB)</p>
                      {editUserPhotoError && (
                        <p className="text-[8px] text-rose-600 font-bold mt-0.5">{editUserPhotoError}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-2.5">
                  <span className="block text-[10px] text-brand-accent font-extrabold font-mono uppercase tracking-widest mb-1.5">
                    App Access Permissions (Fine-Granular)
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[8px] text-gray-500 font-bold uppercase mb-1">Inventory Hub</label>
                      <select
                        value={editUserInventoryRole}
                        onChange={(e) => setEditUserInventoryRole(e.target.value as any)}
                        className="w-full px-1.5 py-1 border border-brand-line bg-[#f4f7f6] rounded text-[10px] font-semibold focus:outline-hidden"
                      >
                        <option value="user">USER</option>
                        <option value="admin">ADMIN</option>
                        <option value="none">BLOCKED</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[8px] text-gray-500 font-bold uppercase mb-1">Car Pool Fleet</label>
                      <select
                        value={editUserCarPoolRole}
                        onChange={(e) => setEditUserCarPoolRole(e.target.value as any)}
                        className="w-full px-1.5 py-1 border border-brand-line bg-[#f4f7f6] rounded text-[10px] font-semibold focus:outline-hidden"
                      >
                        <option value="user">USER</option>
                        <option value="admin">ADMIN</option>
                        <option value="none">BLOCKED</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[8px] text-gray-500 font-bold uppercase mb-1">Directory App</label>
                      <select
                        value={editUserStaffDirectoryRole}
                        onChange={(e) => setEditUserStaffDirectoryRole(e.target.value as any)}
                        className="w-full px-1.5 py-1 border border-brand-line bg-[#f4f7f6] rounded text-[10px] font-semibold focus:outline-hidden"
                      >
                        <option value="user">USER</option>
                        <option value="admin font-bold">ADMIN</option>
                        <option value="none">BLOCKED</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[8px] text-gray-500 font-bold mb-1">MoU REGISTRY</label>
                      <select
                        value={editUserMoURole}
                        onChange={(e) => setEditUserMoURole(e.target.value as any)}
                        className="w-full px-1.5 py-1 border border-brand-line bg-[#f4f7f6] rounded text-[10px] font-semibold focus:outline-hidden"
                      >
                        <option value="user">USER</option>
                        <option value="admin">ADMIN</option>
                        <option value="none">BLOCKED</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[8px] text-red-500 font-extrabold mb-1">SLA AGREEMENTS</label>
                      <select
                        value={editUserSLARole}
                        onChange={(e) => setEditUserSLARole(e.target.value as any)}
                        className="w-full px-1.5 py-1 border border-red-200 bg-red-50/10 rounded text-[10px] font-semibold focus:outline-hidden text-red-800"
                      >
                        <option value="none">BLOCKED</option>
                        <option value="user">USER (Viewer)</option>
                        <option value="admin">ADMIN (Filer)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded text-[10px] uppercase tracking-wider cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-[#004851] hover:bg-[#00363d] text-white font-bold rounded text-[10px] uppercase tracking-wider cursor-pointer"
                  >
                    Apply Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* END DIALOGS */}

        <CategoryManagerModal
          isOpen={isCategoryManagerOpen}
          onClose={() => setIsCategoryManagerOpen(false)}
          categories={uniqueCategories}
          onCreateCategory={handleCreateCategory}
          onUpdateCategory={handleUpdateCategory}
          onDeleteCategory={handleDeleteCategory}
        />

        {/* CUSTOM CONFIRMATION DIALOG OVERLAY */}
        {confirmState && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-55 animate-fade-in text-xs font-sans-brand">
            <div className="bg-white rounded border border-gray-200 shadow-2xl max-w-sm w-full overflow-hidden">
              <div className="px-4 py-3 bg-[#004851] text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#f37021] shrink-0" />
                <h3 className="font-bold text-xs uppercase tracking-wider font-mono">
                  {confirmState.title}
                </h3>
              </div>
              <div className="p-4 space-y-4">
                <p className="text-gray-600 leading-relaxed font-medium">
                  {confirmState.message}
                </p>
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setConfirmState(null)}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded text-[10px] uppercase tracking-wider cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      confirmState.onConfirm();
                    }}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded text-[10px] uppercase tracking-wider cursor-pointer"
                  >
                    Confirm Deletion
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Profile Complete / Update Modal overlay */}
      {renderProfileModal()}

      {/* Render Change Password overlay if active */}
      {renderChangePasswordModal()}

    </div>
  );
}
