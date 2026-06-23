export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  status: 'active' | 'inactive';
  phone?: string;
  designation?: string;
  firstName?: string;
  lastName?: string;
  bloodGroup?: string;
  empId?: string;
  deptProgram?: string;
  locationDistrict?: string;
  passportPhoto?: string;
  inventoryRole?: 'admin' | 'user' | 'none';
  carPoolRole?: 'admin' | 'user' | 'none';
  staffDirectoryRole?: 'admin' | 'user' | 'none';
  mouRole?: 'admin' | 'user' | 'none';
  slaRole?: 'admin' | 'user' | 'none';
  googleAccessToken?: string;
  googleRefreshToken?: string;
}

export interface Department {
  id: string;
  name: string;
}

export interface InventoryItem {
  id: string; // matches code
  code: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStock: number;
  description: string;
  status: 'active' | 'inactive';
  price: number; // for calculating stock value
}

export type TransactionType = 'IN' | 'OUT';

export interface StockTransaction {
  id: string;
  itemCode: string;
  type: TransactionType;
  quantity: number;
  reference: string; // e.g., "INITIAL_STOCK", "PO-1002", "REQ-1004"
  date: string;
  remarks: string;
  user: string; // name/email of creator
  prevStock: number;
  newStock: number;
}

export type RequisitionStatus = 'pending' | 'approved' | 'rejected' | 'partially_approved' | 'issued';

export interface RequisitionItem {
  itemCode: string;
  itemName: string;
  category: string;
  unit: string;
  requestedQty: number;
  approvedQty: number;
  issuedQty: number;
  status: 'pending' | 'approved' | 'rejected';
  remarks?: string;
  approvalDate?: string;
  approvedBy?: string;
}

export interface Requisition {
  id: string;
  userId: string;
  userName: string;
  userDepartment: string;
  date: string;
  status: RequisitionStatus;
  items: RequisitionItem[];
  remarks?: string;
  approvedBy?: string;
  approvalDate?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  dateTime: string;
  prevValue: string;
  newValue: string;
}

export interface Notification {
  id: string;
  userId: string; // "all" or specific user.id
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: 'email' | 'in_app' | 'both';
  triggeredBy?: string;
}

export interface Vehicle {
  id: string; // Asset ID / Tag Number
  assetGroup: string; // e.g. "Vehicle"
  details: string; // e.g. "Toyota Hiace"
  seatingCapacity: number;
  status: 'available' | 'maintenance' | 'booked' | 'inactive';
}

export interface VehicleBooking {
  id: string;
  vehicleId: string;
  vehicleDetails: string;
  userId: string;
  userName: string;
  userDepartment: string;
  purpose: string;
  fromLocation: string;
  toLocation: string;
  destination?: string; // fallback
  travelType: 'inside_dhaka' | 'outside_dhaka';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  status: 'pending' | 'approved' | 'rejected' | 'completed' | 'cancelled';
  remarks?: string;
  approvedBy?: string;
  approvalDate?: string;
  createdAt: string;
}

export interface TravelTicket {
  id: string;
  userId: string;
  userName: string;
  userDepartment: string;
  fromLocation: string; // e.g. "DHK" Or "Dhaka"
  toLocation: string;   // e.g. "CXB" Or "Cox's Bazar"
  travelType: 'one_way' | 'round_trip';
  startDate: string;    // YYYY-MM-DD
  endDate?: string;     // YYYY-MM-DD (optional, for round trip)
  uploadedFileName: string; //Suggested filename e.g. "Tarik Aziz DHK2CXB"
  fileSize: number;     // in bytes
  fileData: string;     // base64 encoded image or PDF data string
  contentType: string;  // e.g., "image/jpeg", "image/png", "application/pdf"
  status: 'pending' | 'approved' | 'rejected';
  remarks?: string;
  approvedBy?: string;
  approvalDate?: string;
  createdAt: string;
  googleDriveFileId?: string;
  googleDriveUrl?: string;
}

export interface MoU {
  id: string;
  title: string;
  refNumber: string;
  party1: string;
  party2: string;
  authorizedSignatories?: string;
  effectiveDate: string;
  expirationDate: string;
  terminationNoticePeriod?: string;
  summary: string;
  region: string;
  beneficiaries?: string;
  cooperationAreas: string;
  associatedProjects?: string;
  fundingStatus: string;
  ipBranding?: string;
  uploadedFileName: string;
  fileSize: number;
  fileData: string; // Base64 PDF data string
  contentType: string; // application/pdf
  createdBy: string;
  createdByUserName: string;
  createdAt: string;
  googleDriveFileId?: string;
  googleDriveUrl?: string;
}

export interface SLAClassification {
  agreement_type: string;
  service_category: string;
  parent_agreement_id?: string;
}

export interface SLADocumentDetails {
  title: string;
  effective_date: string;
  expiry_date: string;
}

export interface SLAPartyDetails {
  name: string;
}

export interface SLAParties {
  first_party: SLAPartyDetails;
  second_party: SLAPartyDetails;
}

export interface SLALegalCompliance {
  stamp_serial_number: string;
}

export interface SLA {
  id: string;
  contract_id: string;
  classification: SLAClassification;
  document_details: SLADocumentDetails;
  parties: SLAParties;
  legal_compliance: SLALegalCompliance;
  uploadedFileName: string;
  fileSize: number;
  fileData: string; // Base64 or mock file view in browser
  contentType: string;
  createdBy: string;
  createdByUserName: string;
  createdAt: string;
  googleDriveFileId?: string;
  googleDriveUrl?: string;
}


