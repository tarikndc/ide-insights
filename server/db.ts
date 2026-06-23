import fs from 'fs';
import path from 'path';
import { hashPassword } from './auth_utils.js';
import { 
  User, 
  Department, 
  InventoryItem, 
  StockTransaction, 
  Requisition, 
  AuditLog, 
  Notification,
  Vehicle,
  VehicleBooking,
  TravelTicket,
  MoU,
  SLA
} from '../src/types';

const DB_FILE = path.join(process.cwd(), 'server', 'db.json');

interface DatabaseContent {
  users: (User & { passwordHash: string })[];
  departments: Department[];
  inventoryItems: InventoryItem[];
  stockTransactions: StockTransaction[];
  requisitions: Requisition[];
  auditLogs: AuditLog[];
  notifications: Notification[];
  vehicles: Vehicle[];
  vehicleBookings: VehicleBooking[];
  travelTickets?: TravelTicket[];
  categories?: string[];
  mous?: MoU[];
  slas?: SLA[];
}

// Ensure the directory exists
function ensureDirectoryExistence(filePath: string) {
  const dirname = path.dirname(filePath);
  if (fs.existsSync(dirname)) {
    return true;
  }
  ensureDirectoryExistence(dirname);
  fs.mkdirSync(dirname);
}

// Initial hydration/seeding parameters
function getInitialData(): DatabaseContent {
  const adminHash = hashPassword('12345');
  const userHash = hashPassword('12345');

  const users: (User & { passwordHash: string })[] = [
    {
      id: 'usr-001',
      email: 'tarikndc@gmail.com',
      name: 'Tarik Aziz',
      role: 'admin',
      department: 'IT',
      status: 'active',
      phone: '8801732097428',
      passwordHash: adminHash,
    },
    {
      id: 'usr-002',
      email: 'admin@company.com',
      name: 'John Doe (Admin)',
      role: 'admin',
      department: 'Admin',
      status: 'active',
      phone: '',
      passwordHash: adminHash,
    },
    {
      id: 'usr-003',
      email: 'skarki@ideglobal.org',
      name: 'Sameer Karki',
      role: 'user',
      department: 'Shared',
      status: 'active',
      phone: '8801329657391',
      passwordHash: userHash,
    },
    {
      id: 'usr-004',
      email: 'sthapa@ideglobal.org',
      name: 'Saroja Thapa',
      role: 'user',
      department: 'HQ',
      status: 'active',
      phone: '8801752579878',
      passwordHash: userHash,
    },
    {
      id: 'usr-005',
      email: 'hkhatoon@ideglobal.org',
      name: 'Halima Khatoon',
      role: 'user',
      department: 'Shared',
      status: 'active',
      phone: '8801713142501',
      passwordHash: userHash,
    },
    {
      id: 'usr-006',
      email: 'siftekhar@ideglobal.org',
      name: 'Mohammad Soeb Iftekhar',
      role: 'user',
      department: 'Shared',
      status: 'active',
      phone: '8801711112634',
      passwordHash: userHash,
    },
    {
      id: 'usr-007',
      email: 'ah.bhuiyan@ideglobal.org',
      name: 'Afzal Hossain Bhuiyan',
      role: 'user',
      department: 'Shared',
      status: 'active',
      phone: '8801791459730',
      passwordHash: userHash,
    },
    {
      id: 'usr-008',
      email: 'taaziz@ideglobal.org',
      name: 'Tarik Aziz (IT)',
      role: 'admin',
      department: 'IT',
      status: 'active',
      phone: '8801732097428',
      passwordHash: adminHash,
    },
    {
      id: 'usr-009',
      email: 'tyasmin@ideglobal.org',
      name: 'Tinni Yasmin',
      role: 'user',
      department: 'HR',
      status: 'active',
      phone: '01723355099',
      passwordHash: userHash,
    },
    {
      id: 'usr-010',
      email: 'sonia.aktar@ideglobal.org',
      name: 'Sonia Aktar',
      role: 'user',
      department: 'HR',
      status: 'active',
      phone: '01915277522',
      passwordHash: userHash,
    },
    {
      id: 'usr-011',
      email: 'ahuque@ideglobal.org',
      name: 'Abid ul Huque',
      role: 'user',
      department: 'MERL',
      status: 'active',
      phone: '01931402529',
      passwordHash: userHash,
    },
    {
      id: 'usr-012',
      email: 'shchowdhury@ideglobal.org',
      name: 'Sara Hanan Chowdhury',
      role: 'user',
      department: 'MERL',
      status: 'active',
      phone: '1742607351',
      passwordHash: userHash,
    },
    {
      id: 'usr-013',
      email: 'bijan.barua@ideglobal.org',
      name: 'Bijan Barua',
      role: 'user',
      department: 'Finance',
      status: 'active',
      phone: '8801711404292',
      passwordHash: userHash,
    },
    {
      id: 'usr-014',
      email: 'shah.alam@ideglobal.org',
      name: 'Shah Alam Patwary',
      role: 'user',
      department: 'Finance',
      status: 'active',
      phone: '1814793277',
      passwordHash: userHash,
    },
    {
      id: 'usr-015',
      email: 'maksuda.khatun@ideglobal.org',
      name: 'Maksuda Khatoon',
      role: 'user',
      department: 'Finance',
      status: 'active',
      phone: '1726893199',
      passwordHash: userHash,
    },
    {
      id: 'usr-016',
      email: 'chandan.kanti@ideglobal.org',
      name: 'Chandan Kanti Nath',
      role: 'user',
      department: 'Finance',
      status: 'active',
      phone: '8801919439082',
      passwordHash: userHash,
    },
    {
      id: 'usr-017',
      email: 'shakhawat.hossain@ideglobal.org',
      name: 'Shakhawat Hossain',
      role: 'user',
      department: 'Finance',
      status: 'active',
      phone: '8801902363664',
      passwordHash: userHash,
    },
    {
      id: 'usr-018',
      email: 'mozahidul.islam@ideglobal.org',
      name: 'Mozahidul Islam',
      role: 'user',
      department: 'Finance',
      status: 'active',
      phone: '8801712934424',
      passwordHash: userHash,
    },
    {
      id: 'usr-019',
      email: 'pdas@ideglobal.org',
      name: 'Prasanta Das',
      role: 'user',
      department: 'Finance',
      status: 'active',
      phone: '8801672082205',
      passwordHash: userHash,
    },
    {
      id: 'usr-020',
      email: 'aalom@ideglobal.org',
      name: 'Ariful Alam',
      role: 'user',
      department: 'Finance',
      status: 'active',
      phone: '8801712089248',
      passwordHash: userHash,
    },
    {
      id: 'usr-021',
      email: 'fchowdhury@ideglobal.org',
      name: 'Farzana Chowdhury',
      role: 'admin',
      department: 'Admin',
      status: 'active',
      phone: '8801717630327',
      passwordHash: adminHash,
    },
    {
      id: 'usr-022',
      email: 'aamansur@ideglobal.org',
      name: 'Abdullah Al Mansur',
      role: 'admin',
      department: 'Admin',
      status: 'active',
      phone: '8801407129009',
      passwordHash: adminHash,
    },
    {
      id: 'usr-023',
      email: 'ashraful.islam@ideglobal.org',
      name: 'Md. Ashraful Islam',
      role: 'user',
      department: 'Procurement',
      status: 'active',
      phone: '01716328454',
      passwordHash: userHash,
    },
    {
      id: 'usr-024',
      email: 'shossain@ideglobal.org',
      name: 'Mohammad Sazzad Hossain',
      role: 'user',
      department: 'Procurement',
      status: 'active',
      phone: '01684-481190',
      passwordHash: userHash,
    },
    {
      id: 'usr-025',
      email: 'atalukder@ideglobal.org',
      name: 'Arifur Rahman Talukder',
      role: 'user',
      department: 'CCSU',
      status: 'active',
      phone: '8801701207783',
      passwordHash: userHash,
    },
    {
      id: 'usr-026',
      email: 'nhuda@ideglobal.org',
      name: 'Nazmul Huda',
      role: 'user',
      department: 'CCSU',
      status: 'active',
      phone: '01712 370250',
      passwordHash: userHash,
    },
    {
      id: 'usr-027',
      email: 'shahnaz.rafia@ideglobal.org',
      name: 'Shahnaz Rafia',
      role: 'user',
      department: 'TLTN',
      status: 'active',
      phone: '01915631114',
      passwordHash: userHash,
    },
    {
      id: 'usr-028',
      email: 'rmuhaymin@ideglobal.org',
      name: 'Rayed Md Muhaymin Hasan',
      role: 'user',
      department: 'CCSU',
      status: 'active',
      phone: '01714 680629',
      passwordHash: userHash,
    },
    {
      id: 'usr-029',
      email: 'mkabir@ideglobal.org',
      name: 'Mayaz Kabir',
      role: 'user',
      department: 'Oporajita',
      status: 'active',
      phone: '01673370465',
      passwordHash: userHash,
    },
    {
      id: 'usr-030',
      email: 'amaisha@ideglobal.org',
      name: 'Maisha Ahmed',
      role: 'user',
      department: 'Oporajita',
      status: 'active',
      phone: '1730263148',
      passwordHash: userHash,
    },
    {
      id: 'usr-031',
      email: 'ssharmin@ideglobal.org',
      name: 'Shahana Sharmin',
      role: 'user',
      department: 'B4CA',
      status: 'active',
      phone: '018 4215 5776',
      passwordHash: userHash,
    },
    {
      id: 'usr-032',
      email: 'pdatta@ideglobal.org',
      name: 'Paromita Datta',
      role: 'user',
      department: 'B4CA',
      status: 'active',
      phone: '1559686429',
      passwordHash: userHash,
    },
    {
      id: 'usr-033',
      email: 'sutapa.biswas@ideglobal.org',
      name: 'Sutapa Biswas',
      role: 'user',
      department: 'B4CA',
      status: 'active',
      phone: '0 1733 718296',
      passwordHash: userHash,
    },
    {
      id: 'usr-034',
      email: 'zislam@ideglobal.org',
      name: 'Md. Zaheedul Islam Chowdhury',
      role: 'user',
      department: 'Nabapallab',
      status: 'active',
      phone: '01725988758',
      passwordHash: userHash,
    },
    {
      id: 'usr-035',
      email: 'asaduzzaman.mohammad@ideglobal.org',
      name: 'Mohammad Asaduzzaman',
      role: 'user',
      department: 'Nabapallab',
      status: 'active',
      phone: '1712668950',
      passwordHash: userHash,
    },
    {
      id: 'usr-036',
      email: 'mahmud.kali@ideglobal.org',
      name: 'Mahmud Kali',
      role: 'user',
      department: 'Nabapallab',
      status: 'active',
      phone: '1717503102',
      passwordHash: userHash,
    },
    {
      id: 'usr-037',
      email: 'mzakaria@ideglobal.org',
      name: 'Dr. Md. Zakaria',
      role: 'user',
      department: 'Nabapallab',
      status: 'active',
      phone: '01811-797918',
      passwordHash: userHash,
    },
    {
      id: 'usr-038',
      email: 'aislam@ideglobal.org',
      name: 'Ariful Islam',
      role: 'user',
      department: 'TLTN',
      status: 'active',
      phone: '1740828097',
      passwordHash: userHash,
    },
    {
      id: 'usr-039',
      email: 'sarzuman@ideglobal.org',
      name: 'Shaima Arzuman Shahin',
      role: 'user',
      department: 'TLTN',
      status: 'active',
      phone: '1834422808',
      passwordHash: userHash,
    },
    {
      id: 'usr-040',
      email: 'asha.islam@ideglobal.org',
      name: 'Afsana Islam Asha',
      role: 'user',
      department: 'TLTN',
      status: 'active',
      phone: '1738645216',
      passwordHash: userHash,
    },
    {
      id: 'usr-041',
      email: 'alom.ashraful@ideglobal.org',
      name: 'Ashraful Alom',
      role: 'user',
      department: 'TLTN',
      status: 'active',
      phone: '1738504447',
      passwordHash: userHash,
    },
    {
      id: 'usr-042',
      email: 'mdas@ideglobal.org',
      name: 'Poresh Moni Das',
      role: 'user',
      department: 'TLTN',
      status: 'active',
      phone: '8801851525254',
      passwordHash: userHash,
    },
    {
      id: 'usr-043',
      email: 'h.ali@ideglobal.org',
      name: 'Hannan Ali',
      role: 'user',
      department: 'TLTN',
      status: 'active',
      phone: '8801772724719',
      passwordHash: userHash,
    },
    {
      id: 'usr-044',
      email: 'rshant@ideglobal.org',
      name: 'Reza E Rabbi Shant',
      role: 'user',
      department: 'MAIN',
      status: 'active',
      phone: '',
      passwordHash: userHash,
    },
    {
      id: 'usr-045',
      email: 'mschowdhury@ideglobal.org',
      name: 'Maher Chowdhury',
      role: 'user',
      department: 'Shared',
      status: 'active',
      phone: '8801720216970',
      passwordHash: userHash,
    },
    {
      id: 'usr-046',
      email: 'psaha@ideglobal.org',
      name: 'Prianka Rani Saha',
      role: 'user',
      department: 'Shared',
      status: 'active',
      phone: '8801880899783',
      passwordHash: userHash,
    },
    {
      id: 'usr-047',
      email: 'aslam@ideglobal.org',
      name: 'Md. Aslam',
      role: 'user',
      department: 'Admin',
      status: 'active',
      phone: '8801715788715',
      passwordHash: userHash,
    },
    {
      id: 'usr-048',
      email: 'rtipu@ideglobal.org',
      name: 'Ruhul Amin',
      role: 'user',
      department: 'Admin',
      status: 'active',
      phone: '8801724703943',
      passwordHash: userHash,
    },
    {
      id: 'usr-049',
      email: 'smanda@ideglobal.org',
      name: 'Sonica Manda',
      role: 'user',
      department: 'Admin',
      status: 'active',
      phone: '1985143790',
      passwordHash: userHash,
    },
    {
      id: 'usr-050',
      email: 'raminur@ideglobal.org',
      name: 'Aminur Rahman',
      role: 'user',
      department: 'Admin',
      status: 'active',
      phone: '8801782884262',
      passwordHash: userHash,
    },
    {
      id: 'usr-051',
      email: 'msislam@ideglobal.org',
      name: 'Shahidul Islam (Jr)',
      role: 'user',
      department: 'Admin',
      status: 'active',
      phone: '1790346181',
      passwordHash: userHash,
    },
    {
      id: 'usr-052',
      email: 'sislam@ideglobal.org',
      name: 'Shohidul Islam ( Sr)',
      role: 'user',
      department: 'Admin',
      status: 'active',
      phone: '8801712074037',
      passwordHash: userHash,
    },
    {
      id: 'usr-053',
      email: 'emis@ideglobal.org',
      name: 'Eltut Mish',
      role: 'user',
      department: 'Admin',
      status: 'active',
      phone: '1988162546',
      passwordHash: userHash,
    },
    {
      id: 'usr-054',
      email: 'proy@ideglobal.org',
      name: 'Prokash Chandra',
      role: 'user',
      department: 'Admin',
      status: 'active',
      phone: '',
      passwordHash: userHash,
    },
    {
      id: 'usr-055',
      email: 'ashrafuzzaman@ideglobal.org',
      name: 'Ashrafuzzaman',
      role: 'user',
      department: 'Admin',
      status: 'active',
      phone: '1718025526',
      passwordHash: userHash,
    },
  ];

  const departments: Department[] = [
    { id: 'dept-001', name: 'Shared' },
    { id: 'dept-002', name: 'HQ' },
    { id: 'dept-003', name: 'IT' },
    { id: 'dept-004', name: 'HR' },
    { id: 'dept-005', name: 'MERL' },
    { id: 'dept-006', name: 'Finance' },
    { id: 'dept-007', name: 'Admin' },
    { id: 'dept-008', name: 'Procurement' },
    { id: 'dept-009', name: 'CCSU' },
    { id: 'dept-010', name: 'TLTN' },
    { id: 'dept-011', name: 'Oporajita' },
    { id: 'dept-012', name: 'B4CA' },
    { id: 'dept-013', name: 'Nabapallab' },
    { id: 'dept-014', name: 'MAIN' },
  ];

  const inventoryItems: InventoryItem[] = [
    { id: 'STN-001', code: 'STN-001', name: 'Ball Pen (Matador i-teen)', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Ball Pen (Matador i-teen)', status: 'active', price: 15 },
    { id: 'STN-002', code: 'STN-002', name: 'Binder Clip (Diamond brand, Size: 1", 1.5")', category: 'Filing & Storage', unit: 'Box', currentStock: 20, minStock: 10, description: 'Binder Clip (Diamond brand, Size: 1", 1.5")', status: 'active', price: 15 },
    { id: 'STN-003', code: 'STN-003', name: 'Double Side Tape (Hunter)', category: 'Writing & Stationery', unit: 'Roll', currentStock: 20, minStock: 10, description: 'Double Side Tape (Hunter)', status: 'active', price: 15 },
    { id: 'STN-004', code: 'STN-004', name: 'Double Sided Foam Tape (King Lion)', category: 'Writing & Stationery', unit: 'Roll', currentStock: 20, minStock: 10, description: 'Double Sided Foam Tape (King Lion)', status: 'active', price: 15 },
    { id: 'STN-005', code: 'STN-005', name: 'Calculator (CASIO, MJ-120D plus, Original)', category: 'Office Equipment', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Calculator (CASIO, MJ-120D plus, Original)', status: 'active', price: 15 },
    { id: 'STN-006', code: 'STN-006', name: 'CD (Writable Verbatim)', category: 'Electrical & Electronics', unit: 'Piece', currentStock: 20, minStock: 10, description: 'CD (Writable Verbatim)', status: 'active', price: 15 },
    { id: 'STN-007', code: 'STN-007', name: 'Cutter Knife (Deli No. 2031)', category: 'Office Equipment', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Cutter Knife (Deli No. 2031)', status: 'active', price: 15 },
    { id: 'STN-008', code: 'STN-008', name: 'DVD (Writable Verbatim 4.7 GB)', category: 'Electrical & Electronics', unit: 'Piece', currentStock: 20, minStock: 10, description: 'DVD (Writable Verbatim 4.7 GB)', status: 'active', price: 15 },
    { id: 'STN-009', code: 'STN-009', name: 'Eraser (Staedtler Rasoplast Eraser)', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Eraser (Staedtler Rasoplast Eraser)', status: 'active', price: 15 },
    { id: 'STN-010', code: 'STN-010', name: 'File Divider (Made by board paper 10 sheets per set, A4 size)', category: 'Filing & Storage', unit: 'Set', currentStock: 20, minStock: 10, description: 'File Divider (Made by board paper 10 sheets per set, A4 size)', status: 'active', price: 15 },
    { id: 'STN-011', code: 'STN-011', name: 'Flip Chart Pad (50 sheet per pad)', category: 'Paper & Printing', unit: 'Pad', currentStock: 20, minStock: 10, description: 'Flip Chart Pad (50 sheet per pad)', status: 'active', price: 15 },
    { id: 'STN-012', code: 'STN-012', name: 'Glue Stick (fevi stik super, 22gms)', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Glue Stick (fevi stik super, 22gms)', status: 'active', price: 15 },
    { id: 'STN-013', code: 'STN-013', name: 'Highlighter (Staedtler TOPSTAR 364), Different colors', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Highlighter (Staedtler TOPSTAR 364), Different colors', status: 'active', price: 15 },
    { id: 'STN-014', code: 'STN-014', name: 'Index File (Hua Jie No. H205F, 3" Two ring)', category: 'Filing & Storage', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Index File (Hua Jie No. H205F, 3" Two ring)', status: 'active', price: 15 },
    { id: 'STN-015', code: 'STN-015', name: 'James Clips (deli, Model: 0031)', category: 'Writing & Stationery', unit: 'Box', currentStock: 20, minStock: 10, description: 'James Clips (deli, Model: 0031)', status: 'active', price: 15 },
    { id: 'STN-016', code: 'STN-016', name: 'L-Shape Transparent Folder', category: 'Filing & Storage', unit: 'Piece', currentStock: 20, minStock: 10, description: 'L-Shape Transparent Folder', status: 'active', price: 15 },
    { id: 'STN-017', code: 'STN-017', name: 'Hit Cockroaches Killing Spray', category: 'Toiletries & Hygiene', unit: 'Can', currentStock: 20, minStock: 10, description: 'Hit Cockroaches Killing Spray', status: 'active', price: 15 },
    { id: 'STN-018', code: 'STN-018', name: 'Masking Tape - 2"x 60 yds', category: 'Writing & Stationery', unit: 'Roll', currentStock: 20, minStock: 10, description: 'Masking Tape - 2"x 60 yds', status: 'active', price: 15 },
    { id: 'STN-019', code: 'STN-019', name: 'Permanent Marker pen', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Permanent Marker pen', status: 'active', price: 15 },
    { id: 'STN-020', code: 'STN-020', name: 'White Board Marker pen', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'White Board Marker pen', status: 'active', price: 15 },
    { id: 'STN-021', code: 'STN-021', name: 'Note Pad (iDE branded)', category: 'Paper & Printing', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Note Pad (iDE branded)', status: 'active', price: 15 },
    { id: 'STN-022', code: 'STN-022', name: 'Name Badge', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Name Badge', status: 'active', price: 15 },
    { id: 'STN-023', code: 'STN-023', name: 'Office File Heavy with Clip or Tube Clips', category: 'Filing & Storage', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Office File Heavy with Clip or Tube Clips', status: 'active', price: 15 },
    { id: 'STN-024', code: 'STN-024', name: 'Offset Paper (A4 size, 80 Gms, Double A, Thailand)', category: 'Paper & Printing', unit: 'Ream', currentStock: 20, minStock: 10, description: 'Offset Paper (A4 size, 80 Gms, Double A, Thailand)', status: 'active', price: 15 },
    { id: 'STN-025', code: 'STN-025', name: 'Offset Paper (Legal size, 80 Gms, Double A, Thailand)', category: 'Paper & Printing', unit: 'Ream', currentStock: 20, minStock: 10, description: 'Offset Paper (Legal size, 80 Gms, Double A, Thailand)', status: 'active', price: 15 },
    { id: 'STN-026', code: 'STN-026', name: 'Offset Paper (Sinar, 80 GMS, A4 size, Orange color)', category: 'Paper & Printing', unit: 'Ream', currentStock: 20, minStock: 10, description: 'Offset Paper (Sinar, 80 GMS, A4 size, Orange color)', status: 'active', price: 15 },
    { id: 'STN-027', code: 'STN-027', name: 'Offset Paper (Sinar, 80 GMS, A4 size, Green color)', category: 'Paper & Printing', unit: 'Ream', currentStock: 20, minStock: 10, description: 'Offset Paper (Sinar, 80 GMS, A4 size, Green color)', status: 'active', price: 15 },
    { id: 'STN-028', code: 'STN-028', name: 'Paper Punch Machine, Kangaro, DP-280', category: 'Office Equipment', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Paper Punch Machine, Kangaro, DP-280', status: 'active', price: 15 },
    { id: 'STN-029', code: 'STN-029', name: 'Pen Pot (Deli, No. 909)', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Pen Pot (Deli, No. 909)', status: 'active', price: 15 },
    { id: 'STN-030', code: 'STN-030', name: 'Pencil HB (Faber Castel)', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Pencil HB (Faber Castel)', status: 'active', price: 15 },
    { id: 'STN-031', code: 'STN-031', name: 'Pencil Sharpener', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Pencil Sharpener', status: 'active', price: 15 },
    { id: 'STN-032', code: 'STN-032', name: 'Pin Remover, Kangaro, SR-45T', category: 'Office Equipment', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Pin Remover, Kangaro, SR-45T', status: 'active', price: 15 },
    { id: 'STN-033', code: 'STN-033', name: 'Report Cover (Bili, A320, A4 Size)', category: 'Filing & Storage', unit: 'Pack of 10', currentStock: 20, minStock: 10, description: 'Report Cover (Bili, A320, A4 Size)', status: 'active', price: 15 },
    { id: 'STN-034', code: 'STN-034', name: 'Ring File (HUA JIE, No. H2005F 1.5", Two ring)', category: 'Filing & Storage', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Ring File (HUA JIE, No. H2005F 1.5", Two ring)', status: 'active', price: 15 },
    { id: 'STN-035', code: 'STN-035', name: 'Sticky Note (Jinxin 3"x3" size), Different colors', category: 'Writing & Stationery', unit: 'Pack', currentStock: 20, minStock: 10, description: 'Sticky Note (Jinxin 3"x3" size), Different colors', status: 'active', price: 15 },
    { id: 'STN-036', code: 'STN-036', name: 'Sticky Note (WLT-8895, 5 piece slim size sticky note in a pack)', category: 'Writing & Stationery', unit: 'Pack', currentStock: 20, minStock: 10, description: 'Sticky Note (WLT-8895, 5 piece slim size sticky note in a pack)', status: 'active', price: 15 },
    { id: 'STN-037', code: 'STN-037', name: 'Scotch Tape (MIL-SPEC, 18 mm X 27 m), transparent tape', category: 'Writing & Stationery', unit: 'Roll', currentStock: 20, minStock: 10, description: 'Scotch Tape (MIL-SPEC, 18 mm X 27 m), transparent tape', status: 'active', price: 15 },
    { id: 'STN-038', code: 'STN-038', name: 'Scotch Tape Holder (Deli, No. 808)', category: 'Writing & Stationery', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Scotch Tape Holder (Deli, No. 808)', status: 'active', price: 15 },
    { id: 'STN-039', code: 'STN-039', name: 'Sheet protector (A4 size, Transparent)', category: 'Filing & Storage', unit: 'Pack of 100', currentStock: 20, minStock: 10, description: 'Sheet protector (A4 size, Transparent)', status: 'active', price: 15 },
    { id: 'STN-040', code: 'STN-040', name: 'Spiral Sheet, Transparent', category: 'Filing & Storage', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Spiral Sheet, Transparent', status: 'active', price: 15 },
    { id: 'STN-041', code: 'STN-041', name: 'Spiral Binding "O" Ring (size as per sample)', category: 'Filing & Storage', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Spiral Binding "O" Ring (size as per sample)', status: 'active', price: 15 },
    { id: 'STN-042', code: 'STN-042', name: 'Stapler Machine (Kangaro, HD-45) Medium', category: 'Office Equipment', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Stapler Machine (Kangaro, HD-45) Medium', status: 'active', price: 15 },
    { id: 'STN-043', code: 'STN-043', name: 'Stapler Pin (Kangaro No. 384556, size: 24/6)', category: 'Office Equipment', unit: 'Box', currentStock: 20, minStock: 10, description: 'Stapler Pin (Kangaro No. 384556, size: 24/6)', status: 'active', price: 15 },
    { id: 'STN-044', code: 'STN-044', name: 'Scissor (Deli No. 6010)', category: 'Office Equipment', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Scissor (Deli No. 6010)', status: 'active', price: 15 },
    { id: 'STN-045', code: 'STN-045', name: 'Thermal paper roll (ABBAB, 1/2 X 216 X 30 size)', category: 'Paper & Printing', unit: 'Roll', currentStock: 20, minStock: 10, description: 'Thermal paper roll (ABBAB, 1/2 X 216 X 30 size)', status: 'active', price: 15 },
    { id: 'STN-046', code: 'STN-046', name: 'VIPP Card (Green, Pink, Yellow colors, 8"x4" Size)', category: 'Paper & Printing', unit: 'Pack', currentStock: 20, minStock: 10, description: 'VIPP Card (Green, Pink, Yellow colors, 8"x4" Size)', status: 'active', price: 15 },
    { id: 'STN-047', code: 'STN-047', name: 'Photocopier toner (CANON, NPG-51)', category: 'Toners & Cartridges', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Photocopier toner (CANON, NPG-51)', status: 'active', price: 15 },
    { id: 'STN-048', code: 'STN-048', name: 'Photocopier toner Toshiba T-2507c', category: 'Toners & Cartridges', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Photocopier toner Toshiba T-2507c', status: 'active', price: 15 },
    { id: 'STN-049', code: 'STN-049', name: 'Toner HP 26A (Original)', category: 'Toners & Cartridges', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Toner HP 26A (Original)', status: 'active', price: 15 },
    { id: 'STN-050', code: 'STN-050', name: 'Toner HP 80A (Original)', category: 'Toners & Cartridges', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Toner HP 80A (Original)', status: 'active', price: 15 },
    { id: 'STN-051', code: 'STN-051', name: 'Toner HP LaserJet 410A (Color Toner)', category: 'Toners & Cartridges', unit: 'Set of 4', currentStock: 20, minStock: 10, description: 'Toner HP LaserJet 410A (Color Toner)', status: 'active', price: 15 },
    { id: 'STN-052', code: 'STN-052', name: 'Air Freshener (Fay, 300ml spray bottle, Jasmine Flavor)', category: 'Toiletries & Hygiene', unit: 'Bottle', currentStock: 20, minStock: 10, description: 'Air Freshener (Fay, 300ml spray bottle, Jasmine Flavor)', status: 'active', price: 15 },
    { id: 'STN-053', code: 'STN-053', name: 'Aerosol (ACI, 475 ml spray bottle)', category: 'Toiletries & Hygiene', unit: 'Can', currentStock: 20, minStock: 10, description: 'Aerosol (ACI, 475 ml spray bottle)', status: 'active', price: 15 },
    { id: 'STN-054', code: 'STN-054', name: 'Coffee (Nescafe Classic 200 Grms glass Jar)', category: 'Food & Beverages', unit: 'Jar', currentStock: 20, minStock: 10, description: 'Coffee (Nescafe Classic 200 Grms glass Jar)', status: 'active', price: 15 },
    { id: 'STN-055', code: 'STN-055', name: 'Coffee Lavazza Rossa/ North End/ Illy (250Grms Pack)', category: 'Food & Beverages', unit: 'Pack', currentStock: 20, minStock: 10, description: 'Coffee Lavazza Rossa/ North End/ Illy (250Grms Pack)', status: 'active', price: 15 },
    { id: 'STN-056', code: 'STN-056', name: 'Facial Tissue, Bashundhara, 300 pieces (150 pcs X 2 ply)', category: 'Food & Beverages', unit: 'Box', currentStock: 20, minStock: 10, description: 'Facial Tissue, Bashundhara, 300 pieces (150 pcs X 2 ply)', status: 'active', price: 15 },
    { id: 'STN-057', code: 'STN-057', name: 'Harpic (750 grms bottle)', category: 'Toiletries & Hygiene', unit: 'Bottle', currentStock: 20, minStock: 10, description: 'Harpic (750 grms bottle)', status: 'active', price: 15 },
    { id: 'STN-058', code: 'STN-058', name: 'Liquid Soap (Lifebuoy Refill Pack)', category: 'Toiletries & Hygiene', unit: 'Pack', currentStock: 20, minStock: 10, description: 'Liquid Soap (Lifebuoy Refill Pack)', status: 'active', price: 15 },
    { id: 'STN-059', code: 'STN-059', name: 'Milk Powder (Diploma 500 Grms Poly Packet)', category: 'Food & Beverages', unit: 'Packet', currentStock: 20, minStock: 10, description: 'Milk Powder (Diploma 500 Grms Poly Packet)', status: 'active', price: 15 },
    { id: 'STN-060', code: 'STN-060', name: 'Rok (Floor Cleaner, 900 ML bottle, Pink color)', category: 'Toiletries & Hygiene', unit: 'Bottle', currentStock: 20, minStock: 10, description: 'Rok (Floor Cleaner, 900 ML bottle, Pink color)', status: 'active', price: 15 },
    { id: 'STN-061', code: 'STN-061', name: 'Sugar (1KG Packet, Teer/Pusti/ACI/Pran)', category: 'Food & Beverages', unit: 'Packet', currentStock: 20, minStock: 10, description: 'Sugar (1KG Packet, Teer/Pusti/ACI/Pran)', status: 'active', price: 15 },
    { id: 'STN-062', code: 'STN-062', name: 'Soap (Keya detergent bar)', category: 'Toiletries & Hygiene', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Soap (Keya detergent bar)', status: 'active', price: 15 },
    { id: 'STN-063', code: 'STN-063', name: 'Tea Bag (Ispahani Mirzapore) double chamber tea bags', category: 'Food & Beverages', unit: 'Box of 50', currentStock: 20, minStock: 10, description: 'Tea Bag (Ispahani Mirzapore) double chamber tea bags', status: 'active', price: 15 },
    { id: 'STN-064', code: 'STN-064', name: 'Toilet Tissue (Bashundhara)', category: 'Food & Beverages', unit: 'Roll', currentStock: 20, minStock: 10, description: 'Toilet Tissue (Bashundhara)', status: 'active', price: 15 },
    { id: 'STN-065', code: 'STN-065', name: 'Vim Bar/Liquide (250 grms Bar)', category: 'Toiletries & Hygiene', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Vim Bar/Liquide (250 grms Bar)', status: 'active', price: 15 },
    { id: 'STN-066', code: 'STN-066', name: 'Battery (Duracell alkaline, AA size)', category: 'Electrical & Electronics', unit: 'Pack of 4', currentStock: 20, minStock: 10, description: 'Battery (Duracell alkaline, AA size)', status: 'active', price: 15 },
    { id: 'STN-067', code: 'STN-067', name: 'Battery (Duracell alkaline, AAA size)', category: 'Electrical & Electronics', unit: 'Pack of 4', currentStock: 20, minStock: 10, description: 'Battery (Duracell alkaline, AAA size)', status: 'active', price: 15 },
    { id: 'STN-068', code: 'STN-068', name: 'LED bulb, Transtec, Watt: 18, White, Spira Holder', category: 'Electrical & Electronics', unit: 'Piece', currentStock: 20, minStock: 10, description: 'LED bulb, Transtec, Watt: 18, White, Spira Holder', status: 'active', price: 15 },
    { id: 'STN-069', code: 'STN-069', name: 'Multi Extension Cord', category: 'Electrical & Electronics', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Multi Extension Cord', status: 'active', price: 15 },
    { id: 'STN-070', code: 'STN-070', name: 'Commode Shower', category: 'Hardware & Maintenance', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Commode Shower', status: 'active', price: 15 },
    { id: 'STN-071', code: 'STN-071', name: 'Floor Mop, As per sample', category: 'Hardware & Maintenance', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Floor Mop, As per sample', status: 'active', price: 15 },
    { id: 'STN-072', code: 'STN-072', name: 'Gamcha (Cotton, medium size)', category: 'Hardware & Maintenance', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Gamcha (Cotton, medium size)', status: 'active', price: 15 },
    { id: 'STN-073', code: 'STN-073', name: 'Glass Cleaner (Getf1, All Glass Cleaner, Made in Malaysia)', category: 'Toiletries & Hygiene', unit: 'Bottle', currentStock: 20, minStock: 10, description: 'Glass Cleaner (Getf1, All Glass Cleaner, Made in Malaysia)', status: 'active', price: 15 },
    { id: 'STN-074', code: 'STN-074', name: 'Hand Gloves (As per sample)', category: 'Hardware & Maintenance', unit: 'Pair', currentStock: 20, minStock: 10, description: 'Hand Gloves (As per sample)', status: 'active', price: 15 },
    { id: 'STN-075', code: 'STN-075', name: 'Packing Tape (Scotia, 2.5" 300 Yard, Transparent)', category: 'Electrical & Electronics', unit: 'Roll', currentStock: 20, minStock: 10, description: 'Packing Tape (Scotia, 2.5" 300 Yard, Transparent)', status: 'active', price: 15 },
    { id: 'STN-076', code: 'STN-076', name: 'Rexin Tape', category: 'Electrical & Electronics', unit: 'Roll', currentStock: 20, minStock: 10, description: 'Rexin Tape', status: 'active', price: 15 },
    { id: 'STN-077', code: 'STN-077', name: 'Towel (18" X 24", Cotton)', category: 'Hardware & Maintenance', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Towel (18" X 24", Cotton)', status: 'active', price: 15 },
    { id: 'STN-078', code: 'STN-078', name: 'Kitchen Roll Tissue', category: 'Food & Beverages', unit: 'Roll', currentStock: 20, minStock: 10, description: 'Kitchen Roll Tissue', status: 'active', price: 15 },
    { id: 'STN-079', code: 'STN-079', name: 'All Purpose Cleaner', category: 'Toiletries & Hygiene', unit: 'Bottle', currentStock: 20, minStock: 10, description: 'All Purpose Cleaner', status: 'active', price: 15 },
    { id: 'STN-080', code: 'STN-080', name: 'Savlon Spray', category: 'Toiletries & Hygiene', unit: 'Can', currentStock: 20, minStock: 10, description: 'Savlon Spray', status: 'active', price: 15 },
    { id: 'STN-081', code: 'STN-081', name: 'Hand Sanitizer', category: 'Toiletries & Hygiene', unit: 'Bottle', currentStock: 20, minStock: 10, description: 'Hand Sanitizer', status: 'active', price: 15 },
    { id: 'STN-082', code: 'STN-082', name: 'Lifebuoy 10.5 Liters Jar', category: 'Toiletries & Hygiene', unit: 'Jar', currentStock: 20, minStock: 10, description: 'Lifebuoy 10.5 Liters Jar', status: 'active', price: 15 },
    { id: 'STN-083', code: 'STN-083', name: 'Liquid Savlon 1000ml plastic bottle', category: 'Toiletries & Hygiene', unit: 'Bottle', currentStock: 20, minStock: 10, description: 'Liquid Savlon 1000ml plastic bottle', status: 'active', price: 15 },
    { id: 'STN-084', code: 'STN-084', name: 'Sink Cleaner', category: 'Toiletries & Hygiene', unit: 'Bottle', currentStock: 20, minStock: 10, description: 'Sink Cleaner', status: 'active', price: 15 },
    { id: 'STN-085', code: 'STN-085', name: 'HP 76A Toner', category: 'Toners & Cartridges', unit: 'Piece', currentStock: 20, minStock: 10, description: 'HP 76A Toner', status: 'active', price: 15 },
    { id: 'STN-086', code: 'STN-086', name: 'A4 size Yellow color Paper', category: 'Paper & Printing', unit: 'Ream', currentStock: 20, minStock: 10, description: 'A4 size Yellow color Paper', status: 'active', price: 15 },
    { id: 'STN-087', code: 'STN-087', name: 'Toner 87A', category: 'Toners & Cartridges', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Toner 87A', status: 'active', price: 15 },
    { id: 'STN-088', code: 'STN-088', name: 'Toner 2523C', category: 'Toners & Cartridges', unit: 'Piece', currentStock: 20, minStock: 10, description: 'Toner 2523C', status: 'active', price: 15 }
  ];

  const stockTransactions: StockTransaction[] = [
    {
      id: 'TX-001',
      itemCode: 'STN-001',
      type: 'IN',
      quantity: 20,
      reference: 'INITIAL_STOCK',
      date: '2026-05-01T08:00:00Z',
      remarks: 'Opening stock level setup.',
      user: 'admin@company.com',
      prevStock: 0,
      newStock: 20,
    },
    {
      id: 'TX-002',
      itemCode: 'STN-024',
      type: 'IN',
      quantity: 20,
      reference: 'INITIAL_STOCK',
      date: '2026-05-01T08:05:00Z',
      remarks: 'Opening stock level setup.',
      user: 'admin@company.com',
      prevStock: 0,
      newStock: 20,
    }
  ];

  const requisitions: Requisition[] = [
    {
      id: 'REQ-1001',
      userId: 'usr-006',
      userName: 'Sarah Jenkins',
      userDepartment: 'M&E Research',
      date: '2026-05-20T10:30:00Z',
      status: 'issued',
      items: [
        {
          itemCode: 'STN-024',
          itemName: 'Offset Paper (A4 size, 80 Gms, Double A, Thailand)',
          category: 'Paper & Printing',
          unit: 'Ream',
          requestedQty: 5,
          approvedQty: 5,
          issuedQty: 5,
          status: 'approved',
          remarks: 'Approved full count.',
          approvalDate: '2026-05-20T14:00:00Z',
          approvedBy: 'admin@company.com',
        },
        {
          itemCode: 'STN-001',
          itemName: 'Ball Pen (Matador i-teen)',
          category: 'Writing & Stationery',
          unit: 'Piece',
          requestedQty: 2,
          approvedQty: 2,
          issuedQty: 2,
          status: 'approved',
          remarks: 'Approved fully.',
          approvalDate: '2026-05-20T14:00:00Z',
          approvedBy: 'admin@company.com',
        },
      ],
      remarks: 'Issued for end-of-year audit preparations.',
      approvedBy: 'admin@company.com',
      approvalDate: '2026-05-20T14:00:00Z',
    },
    {
      id: 'REQ-1002',
      userId: 'usr-004',
      userName: 'Emily Johnson',
      userDepartment: 'WASH Programs',
      date: '2026-05-21T09:15:00Z',
      status: 'pending',
      items: [
        {
          itemCode: 'STN-042',
          itemName: 'Stapler Machine (Kangaro, HD-45) Medium',
          category: 'Office Equipment',
          unit: 'Piece',
          requestedQty: 1,
          approvedQty: 0,
          issuedQty: 0,
          status: 'pending',
        },
        {
          itemCode: 'STN-021',
          itemName: 'Note Pad (iDE branded)',
          category: 'Paper & Printing',
          unit: 'Piece',
          requestedQty: 2,
          approvedQty: 0,
          issuedQty: 0,
          status: 'pending',
        },
      ],
      remarks: 'New hire desk stationery setup.',
    },
    {
      id: 'REQ-1003',
      userId: 'usr-005',
      userName: 'Alex Carter',
      userDepartment: 'Agriculture & Markets',
      date: '2026-05-25T11:45:00Z',
      status: 'issued',
      items: [
        {
          itemCode: 'STN-001',
          itemName: 'Ball Pen (Matador i-teen)',
          category: 'Writing & Stationery',
          unit: 'Piece',
          requestedQty: 4,
          approvedQty: 2,
          issuedQty: 2,
          status: 'approved',
          remarks: 'Partially approved due to limited central stocks.',
          approvalDate: '2026-05-25T15:20:00Z',
          approvedBy: 'admin@company.com',
        },
      ],
      remarks: 'Sales force expansion stationery kits.',
      approvedBy: 'admin@company.com',
      approvalDate: '2026-05-25T15:20:00Z',
    }
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'LOG-001',
      userId: 'usr-002',
      userName: 'John Doe (Admin)',
      action: 'INIT_DB_SEED',
      dateTime: '2026-05-01T08:00:00Z',
      prevValue: 'None',
      newValue: 'Central Stationeries seeded successfully.',
    },
    {
      id: 'LOG-002',
      userId: 'usr-006',
      userName: 'Sarah Jenkins',
      action: 'USER_LOGIN',
      dateTime: '2026-05-20T10:20:00Z',
      prevValue: '',
      newValue: 'Successful login (Session initiated)',
    },
    {
      id: 'LOG-003',
      userId: 'usr-006',
      userName: 'Sarah Jenkins',
      action: 'REQUISITION_SUBMITTED',
      dateTime: '2026-05-20T10:30:00Z',
      prevValue: 'Draft',
      newValue: 'REQ-1001 containing 2 items submitted.',
    },
    {
      id: 'LOG-004',
      userId: 'usr-002',
      userName: 'John Doe (Admin)',
      action: 'REQUISITION_APPROVED',
      dateTime: '2026-05-20T14:00:00Z',
      prevValue: 'REQ-1001: pending',
      newValue: 'REQ-1001 approved and items issued. Stocks updated accordingly.',
    }
  ];

  const notifications: Notification[] = [
    {
      id: 'NT-001',
      userId: 'usr-006',
      title: 'Requisition Issued',
      message: 'Your stationery request REQ-1001 has been fully approved and issued. Please collect items from the store.',
      date: '2026-05-20T14:00:00Z',
      read: true,
      type: 'both',
    },
    {
      id: 'NT-002',
      userId: 'usr-005',
      title: 'Requisition Excess Quantity Adjustments',
      message: 'Your request REQ-1003 was partially approved. Issued quantity: 20 (requested 40). Remarks: Partially approved due to limited central stocks.',
      date: '2026-05-25T15:20:00Z',
      read: false,
      type: 'both',
    },
    {
      id: 'NT-003',
      userId: 'usr-004',
      title: 'Requisition Rejected',
      message: 'Your request REQ-1004 has been rejected. Remark: Requested quantity exceeds monthly caps.',
      date: '2026-05-29T09:30:00Z',
      read: false,
      type: 'in_app',
    },
    {
      id: 'NT-004',
      userId: 'usr-002',
      title: 'Low Stock Alert',
      message: 'Rexel Heavy Duty Stapler (DSK-001) stock levels have dropped to 4 units (minimum safety stock is 5). Please order reinforcements.',
      date: '2026-05-21T09:30:00Z',
      read: false,
      type: 'in_app',
    },
  ];

  const vehicles: Vehicle[] = [
    {
      id: "iDE-PRO-EKN-DHK-VHE-13-02",
      assetGroup: "Vehicle",
      details: "CAR SEDAN TOYOTA M CROP-Dhaka-Metro-GA-35-5474",
      seatingCapacity: 5,
      status: "available"
    },
    {
      id: "iDE-PRO-EKN-DHK-VHE-13-01",
      assetGroup: "Vehicle",
      details: "Mitsubishi PAJERO SPORTS; Dhaka Metro 13- 8116",
      seatingCapacity: 7,
      status: "available"
    },
    {
      id: "iDE-GEN-DHK-VEHICLE-23-02",
      assetGroup: "Vehicle",
      details: "Toyota Hiace (56-6840)",
      seatingCapacity: 12,
      status: "available"
    },
    {
      id: "iDE-GEN-DHK-VEHICLE-23-01",
      assetGroup: "Vehicle",
      details: "Toyota Noah (56-6832)",
      seatingCapacity: 8,
      status: "available"
    },
    {
      id: "iDE/SDC-DHA-CAR-13-02",
      assetGroup: "Vehicle",
      details: "Toyota Axio Car (35-2708)",
      seatingCapacity: 5,
      status: "available"
    },
    {
      id: "iDE/GEN-DHK-JEEP-19-01",
      assetGroup: "Vehicle",
      details: "Toyota Rav4 Hybrd 2.5 LAWD, Dhaka Metro-Gha-18-3863",
      seatingCapacity: 5,
      status: "available"
    }
  ];

  const vehicleBookings: VehicleBooking[] = [];

  const categories = [
    'Writing & Stationery',
    'Writing & Stationery (Branded)',
    'Filing & Storage',
    'Office Equipment',
    'Electrical & Electronics',
    'Paper & Printing',
    'Toiletries & Hygiene',
    'Food & Beverages',
    'Toners & Cartridges',
    'Hardware & Maintenance'
  ];

  return {
    users,
    departments,
    inventoryItems,
    stockTransactions,
    requisitions,
    auditLogs,
    notifications,
    vehicles,
    vehicleBookings,
    travelTickets: [],
    categories,
  };
}

// Low-level DB access functions
export class DB {
  private static content: DatabaseContent | null = null;

  public static load(): DatabaseContent {
    if (this.content) {
      return this.content;
    }

    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        this.content = JSON.parse(raw);
        if (!this.content!.vehicles || this.content!.vehicles.length === 0) {
          this.content!.vehicles = [
            {
              id: "iDE-PRO-EKN-DHK-VHE-13-02",
              assetGroup: "Vehicle",
              details: "CAR SEDAN TOYOTA M CROP-Dhaka-Metro-GA-35-5474",
              seatingCapacity: 5,
              status: "available"
            },
            {
              id: "iDE-PRO-EKN-DHK-VHE-13-01",
              assetGroup: "Vehicle",
              details: "Mitsubishi PAJERO SPORTS; Dhaka Metro 13- 8116",
              seatingCapacity: 7,
              status: "available"
            },
            {
              id: "iDE-GEN-DHK-VEHICLE-23-02",
              assetGroup: "Vehicle",
              details: "Toyota Hiace (56-6840)",
              seatingCapacity: 12,
              status: "available"
            },
            {
              id: "iDE-GEN-DHK-VEHICLE-23-01",
              assetGroup: "Vehicle",
              details: "Toyota Noah (56-6832)",
              seatingCapacity: 8,
              status: "available"
            },
            {
              id: "iDE/SDC-DHA-CAR-13-02",
              assetGroup: "Vehicle",
              details: "Toyota Axio Car (35-2708)",
              seatingCapacity: 5,
              status: "available"
            },
            {
              id: "iDE/GEN-DHK-JEEP-19-01",
              assetGroup: "Vehicle",
              details: "Toyota Rav4 Hybrd 2.5 LAWD, Dhaka Metro-Gha-18-3863",
              seatingCapacity: 5,
              status: "available"
            }
          ];
          this.save();
        }
        if (!this.content!.vehicleBookings) {
          this.content!.vehicleBookings = [];
          this.save();
        }
        if (!this.content!.travelTickets) {
          this.content!.travelTickets = [];
          this.save();
        }
        if (!this.content!.categories) {
          const defaultCategories = [
            'Writing & Stationery',
            'Filing & Storage',
            'Office Equipment',
            'Electrical & Electronics',
            'Paper & Printing',
            'Toiletries & Hygiene',
            'Food & Beverages',
            'Toners & Cartridges',
            'Hardware & Maintenance'
          ];
          const uniqueExisting = Array.from(new Set(this.content!.inventoryItems.map(item => item.category).filter(Boolean)));
          this.content!.categories = uniqueExisting.length > 0 ? uniqueExisting : defaultCategories;
          this.save();
        }
        return this.content!;
      }
    } catch (e) {
      console.error('Error loading database file:', e);
    }

    // Initialize with seeded values
    const seeded = getInitialData();
    this.saveData(seeded);
    this.content = seeded;
    return this.content;
  }

  public static save(): void {
    if (this.content) {
      this.saveData(this.content);
    }
  }

  private static saveData(data: DatabaseContent): void {
    try {
      ensureDirectoryExistence(DB_FILE);
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (e) {
      console.error('Error writing database to disk:', e);
    }
  }

  public static restoreBackup(data: any): boolean {
    if (!data || typeof data !== 'object') return false;
    if (!Array.isArray(data.users) || !Array.isArray(data.departments) || !Array.isArray(data.inventoryItems)) {
      return false;
    }
    this.content = data;
    this.save();
    return true;
  }

  // Helpers
  public static getUsers() {
    return this.load().users;
  }

  public static getDepartments() {
    return this.load().departments;
  }

  public static getInventoryItems() {
    return this.load().inventoryItems;
  }

  public static getStockTransactions() {
    return this.load().stockTransactions;
  }

  public static getRequisitions() {
    return this.load().requisitions;
  }

  public static getAuditLogs() {
    return this.load().auditLogs;
  }

  public static getNotifications() {
    return this.load().notifications;
  }

  public static getCategories(): string[] {
    const data = this.load();
    if (!data.categories) {
      data.categories = Array.from(new Set(data.inventoryItems.map(item => item.category).filter(Boolean)));
      this.save();
    }
    return data.categories;
  }

  public static addCategory(category: string): boolean {
    const data = this.load();
    if (!data.categories) {
      data.categories = [];
    }
    const cleanCategory = category.trim();
    if (!cleanCategory) return false;
    if (data.categories.some(c => c.toLowerCase() === cleanCategory.toLowerCase())) {
      return false; // already exists
    }
    data.categories.push(cleanCategory);
    this.save();
    return true;
  }

  public static updateCategory(oldName: string, newName: string): boolean {
    const data = this.load();
    if (!data.categories) {
      data.categories = [];
    }
    const cleanOld = oldName.trim();
    const cleanNew = newName.trim();
    if (!cleanOld || !cleanNew) return false;

    // Check if new name already exists
    if (cleanOld.toLowerCase() !== cleanNew.toLowerCase() && data.categories.some(c => c.toLowerCase() === cleanNew.toLowerCase())) {
      return false;
    }

    // Update in categories list
    const index = data.categories.findIndex(c => c === cleanOld);
    if (index !== -1) {
      data.categories[index] = cleanNew;
    } else {
      data.categories.push(cleanNew);
    }

    // Update all inventory items' categories
    data.inventoryItems.forEach(item => {
      if (item.category === cleanOld) {
        item.category = cleanNew;
      }
    });

    // Update Requisition Items categories just to be safe
    data.requisitions.forEach(req => {
      req.items.forEach(item => {
        if (item.category === cleanOld) {
          item.category = cleanNew;
        }
      });
    });

    this.save();
    return true;
  }

  public static deleteCategory(name: string): boolean {
    const data = this.load();
    if (!data.categories) {
      data.categories = [];
    }
    const cleanName = name.trim();
    const index = data.categories.findIndex(c => c === cleanName);
    if (index === -1) return false;

    data.categories.splice(index, 1);

    // Update items belonging to this category to "Unassigned" or empty
    data.inventoryItems.forEach(item => {
      if (item.category === cleanName) {
        item.category = 'Unassigned';
      }
    });

    // Update Requisitions lists belonging to this category
    data.requisitions.forEach(req => {
      req.items.forEach(item => {
        if (item.category === cleanName) {
          item.category = 'Unassigned';
        }
      });
    });

    // Make sure 'Unassigned' is in the categories list if any items were updated
    if (!data.categories.includes('Unassigned')) {
      data.categories.push('Unassigned');
    }

    this.save();
    return true;
  }

  // DB Mutators (must be saved afterwards)
  public static addUser(user: User & { passwordHash: string }) {
    this.load().users.push(user);
    this.save();
  }

  public static deleteUser(userId: string): boolean {
    const data = this.load();
    const index = data.users.findIndex(u => u.id === userId);
    if (index !== -1) {
      data.users.splice(index, 1);
      this.save();
      return true;
    }
    return false;
  }

  public static addDepartment(dept: Department) {
    this.load().departments.push(dept);
    this.save();
  }

  public static deleteDepartment(deptId: string): boolean {
    const data = this.load();
    const index = data.departments.findIndex(d => d.id === deptId);
    if (index !== -1) {
      data.departments.splice(index, 1);
      this.save();
      return true;
    }
    return false;
  }

  public static addInventoryItem(item: InventoryItem) {
    this.load().inventoryItems.push(item);
    this.save();
  }

  public static updateInventoryItem(code: string, updated: Partial<InventoryItem>): boolean {
    const data = this.load();
    const index = data.inventoryItems.findIndex(i => i.code === code);
    if (index !== -1) {
      data.inventoryItems[index] = { ...data.inventoryItems[index], ...updated };
      this.save();
      return true;
    }
    return false;
  }

  public static deleteInventoryItem(code: string): boolean {
    const data = this.load();
    const index = data.inventoryItems.findIndex(i => i.code === code);
    if (index !== -1) {
      data.inventoryItems.splice(index, 1);
      this.save();
      return true;
    }
    return false;
  }

  public static addTransaction(tx: StockTransaction) {
    this.load().stockTransactions.push(tx);
    // Update target inventory stock
    const item = this.load().inventoryItems.find(i => i.code === tx.itemCode);
    if (item) {
      if (tx.type === 'IN') {
        item.currentStock += tx.quantity;
      } else {
        item.currentStock -= tx.quantity;
      }
      
      // If stock drops below minimum, trigger a low stock notification automatically
      if (item.currentStock < item.minStock) {
        const id = 'NT-' + Math.floor(Math.random() * 10000000);
        this.load().notifications.push({
          id,
          userId: 'all', // visible to all admins
          title: 'Low Stock Alert',
          message: `${item.name} (${item.code}) stock level has dropped to ${item.currentStock} ${item.unit}s (minimum trigger is ${item.minStock}). Please restock soon.`,
          date: new Date().toISOString(),
          read: false,
          type: 'in_app',
        });
      }
    }
    this.save();
  }

  public static addRequisition(req: Requisition) {
    this.load().requisitions.push(req);
    this.save();
  }

  public static updateRequisition(id: string, updated: Partial<Requisition>): boolean {
    const data = this.load();
    const index = data.requisitions.findIndex(r => r.id === id);
    if (index !== -1) {
      data.requisitions[index] = { ...data.requisitions[index], ...updated } as Requisition;
      this.save();
      return true;
    }
    return false;
  }

  public static addAuditLog(log: Omit<AuditLog, 'id'>) {
    const id = 'LOG-' + Math.floor(Math.random() * 10000000);
    this.load().auditLogs.push({ id, ...log });
    this.save();
  }

  public static addNotification(notif: Omit<Notification, 'id'>) {
    const id = 'NT-' + Math.floor(Math.random() * 10000000);
    this.load().notifications.push({ id, ...notif });
    this.save();
  }

  public static getVehicles() {
    const data = this.load();
    if (!data.vehicles) data.vehicles = [];
    return data.vehicles;
  }

  public static getVehicleBookings() {
    const data = this.load();
    if (!data.vehicleBookings) data.vehicleBookings = [];
    return data.vehicleBookings;
  }

  public static addVehicleBooking(booking: Omit<VehicleBooking, 'id'>) {
    const id = 'VBK-' + Math.floor(Math.random() * 10000000);
    const data = this.load();
    if (!data.vehicleBookings) data.vehicleBookings = [];
    const newBooking = { id, ...booking } as VehicleBooking;
    data.vehicleBookings.push(newBooking);
    this.save();
    return newBooking;
  }

  public static updateVehicleBooking(id: string, updated: Partial<VehicleBooking>): boolean {
    const data = this.load();
    if (!data.vehicleBookings) data.vehicleBookings = [];
    const index = data.vehicleBookings.findIndex(b => b.id === id);
    if (index !== -1) {
      data.vehicleBookings[index] = { ...data.vehicleBookings[index], ...updated } as VehicleBooking;
      
      // Update vehicle status as booked if booking becomes approved
      if (updated.status === 'approved') {
        const vehicleId = data.vehicleBookings[index].vehicleId;
        const vIndex = data.vehicles.findIndex(v => v.id === vehicleId);
        if (vIndex !== -1) {
          data.vehicles[vIndex].status = 'booked';
        }
      } else if (updated.status === 'completed' || updated.status === 'cancelled' || updated.status === 'rejected') {
        // Release vehicle back to available if no other approved ongoing bookings for this car
        const vehicleId = data.vehicleBookings[index].vehicleId;
        const otherApproved = data.vehicleBookings.some(b => b.vehicleId === vehicleId && b.id !== id && b.status === 'approved');
        if (!otherApproved) {
          const vIndex = data.vehicles.findIndex(v => v.id === vehicleId);
          if (vIndex !== -1) {
            data.vehicles[vIndex].status = 'available';
          }
        }
      }
      
      this.save();
      return true;
    }
    return false;
  }

  public static updateVehicleStatus(id: string, status: 'available' | 'maintenance' | 'booked' | 'inactive'): boolean {
    const data = this.load();
    if (!data.vehicles) data.vehicles = [];
    const index = data.vehicles.findIndex(v => v.id === id);
    if (index !== -1) {
      data.vehicles[index].status = status;
      this.save();
      return true;
    }
    return false;
  }

  public static addVehicle(vehicle: Vehicle) {
    const data = this.load();
    if (!data.vehicles) data.vehicles = [];
    
    // Check if duplicate ID exists
    const exists = data.vehicles.some(v => v.id === vehicle.id);
    if (exists) {
      throw new Error(`A vehicle with Asset ID '${vehicle.id}' is already registered.`);
    }
    
    data.vehicles.push(vehicle);
    this.save();
    return vehicle;
  }

  public static deleteVehicle(id: string): boolean {
    const data = this.load();
    if (!data.vehicles) data.vehicles = [];
    const initialLength = data.vehicles.length;
    data.vehicles = data.vehicles.filter(v => v.id !== id);
    
    if (data.vehicles.length < initialLength) {
      this.save();
      return true;
    }
    return false;
  }

  public static getTravelTickets() {
    const data = this.load();
    if (!data.travelTickets) data.travelTickets = [];
    return data.travelTickets;
  }

  public static addTravelTicket(ticket: Omit<TravelTicket, 'id'>) {
    const data = this.load();
    if (!data.travelTickets) data.travelTickets = [];
    const id = 'tkt-' + Math.floor(Math.random() * 10000000);
    const newTicket = { id, ...ticket } as TravelTicket;
    data.travelTickets.push(newTicket);
    this.save();
    return newTicket;
  }

  public static updateTravelTicket(id: string, updated: Partial<TravelTicket>): boolean {
    const data = this.load();
    if (!data.travelTickets) data.travelTickets = [];
    const index = data.travelTickets.findIndex(t => t.id === id);
    if (index !== -1) {
      data.travelTickets[index] = { ...data.travelTickets[index], ...updated } as TravelTicket;
      this.save();
      return true;
    }
    return false;
  }

  public static deleteTravelTicket(id: string): boolean {
    const data = this.load();
    if (!data.travelTickets) data.travelTickets = [];
    const initialLength = data.travelTickets.length;
    data.travelTickets = data.travelTickets.filter(t => t.id !== id);
    if (data.travelTickets.length < initialLength) {
      this.save();
      return true;
    }
    return false;
  }

  public static getMoUs() {
    const data = this.load();
    if (!data.mous) data.mous = [];
    return data.mous;
  }

  public static addMoU(mou: Omit<MoU, 'id'>) {
    const data = this.load();
    if (!data.mous) data.mous = [];
    const id = 'mou-' + Math.floor(Math.random() * 10000000);
    const newMoU = { id, ...mou } as MoU;
    data.mous.push(newMoU);
    this.save();
    return newMoU;
  }

  public static updateMoU(id: string, updated: Partial<MoU>): boolean {
    const data = this.load();
    if (!data.mous) data.mous = [];
    const index = data.mous.findIndex(m => m.id === id);
    if (index !== -1) {
      data.mous[index] = { ...data.mous[index], ...updated } as MoU;
      this.save();
      return true;
    }
    return false;
  }

  public static deleteMoU(id: string): boolean {
    const data = this.load();
    if (!data.mous) data.mous = [];
    const initialLength = data.mous.length;
    data.mous = data.mous.filter(m => m.id !== id);
    if (data.mous.length < initialLength) {
      this.save();
      return true;
    }
    return false;
  }

  public static getSLAs() {
    const data = this.load();
    if (!data.slas) data.slas = [];
    return data.slas;
  }

  public static addSLA(sla: Omit<SLA, 'id'>) {
    const data = this.load();
    if (!data.slas) data.slas = [];
    const id = 'con-' + Math.floor(Math.random() * 10000000);
    const newSLA = { id, ...sla } as SLA;
    data.slas.push(newSLA);
    this.save();
    return newSLA;
  }

  public static updateSLA(id: string, updated: Partial<SLA>): boolean {
    const data = this.load();
    if (!data.slas) data.slas = [];
    const index = data.slas.findIndex(s => s.id === id);
    if (index !== -1) {
      data.slas[index] = { ...data.slas[index], ...updated } as SLA;
      this.save();
      return true;
    }
    return false;
  }

  public static deleteSLA(id: string): boolean {
    const data = this.load();
    if (!data.slas) data.slas = [];
    const initialLength = data.slas.length;
    data.slas = data.slas.filter(s => s.id !== id);
    if (data.slas.length < initialLength) {
      this.save();
      return true;
    }
    return false;
  }
}
