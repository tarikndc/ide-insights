import express, { Request, Response, NextFunction } from 'express';
import { DB } from './db.js';
import { createToken, verifyToken, comparePassword, hashPassword } from './auth_utils.js';
import { 
  RequisitionItem, 
  RequisitionStatus, 
  StockTransaction, 
  InventoryItem,
  Vehicle,
  VehicleBooking,
  TravelTicket,
  MoU,
  SLA
} from '../src/types';
import fs from 'fs';
import path from 'path';

function saveBase64ToFile(fileName: string, base64Data: string): string {
  try {
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    let cleanBase64 = base64Data;
    if (matches && matches.length === 3) {
      cleanBase64 = matches[2];
    }

    const buffer = Buffer.from(cleanBase64, 'base64');
    const filePath = path.join(uploadsDir, fileName);
    fs.writeFileSync(filePath, buffer);
    console.log(`[Upload System] Saved base64 file to ${filePath}`);
    return `/uploads/${fileName}`;
  } catch (error) {
    console.error('[Upload System] Error saving base64 to file:', error);
    return base64Data;
  }
}

const router = express.Router();

// Middleware to authenticate JWT
export function authenticateToken(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'No token provided, authorization denied.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(403).json({ error: 'Invalid or expired token.' });
    return;
  }

  // Live reload user from DB to keep roles instantly synchronized
  const users = DB.getUsers();
  const dbUser = users.find(u => u.id === payload.id || u.email.toLowerCase() === payload.email.toLowerCase());
  if (!dbUser) {
    res.status(403).json({ error: 'User account not found.' });
    return;
  }

  // Enforce Super Admin permissions always
  if (dbUser.email && isSuperAdminEmail(dbUser.email)) {
    let modified = false;
    if (dbUser.role !== 'admin') {
      dbUser.role = 'admin';
      modified = true;
    }
    if (dbUser.status !== 'active') {
      dbUser.status = 'active';
      modified = true;
    }
    if (modified) {
      DB.save();
    }
  }

  (req as any).user = dbUser;
  next();
}

const isAllowedEmail = (email: string) => {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  
  // 1. Check official corporate domains and super admin
  if (
    normalized.endsWith('@ideglobal.org') || 
    normalized.endsWith('@idebangladesh.org') || 
    normalized === 'tarikndc@gmail.com'
  ) {
    return true;
  }

  // 2. Or check if the email exists in our local registered users directory
  const users = DB.getUsers();
  return users.some(u => u.email.toLowerCase() === normalized);
};

const isSuperAdminEmail = (email: string) => {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  return (
    normalized === 'tarikndc@gmail.com' ||
    normalized === 'taaziz@ideglobal.org' ||
    normalized === 'bangladesh.itsupport@ideglobal.org'
  );
};

export const getInventoryRole = (user: any) => user.inventoryRole || (isSuperAdminEmail(user.email) ? 'admin' : user.role);
export const getCarPoolRole = (user: any) => user.carPoolRole || (isSuperAdminEmail(user.email) ? 'admin' : user.role);
export const getStaffDirectoryRole = (user: any) => user.staffDirectoryRole || (isSuperAdminEmail(user.email) ? 'admin' : user.role);

// Middleware to restrict to Admin role
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const user = (req as any).user;
  if (!user || (user.role !== 'admin' && !isSuperAdminEmail(user.email))) {
     res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
     return;
  }
  next();
}

export function requireInventoryAdmin(req: Request, res: Response, next: NextFunction): void {
  const user = (req as any).user;
  if (!user || getInventoryRole(user) !== 'admin') {
     res.status(403).json({ error: 'Access denied. Inventory administrator privileges required.' });
     return;
  }
  next();
}

export function requireCarPoolAdmin(req: Request, res: Response, next: NextFunction): void {
  const user = (req as any).user;
  if (!user || getCarPoolRole(user) !== 'admin') {
     res.status(403).json({ error: 'Access denied. Car pool fleet administrator privileges required.' });
     return;
  }
  next();
}

export function requireStaffDirectoryAdmin(req: Request, res: Response, next: NextFunction): void {
  const user = (req as any).user;
  if (!user || getStaffDirectoryRole(user) !== 'admin') {
     res.status(403).json({ error: 'Access denied. Staff directory administrator privileges required.' });
     return;
  }
  next();
}

// Helper to construct a Google OAuth compliant Redirect URI.
// If the request uses a private Class A, B, or C network IP (e.g. 192.168.x.x, 10.x.x.x, 172.16.x.x-172.31.x.x),
// Google OAuth 2.0 blocks authorization unless the redirect matches a registered address (such as localhost).
// We dynamically rewrite these private-network hosts to 'localhost' to satisfy Google's OAuth requirements.
function getGoogleRedirectUri(req: Request): string {
  if (process.env.APP_URL) {
    return `${process.env.APP_URL.replace(/\/$/, '')}/api/auth/google/callback`;
  }

  // Prioritize x-forwarded-host (public host forwarded by reverse proxy)
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
  const protocol = req.headers['x-forwarded-proto'] === 'https' || req.secure ? 'https' : 'http';

  // Extract hostname from port if present
  const [hostname, port] = host.split(':');
  
  // Check if hostname is a private Class A, B, or C IP address
  const privateIpRegex = /^(?:10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[0-1])\.\d+\.\d+)$/;
  
  let targetHostname = hostname;
  if (privateIpRegex.test(hostname)) {
    targetHostname = 'localhost';
  }

  const targetPort = port ? `:${port}` : '';
  return `${protocol}://${targetHostname}/api/auth/google/callback`;
}

// -------------------------------------------------------------------
// AUTHENTICATION ENDPOINTS
// -------------------------------------------------------------------

// GET /api/auth/google/url
router.get('/auth/google/url', (req: Request, res: Response): void => {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;

  const loginHint = req.query.login_hint;
  const userId = req.query.userId;
  let validLoginHint: string | undefined;

  if (typeof loginHint === 'string' && loginHint.trim() !== '') {
    const emailToCheck = loginHint.trim().toLowerCase();
    // Only pass login_hint to Google if it is a valid allowed Google account domain/email,
    // otherwise let Google prompt with select_account and no default hint
    if (isAllowedEmail(emailToCheck)) {
      validLoginHint = emailToCheck;
    }
  }

  if (!googleClientId) {
    res.status(400).json({ error: 'GOOGLE_CLIENT_ID environment variable is not configured.' });
    return;
  }

  // Determine redirect URI
  const queryRedirect = req.query.redirect_uri;
  const redirectUri = typeof queryRedirect === 'string' ? queryRedirect : getGoogleRedirectUri(req);

  const queryParams: Record<string, string> = {
    client_id: googleClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/contacts.readonly',
    prompt: 'consent select_account',
    access_type: 'offline'
  };

  // Pass local user ID as OAuth state parameter to link the accounts regardless of their email mismatch
  if (typeof userId === 'string' && userId.trim() !== '') {
    queryParams.state = userId.trim();
  }

  if (validLoginHint) {
    queryParams.login_hint = validLoginHint;
    if (validLoginHint.endsWith('@ideglobal.org')) {
      queryParams.hd = 'ideglobal.org';
    }
  }

  const params = new URLSearchParams(queryParams);

  res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
});

// GET /api/auth/google/callback
router.get('/auth/google/callback', async (req: Request, res: Response): Promise<void> => {
  const { code, state } = req.query;

  if (!code) {
    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'OAUTH_AUTH_FAILURE', error: 'Missing optimization authentication code.' }, '*');
              window.close();
            } else {
              window.location.href = '/?error=missing_code';
            }
          </script>
          <p style="color: red; font-family: sans-serif; text-align: center; margin-top: 50px;">
            Missing Google OAuth authorize authorization code.
          </p>
        </body>
      </html>
    `);
    return;
  }

  // Determine redirect URI - must match exactly what was sent to authorization endpoint
  const redirectUri = getGoogleRedirectUri(req);

  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: code as string,
        client_id: process.env.GOOGLE_CLIENT_ID || '',
        client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      }).toString()
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Google token exchange failed:', errorText);
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_FAILURE', error: 'Failed to negotiate authentication token with Google.' }, '*');
                window.close();
              } else {
                window.location.href = '/?error=token_negotiation_failed';
              }
            </script>
            <p style="color: red; font-family: sans-serif; text-align: center; margin-top: 50px;">
              Failed to negotiate session token with Google Workspace provider.
            </p>
          </body>
        </html>
      `);
      return;
    }

    const tokenData = await tokenResponse.json();
    const { access_token, refresh_token } = tokenData;

    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` }
    });

    if (!userInfoResponse.ok) {
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_FAILURE', error: 'Failed to retrieve profile info from Google.' }, '*');
                window.close();
              } else {
                window.location.href = '/?error=userinfo_failed';
              }
            </script>
            <p style="color: red; font-family: sans-serif; text-align: center; margin-top: 50px;">
              Failed to retrieve profile credentials from Google Workspace.
            </p>
          </body>
        </html>
      `);
      return;
    }

    const googleUser: any = await userInfoResponse.json();
    const email = googleUser.email;
    const name = googleUser.name || 'Google User';

    if (!email) {
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_FAILURE', error: 'No email address found in Google profile.' }, '*');
                window.close();
              } else {
                window.location.href = '/?error=no_email';
              }
            </script>
            <p style="color: red; font-family: sans-serif; text-align: center; margin-top: 50px;">
              No email address found in retrieved Google Workspace profile.
            </p>
          </body>
        </html>
      `);
      return;
    }

    const isAllowedUser = isAllowedEmail(email);

    if (!isAllowedUser) {
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_FAILURE', error: 'Access restricted. Only @ideglobal.org and authorized accounts are permitted.' }, '*');
                window.close();
              } else {
                window.location.href = '/?error=unauthorized_domain';
              }
            </script>
            <p style="color: red; font-family: sans-serif; text-align: center; margin-top: 50px; padding: 20px; line-height: 1.5;">
              <strong>Access Denied</strong><br />
              This system is strictly restricted. Only official <strong>@ideglobal.org</strong> accounts or authorized emails are permitted access.
            </p>
          </body>
        </html>
      `);
      return;
    }

    const users = DB.getUsers();
    let dbUser;

    if (typeof state === 'string' && state.trim() !== '') {
      dbUser = users.find(u => u.id === state.trim());
    }

    if (!dbUser) {
      dbUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    }

    if (!dbUser) {
      // Auto-register!
      dbUser = {
        id: 'usr-' + Math.floor(Math.random() * 10000000),
        email: email.toLowerCase(),
        name: name,
        role: (isSuperAdminEmail(email) || email.toLowerCase() === 'taaziz@ideglobal.org') ? 'admin' : 'user',
        department: 'Shared',
        status: 'active',
        phone: '',
        passportPhoto: googleUser.picture || '',
        passwordHash: hashPassword(Math.random().toString(36).substring(2)),
        googleAccessToken: access_token,
        googleRefreshToken: refresh_token || undefined
      };
      DB.addUser(dbUser);
      
      DB.addAuditLog({
        userId: dbUser.id,
        userName: dbUser.name,
        action: 'USER_REGISTERED_SSO',
        dateTime: new Date().toISOString(),
        prevValue: 'None',
        newValue: `Auto-registered organization account via SSO: ${dbUser.name} / ${dbUser.email}`
      });
    } else {
      // Sync google credentials
      dbUser.googleAccessToken = access_token;
      if (refresh_token) {
        dbUser.googleRefreshToken = refresh_token;
      }
      // Sync picture if not set and google provides one
      if (!dbUser.passportPhoto && googleUser.picture) {
        dbUser.passportPhoto = googleUser.picture;
      }
      DB.save();
    }

    if (dbUser.status === 'inactive') {
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_FAILURE', error: 'Your account has been deactivated. Contact an administrator.' }, '*');
                window.close();
              } else {
                window.location.href = '/?error=inactive';
              }
            </script>
            <p style="color: red; font-family: sans-serif; text-align: center; margin-top: 50px;">
              Your account has been deactivated. Please contact an administrator.
            </p>
          </body>
        </html>
      `);
      return;
    }

    const tokenPayload = {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
      department: dbUser.department
    };
    const token = createToken(tokenPayload);

    DB.addAuditLog({
      userId: dbUser.id,
      userName: dbUser.name,
      action: 'USER_LOGIN_SSO',
      dateTime: new Date().toISOString(),
      prevValue: 'Logged Out',
      newValue: 'Successful Google Workspace SSO session'
    });

    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({
                type: 'OAUTH_AUTH_SUCCESS',
                token: '${token}',
                user: ${JSON.stringify({
                  id: dbUser.id,
                  email: dbUser.email,
                  name: dbUser.name,
                  role: dbUser.role,
                  department: dbUser.department,
                  status: dbUser.status
                })}
              }, '*');
              window.close();
            } else {
              localStorage.setItem('requisition_token', '${token}');
              localStorage.setItem('requisition_user', '${JSON.stringify(dbUser)}');
              window.location.href = '/';
            }
          </script>
          <p style="color: green; font-family: sans-serif; text-align: center; margin-top: 50px;">
            Authentication successful! Redirecting...
          </p>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('OAuth Callback Exception:', error);
    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'OAUTH_AUTH_FAILURE', error: 'OAuth exchange encountered an exception.' }, '*');
              window.close();
            } else {
              window.location.href = '/?error=exception';
            }
          </script>
          <p style="color: red; font-family: sans-serif; text-align: center; margin-top: 50px;">
            OAuth exchange encountered an internal exception.
          </p>
        </body>
      </html>
    `);
  }
});

// GET /api/public/departments
router.get('/public/departments', (req: Request, res: Response): void => {
  res.json(DB.getDepartments());
});

// POST /api/auth/register
router.post('/auth/register', (req: Request, res: Response): void => {
  const { email, name, password, department } = req.body;

  if (!email || !name) {
    res.status(400).json({ error: 'Please provide both email and full name to register.' });
    return;
  }

  if (!isAllowedEmail(email)) {
    res.status(403).json({ error: 'Registration denied. Only official @ideglobal.org accounts or authorized emails are permitted.' });
    return;
  }

  const users = DB.getUsers();
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    res.status(400).json({ error: 'An account with this email address already exists.' });
    return;
  }

  const newUser = {
    id: 'usr-' + Math.floor(Math.random() * 10000000),
    email: email.toLowerCase(),
    name: name,
    role: 'user' as const,
    department: department || 'Shared',
    status: 'active' as const,
    phone: '',
    designation: 'Staff Member',
    inventoryRole: 'user' as const,
    carPoolRole: 'user' as const,
    staffDirectoryRole: 'user' as const,
    passwordHash: hashPassword(password || '12345')
  };

  DB.addUser(newUser);

  DB.addAuditLog({
    userId: newUser.id,
    userName: newUser.name,
    action: 'USER_REGISTERED_MANUAL',
    dateTime: new Date().toISOString(),
    prevValue: 'None',
    newValue: `Registered account via manual sign up: ${newUser.name} / ${newUser.email}`
  });

  // Generate Token
  const tokenPayload = {
    id: newUser.id,
    email: newUser.email,
    name: newUser.name,
    role: newUser.role,
    department: newUser.department
  };
  const token = createToken(tokenPayload);

  res.status(201).json({
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
      department: newUser.department,
      status: newUser.status,
      designation: newUser.designation,
      inventoryRole: newUser.inventoryRole,
      carPoolRole: newUser.carPoolRole,
      staffDirectoryRole: newUser.staffDirectoryRole
    }
  });
});

// POST /api/auth/quick-login (DISABLED FOR PRODUCTION DEPLOYMENT)
router.post('/auth/quick-login', (req: Request, res: Response): void => {
  res.status(403).json({ error: 'Sandbox and Direct Access bypasses are disabled in production deployment.' });
  return;
});

// POST /api/auth/login
router.post('/auth/login', (req: Request, res: Response): void => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Please provide email and password.' });
    return;
  }

  if (!isAllowedEmail(email)) {
    res.status(403).json({ error: 'Access denied. Account domain is not allowed.' });
    return;
  }

  const users = DB.getUsers();
  const dbUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!dbUser || dbUser.status === 'inactive') {
    res.status(401).json({ error: 'Invalid credentials or inactive account.' });
    return;
  }

  const isMatch = comparePassword(password, dbUser.passwordHash);
  if (!isMatch) {
    res.status(401).json({ error: 'Invalid credentials.' });
    return;
  }

  // Generate Token
  const tokenPayload = {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    role: dbUser.role,
    department: dbUser.department
  };
  const token = createToken(tokenPayload);

  // Write audit trail
  DB.addAuditLog({
    userId: dbUser.id,
    userName: dbUser.name,
    action: 'USER_LOGIN',
    dateTime: new Date().toISOString(),
    prevValue: 'Logged Out',
    newValue: 'Successful session'
  });

  res.json({
    token,
    user: {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
      department: dbUser.department,
      status: dbUser.status
    }
  });
});

// GET /api/auth/me
router.get('/auth/me', authenticateToken, (req: Request, res: Response): void => {
  const userPayload = (req as any).user;
  const users = DB.getUsers();
  const user = users.find(u => u.id === userPayload.id);

  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const systemAdminWithGoogle = users.find(u => 
    (u.email.toLowerCase() === 'tarikndc@gmail.com' || u.role === 'admin' || isSuperAdminEmail(u.email)) && 
    u.googleAccessToken
  );

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    department: user.department,
    status: user.status,
    googleDriveLinked: !!user.googleAccessToken,
    systemDriveLinked: !!systemAdminWithGoogle?.googleAccessToken,
    systemDriveOwner: systemAdminWithGoogle ? systemAdminWithGoogle.name : null
  });
});

// -------------------------------------------------------------------
// DEPARTMENT ENDPOINTS (Admin Only)
// -------------------------------------------------------------------

router.get('/departments', authenticateToken, (req: Request, res: Response): void => {
  res.json(DB.getDepartments());
});

router.post('/departments', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const { name, id } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Department name is required.' });
    return;
  }

  const departments = DB.getDepartments();
  const exists = departments.some(d => d.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    res.status(400).json({ error: 'Department already exists.' });
    return;
  }

  const adminUser = (req as any).user;
  const finalId = id || ('dept-' + Math.floor(Math.random() * 10000000));
  const newDept = { id: finalId, name };
  DB.addDepartment(newDept);

  DB.addAuditLog({
    userId: adminUser.id,
    userName: adminUser.name,
    action: 'DEPARTMENT_CREATE',
    dateTime: new Date().toISOString(),
    prevValue: 'None',
    newValue: `Created department "${name}"`
  });

  res.status(201).json(newDept);
});

router.delete('/departments/:id', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const deptId = req.params.id;
  const adminUser = (req as any).user;
  const departments = DB.getDepartments();
  const target = departments.find(d => d.id === deptId);

  if (!target) {
    res.status(404).json({ error: 'Department not found.' });
    return;
  }

  const outcome = DB.deleteDepartment(deptId);
  if (outcome) {
    DB.addAuditLog({
      userId: adminUser.id,
      userName: adminUser.name,
      action: 'DEPARTMENT_DELETE',
      dateTime: new Date().toISOString(),
      prevValue: target.name,
      newValue: 'DELETED'
    });
    res.json({ success: true, message: `Department "${target.name}" has been deleted.` });
  } else {
    res.status(500).json({ error: 'Failed to delete department.' });
  }
});


// -------------------------------------------------------------------
// USER ENDPOINTS (Admin Only)
// -------------------------------------------------------------------

router.get('/users', authenticateToken, (req: Request, res: Response): void => {
  const users = DB.getUsers().map(({ passwordHash, ...rest }) => rest);
  res.json(users);
});

router.post('/users', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const { email, name, role, department, password, phone, designation, inventoryRole, carPoolRole, staffDirectoryRole, mouRole, slaRole } = req.body;

  if (!email || !name || !role || !department) {
    res.status(400).json({ error: 'Please supply email, name, role, and department.' });
    return;
  }

  if (!isAllowedEmail(email)) {
    res.status(403).json({ error: 'Creation restricted. Only official @ideglobal.org accounts or authorized emails are permitted.' });
    return;
  }

  const users = DB.getUsers();
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    res.status(400).json({ error: 'A user with this email address already exists.' });
    return;
  }

  const adminUser = (req as any).user;
  const generatedPass = password || '12345';
  const newUser = {
    id: 'usr-' + Math.floor(Math.random() * 10000000),
    email,
    name,
    role,
    department,
    status: 'active' as const,
    phone: phone || '',
    designation: designation || 'Staff Member',
    inventoryRole: inventoryRole || 'user',
    carPoolRole: carPoolRole || 'user',
    staffDirectoryRole: staffDirectoryRole || 'user',
    mouRole: mouRole || 'user',
    slaRole: slaRole || 'none',
    passwordHash: hashPassword(generatedPass)
  };

  DB.addUser(newUser);

  DB.addAuditLog({
    userId: adminUser.id,
    userName: adminUser.name,
    action: 'USER_REGISTERED',
    dateTime: new Date().toISOString(),
    prevValue: 'None',
    newValue: `Created User "${name}" / Role: ${role} in ${department}`
  });

  const { passwordHash, ...safeUser } = newUser;
  res.status(201).json(safeUser);
});

router.put('/users/:id', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const userId = req.params.id;
  const { 
    name, 
    email, 
    role, 
    department, 
    status, 
    password, 
    phone, 
    designation, 
    inventoryRole, 
    carPoolRole, 
    staffDirectoryRole, 
    mouRole,
    slaRole,
    passportPhoto,
    firstName,
    lastName,
    bloodGroup,
    empId,
    deptProgram,
    locationDistrict
  } = req.body;
  const adminUser = (req as any).user;

  const users = DB.getUsers();
  const index = users.findIndex(u => u.id === userId);
  if (index === -1) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  // Validate EMP ID if supplied
  if (empId) {
    const empIdRegex = /^iDE\d{4}$/;
    if (!empIdRegex.test(empId)) {
      res.status(400).json({ error: 'Employee ID must strictly match format "iDE1234" (iDE followed by exactly 4 digits).' });
      return;
    }
  }

  // Validate passportPhoto file size if supplied as base64
  if (passportPhoto) {
    const sizeInBytes = passportPhoto.length * 0.75;
    if (sizeInBytes > 100 * 1024) {
      res.status(400).json({ error: 'Passport photo must be under 100KB.' });
      return;
    }
  }

  const original = { ...users[index] };
  const updatedData: any = {};
  if (name) updatedData.name = name;
  if (role) updatedData.role = role;
  if (department) updatedData.department = department;
  if (status) updatedData.status = status;
  if (phone !== undefined) updatedData.phone = phone;
  if (designation !== undefined) updatedData.designation = designation;
  if (inventoryRole !== undefined) updatedData.inventoryRole = inventoryRole;
  if (carPoolRole !== undefined) updatedData.carPoolRole = carPoolRole;
  if (staffDirectoryRole !== undefined) updatedData.staffDirectoryRole = staffDirectoryRole;
  if (mouRole !== undefined) updatedData.mouRole = mouRole;
  if (slaRole !== undefined) updatedData.slaRole = slaRole;
  if (passportPhoto !== undefined) updatedData.passportPhoto = passportPhoto;
  if (firstName !== undefined) updatedData.firstName = firstName;
  if (lastName !== undefined) updatedData.lastName = lastName;
  if (bloodGroup !== undefined) updatedData.bloodGroup = bloodGroup;
  if (empId !== undefined) updatedData.empId = empId;
  if (deptProgram !== undefined) updatedData.deptProgram = deptProgram;
  if (locationDistrict !== undefined) updatedData.locationDistrict = locationDistrict;
  if (password) updatedData.passwordHash = hashPassword(password);
  
  if (firstName || lastName) {
    const f = firstName !== undefined ? firstName : (original.firstName || '');
    const l = lastName !== undefined ? lastName : (original.lastName || '');
    updatedData.name = `${f} ${l}`.trim() || original.name;
  }
  
  if (email && email.toLowerCase() !== original.email.toLowerCase()) {
    if (!isAllowedEmail(email)) {
      res.status(403).json({ error: 'Update restricted. Only official @ideglobal.org accounts or authorized emails are permitted.' });
      return;
    }
    const emailExists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
    if (emailExists) {
      res.status(400).json({ error: 'Another user account with this email address already exists.' });
      return;
    }
    updatedData.email = email;
  }

  // Prevent modifying critical attributes of Super Admin account
  if (isSuperAdminEmail(original.email)) {
    if (updatedData.role && updatedData.role !== 'admin') {
      res.status(400).json({ error: 'Cannot change the role of the Super Administrator.' });
      return;
    }
    if (updatedData.status && updatedData.status !== 'active') {
      res.status(400).json({ error: 'Cannot deactivate the Super Administrator.' });
      return;
    }
    if (updatedData.email && updatedData.email.toLowerCase() !== original.email.toLowerCase()) {
      res.status(400).json({ error: 'Cannot change the email of the Super Administrator.' });
      return;
    }
  }

  users[index] = { ...users[index], ...updatedData };
  DB.save();

  DB.addAuditLog({
    userId: adminUser.id,
    userName: adminUser.name,
    action: 'USER_UPDATED',
    dateTime: new Date().toISOString(),
    prevValue: JSON.stringify({ name: original.name, email: original.email, role: original.role, status: original.status, department: original.department, mouRole: original.mouRole, slaRole: original.slaRole }),
    newValue: JSON.stringify({ name: users[index].name, email: users[index].email, role: users[index].role, status: users[index].status, department: users[index].department, inventoryRole: users[index].inventoryRole, carPoolRole: users[index].carPoolRole, staffDirectoryRole: users[index].staffDirectoryRole, mouRole: users[index].mouRole, slaRole: users[index].slaRole })
  });

  const { passwordHash, ...safeUser } = users[index];
  res.json(safeUser);
});

// POST /api/profile/password (Users reset their own passwords)
router.post('/profile/password', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { currentPassword, newPassword } = req.body;
  
  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: 'Please supply both current password and new password.' });
    return;
  }
  
  const users = DB.getUsers();
  const index = users.findIndex(u => u.id === user.id);
  if (index === -1) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  
  const fullUser = users[index];
  const isMatch = comparePassword(currentPassword, fullUser.passwordHash);
  if (!isMatch) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  
  users[index].passwordHash = hashPassword(newPassword);
  DB.save();
  
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'USER_PASSWORD_RESET',
    dateTime: new Date().toISOString(),
    prevValue: 'REDACTED',
    newValue: 'REDACTED'
  });
  
  res.json({ success: true, message: 'Password has been successfully updated.' });
});

// PUT /api/profile (Users update their own profile fields)
router.put('/profile', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { 
    firstName, 
    lastName, 
    phone, 
    bloodGroup, 
    empId, 
    designation, 
    deptProgram, 
    locationDistrict, 
    passportPhoto 
  } = req.body;

  const users = DB.getUsers();
  const index = users.findIndex(u => u.id === user.id);
  if (index === -1) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  // Validate EMP ID if supplied
  if (empId) {
    const empIdRegex = /^iDE\d{4}$/;
    if (!empIdRegex.test(empId)) {
      res.status(400).json({ error: 'Employee ID must strictly match format "iDE1234" (iDE followed by exactly 4 digits).' });
      return;
    }
  }

  // Validate passportPhoto file size if supplied as base64
  if (passportPhoto) {
    const sizeInBytes = passportPhoto.length * 0.75;
    if (sizeInBytes > 100 * 1024) {
      res.status(400).json({ error: 'Passport photo must be under 100KB.' });
      return;
    }
  }

  const originalUser = { ...users[index] };
  
  if (firstName !== undefined) users[index].firstName = firstName;
  if (lastName !== undefined) users[index].lastName = lastName;
  if (phone !== undefined) users[index].phone = phone;
  if (bloodGroup !== undefined) users[index].bloodGroup = bloodGroup;
  if (empId !== undefined) users[index].empId = empId;
  if (designation !== undefined) users[index].designation = designation;
  if (deptProgram !== undefined) users[index].deptProgram = deptProgram;
  if (locationDistrict !== undefined) users[index].locationDistrict = locationDistrict;
  if (passportPhoto !== undefined) users[index].passportPhoto = passportPhoto;
  
  // Synthesize name if first/last name are supplied to maintain consistency
  if (firstName || lastName) {
    const f = firstName !== undefined ? firstName : (originalUser.firstName || '');
    const l = lastName !== undefined ? lastName : (originalUser.lastName || '');
    users[index].name = `${f} ${l}`.trim() || originalUser.name;
  }

  DB.save();

  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'USER_PROFILE_UPDATED',
    dateTime: new Date().toISOString(),
    prevValue: JSON.stringify({ name: originalUser.name, empId: originalUser.empId, designation: originalUser.designation }),
    newValue: JSON.stringify({ name: users[index].name, empId: users[index].empId, designation: users[index].designation })
  });

  const { passwordHash, ...safeUser } = users[index];
  res.json(safeUser);
});

router.delete('/users/:id', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const userId = req.params.id;
  const adminUser = (req as any).user;

  if (userId === adminUser.id) {
    res.status(400).json({ error: 'Cannot delete your own active supervisor account.' });
    return;
  }

  const users = DB.getUsers();
  const target = users.find(u => u.id === userId);
  if (!target) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  if (isSuperAdminEmail(target.email)) {
    res.status(400).json({ error: 'Cannot delete the Super Administrator account.' });
    return;
  }

  const deleted = DB.deleteUser(userId);
  if (deleted) {
    DB.addAuditLog({
      userId: adminUser.id,
      userName: adminUser.name,
      action: 'USER_DELETED',
      dateTime: new Date().toISOString(),
      prevValue: JSON.stringify({ name: target.name, email: target.email, role: target.role, department: target.department }),
      newValue: 'DELETED'
    });
    res.json({ success: true, message: `User profile for "${target.name}" has been permanently deleted.` });
  } else {
    res.status(500).json({ error: 'Failed to delete user profile from resource directory.' });
  }
});


// -------------------------------------------------------------------
// CATEGORY ENDPOINTS (Admin only for mutators, auth required to read)
// -------------------------------------------------------------------

// GET /api/categories (authenticated users can read categories)
router.get('/categories', authenticateToken, (req: Request, res: Response): void => {
  try {
    const list = DB.getCategories();
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to retrieve categories.' });
  }
});

// POST /api/categories (Admin only)
router.post('/categories', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const { category } = req.body;
  if (!category || !category.trim()) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  try {
    const success = DB.addCategory(category);
    if (success) {
      // Append audit log
      const user = (req as any).user;
      DB.addAuditLog({
        userId: user.id || 'system',
        userName: user.name || 'Admin',
        action: 'CATEGORY_ADDED',
        dateTime: new Date().toISOString(),
        prevValue: 'None',
        newValue: `Created category: "${category.trim()}"`
      });
      res.json({ success: true, message: `Category "${category.trim()}" successfully created.` });
    } else {
      res.status(400).json({ error: 'Category already exists.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to create category.' });
  }
});

// PUT /api/categories/:oldName (Admin only)
router.put('/categories/:oldName', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const { oldName } = req.params;
  const { category: newName } = req.body;
  if (!newName || !newName.trim()) {
    res.status(400).json({ error: 'New category name is required.' });
    return;
  }
  try {
    const success = DB.updateCategory(oldName, newName);
    if (success) {
      const user = (req as any).user;
      DB.addAuditLog({
        userId: user.id || 'system',
        userName: user.name || 'Admin',
        action: 'CATEGORY_UPDATED',
        dateTime: new Date().toISOString(),
        prevValue: `Old name: "${oldName}"`,
        newValue: `New name: "${newName.trim()}"`
      });
      res.json({ success: true, message: `Category edited from "${oldName}" to "${newName.trim()}".` });
    } else {
      res.status(400).json({ error: 'Failed to update category. Check if new name already exists.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to update category.' });
  }
});

// DELETE /api/categories/:name (Admin only)
router.delete('/categories/:name', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const { name } = req.params;
  try {
    const success = DB.deleteCategory(name);
    if (success) {
      const user = (req as any).user;
      DB.addAuditLog({
        userId: user.id || 'system',
        userName: user.name || 'Admin',
        action: 'CATEGORY_DELETED',
        dateTime: new Date().toISOString(),
        prevValue: `Category: "${name}"`,
        newValue: 'Removed. Items belonging to it moved to "Unassigned"'
      });
      res.json({ success: true, message: `Category "${name}" successfully deleted.` });
    } else {
      res.status(400).json({ error: 'Failed to delete category.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to delete category.' });
  }
});


// -------------------------------------------------------------------
// INVENTORY ENDPOINTS
// -------------------------------------------------------------------

// GET /api/inventory (Common - users need to browse active items)
router.get('/inventory', authenticateToken, (req: Request, res: Response): void => {
  let items = DB.getInventoryItems();
  const user = (req as any).user;
  
  // Non-admins only see Active stationery
  if (getInventoryRole(user) !== 'admin') {
    items = items.filter(i => i.status === 'active');
  }
  res.json(items);
});

// POST /api/inventory (Admin only)
router.post('/inventory', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const { code, name, category, unit, minStock, description, initialStock, price } = req.body;

  if (!name || !category || !unit || minStock === undefined || price === undefined) {
    res.status(400).json({ error: 'Supplying Name, Category, Unit, Min Stock, and Price are mandatory.' });
    return;
  }

  const items = DB.getInventoryItems();
  let itemCode = code ? code.trim().toUpperCase() : '';

  if (!itemCode) {
    let maxNum = 0;
    items.forEach(item => {
      const match = item.code.match(/^STN-(\d+)$/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) {
          maxNum = num;
        }
      } else {
        const genericMatch = item.code.match(/[^\d](\d+)$/);
        if (genericMatch) {
          const num = parseInt(genericMatch[1], 10);
          if (num > maxNum) {
            maxNum = num;
          }
        }
      }
    });
    const nextNum = maxNum + 1;
    itemCode = `STN-${String(nextNum).padStart(3, '0')}`;
  }

  if (items.some(i => i.code.toUpperCase() === itemCode)) {
    res.status(400).json({ error: `An item with code "${itemCode}" already exists.` });
    return;
  }

  const adminUser = (req as any).user;
  const newItem: InventoryItem = {
    id: itemCode,
    code: itemCode,
    name,
    category,
    unit,
    currentStock: 0, // setup as zero first
    minStock: Number(minStock),
    description: description || '',
    status: 'active',
    price: Number(price),
  };

  DB.addInventoryItem(newItem);

  // If initialStock is specified, insert a Stock Ledger transaction
  const initialQty = Number(initialStock) || 0;
  if (initialQty > 0) {
    DB.addTransaction({
      id: 'TX-' + Math.floor(Math.random() * 10000000),
      itemCode: newItem.code,
      type: 'IN',
      quantity: initialQty,
      reference: 'INITIAL_STOCK_ENTRY',
      date: new Date().toISOString(),
      remarks: 'Initial stock setup upon item placement.',
      user: adminUser.email,
      prevStock: 0,
      newStock: initialQty
    });
  }

  DB.addAuditLog({
    userId: adminUser.id,
    userName: adminUser.name,
    action: 'INVENTORY_CREATE',
    dateTime: new Date().toISOString(),
    prevValue: 'None',
    newValue: `Created Item "${name}" (${code.toUpperCase()}) with initial stock of ${initialQty}`
  });

  res.status(201).json(DB.getInventoryItems().find(i => i.code === newItem.code));
});

// PUT /api/inventory/:code (Admin only)
router.put('/inventory/:code', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const oldCode = req.params.code;
  const { name, category, unit, minStock, description, status, price } = req.body;
  const adminUser = (req as any).user;

  const items = DB.getInventoryItems();
  const item = items.find(i => i.code === oldCode);
  if (!item) {
    res.status(404).json({ error: 'Inventory item not found.' });
    return;
  }

  const prevCopy = { ...item };
  const updatedFields: Partial<InventoryItem> = {};
  if (name) updatedFields.name = name;
  if (category) updatedFields.category = category;
  if (unit) updatedFields.unit = unit;
  if (minStock !== undefined) updatedFields.minStock = Number(minStock);
  if (description !== undefined) updatedFields.description = description;
  if (status) updatedFields.status = status;
  if (price !== undefined) updatedFields.price = Number(price);

  DB.updateInventoryItem(oldCode, updatedFields);

  DB.addAuditLog({
    userId: adminUser.id,
    userName: adminUser.name,
    action: 'INVENTORY_UPDATE',
    dateTime: new Date().toISOString(),
    prevValue: JSON.stringify(prevCopy),
    newValue: JSON.stringify({ ...prevCopy, ...updatedFields })
  });

  res.json(DB.getInventoryItems().find(i => i.code === oldCode));
});

// DELETE /api/inventory/:code (Admin only)
router.delete('/inventory/:code', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const code = req.params.code;
  const adminUser = (req as any).user;
  const item = DB.getInventoryItems().find(i => i.code === code);

  if (!item) {
    res.status(404).json({ error: 'Inventory item not found.' });
    return;
  }

  const deleted = DB.deleteInventoryItem(code);
  if (deleted) {
    DB.addAuditLog({
      userId: adminUser.id,
      userName: adminUser.name,
      action: 'INVENTORY_DELETE',
      dateTime: new Date().toISOString(),
      prevValue: JSON.stringify(item),
      newValue: 'DELETED'
    });
    res.json({ success: true, message: `Item "${item.name}" deleted successfully.` });
  } else {
    res.status(500).json({ error: 'Failed to delete item.' });
  }
});

// POST /api/inventory/stock-in (Admin only - Adds received stock entries)
router.post('/inventory/stock-in', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const { itemCode, quantity, remarks, reference } = req.body;
  const adminUser = (req as any).user;

  if (!itemCode || !quantity || Number(quantity) <= 0) {
    res.status(400).json({ error: 'Specify item code and valid positive quantity received.' });
    return;
  }

  const items = DB.getInventoryItems();
  const item = items.find(i => i.code === itemCode);
  if (!item) {
    res.status(404).json({ error: 'Target item code not found in Catalog.' });
    return;
  }

  const prevStock = item.currentStock;
  const addQty = Number(quantity);
  const newStock = prevStock + addQty;

  const tx: StockTransaction = {
    id: 'TX-' + Math.floor(Math.random() * 10000000),
    itemCode,
    type: 'IN',
    quantity: addQty,
    reference: reference || 'STOCK_RECEIVED_RESTOCK',
    date: new Date().toISOString(),
    remarks: remarks || 'Restock received by central store.',
    user: adminUser.email,
    prevStock,
    newStock
  };

  DB.addTransaction(tx);

  DB.addAuditLog({
    userId: adminUser.id,
    userName: adminUser.name,
    action: 'INVENTORY_STOCK_IN',
    dateTime: new Date().toISOString(),
    prevValue: `Current stock: ${prevStock}`,
    newValue: `Received ${addQty} more. New stock: ${newStock}`
  });

  res.json({ success: true, transaction: tx, currentStock: newStock });
});

// GET /api/inventory/transactions (Admin only - Stock mouvement ledger)
router.get('/inventory/transactions', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const txs = DB.getStockTransactions();
  // Sort by date descending
  const sorted = [...txs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  res.json(sorted);
});


// -------------------------------------------------------------------
// REQUISITION ENDPOINTS
// -------------------------------------------------------------------

// GET /api/requisitions (Common - returns full list for admins, personal list for users)
router.get('/requisitions', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const reqs = DB.getRequisitions();

  let filtered = [...reqs];
  if (getInventoryRole(user) !== 'admin') {
    filtered = reqs.filter(r => r.userId === user.id);
  }

  // Sort by date descending
  filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  res.json(filtered);
});

// POST /api/requisitions (Creates custom requisition with multiple items)
router.post('/requisitions', authenticateToken, (req: Request, res: Response): void => {
  const { items, remarks } = req.body;
  const user = (req as any).user;

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Please enter at least one stationery item.' });
    return;
  }

  // Double-check items exist and quantities are positive integers
  const activeCatalog = DB.getInventoryItems();
  const requisitionItems: RequisitionItem[] = [];

  for (const requestedItem of items) {
    const { itemCode, requestedQty } = requestedItem;
    if (!itemCode || !requestedQty || Number(requestedQty) <= 0) {
       res.status(400).json({ error: 'Each requisitioned line must have itemCode and quantity > 0.' });
       return;
    }

    const catalogItem = activeCatalog.find(i => i.code === itemCode && i.status === 'active');
    if (!catalogItem) {
      res.status(400).json({ error: `Item ${itemCode} is either unavailable or inactive.` });
      return;
    }

    requisitionItems.push({
      itemCode: catalogItem.code,
      itemName: catalogItem.name,
      category: catalogItem.category,
      unit: catalogItem.unit,
      requestedQty: Number(requestedQty),
      approvedQty: 0, // determined during approval workflow
      issuedQty: 0,
      status: 'pending' as const
    });
  }

  const newReq = {
    id: 'REQ-' + (1000 + DB.getRequisitions().length + 1), // Human readable progressive numbers
    userId: user.id,
    userName: user.name,
    userDepartment: user.department,
    date: new Date().toISOString(),
    status: 'pending' as RequisitionStatus,
    items: requisitionItems,
    remarks: remarks || ''
  };

  DB.addRequisition(newReq);

  // Write audit trail log
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'REQUISITION_SUBMITTED',
    dateTime: new Date().toISOString(),
    prevValue: 'Draft',
    newValue: `Submitted Requisition ${newReq.id} containing ${requisitionItems.length} items.`
  });

  // Notify admins
  const admins = DB.getUsers().filter(u => u.role === 'admin');
  for (const admin of admins) {
    DB.addNotification({
      userId: admin.id,
      title: 'New Requisition Submitted',
      message: `${user.name} (${user.department}) submitted a new requisition ${newReq.id} for ${requisitionItems.length} items.`,
      date: new Date().toISOString(),
      read: false,
      type: 'in_app',
      triggeredBy: user.name
    });
  }

  res.status(201).json(newReq);
});


// POST /api/requisitions/:id/approve (Admin decision interface with line-level approval & quantity flexibility)
router.post('/requisitions/:id/approve', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const reqId = req.params.id;
  const adminUser = (req as any).user;
  const { itemDecisions, remarks } = req.body; 
  // itemDecisions: Array of { itemCode: string, approvedQty: number, status: 'approved' | 'rejected', remarks: string }

  const requisitions = DB.getRequisitions();
  const requisition = requisitions.find(r => r.id === reqId);

  if (!requisition) {
    res.status(404).json({ error: 'Requisition not found.' });
    return;
  }

  if (requisition.status !== 'pending') {
    res.status(400).json({ error: `Requisition ${reqId} is already processed (Status: ${requisition.status}).` });
    return;
  }

  const itemsList = DB.getInventoryItems();
  let anyApproved = false;
  let anyRejected = false;
  let summaryLogs: string[] = [];

  // Mutator - update line items in this requisition
  const processedItems = requisition.items.map((lineItem) => {
    // Locate admin decision for this exact item matching itemCode
    const decision = itemDecisions?.find((d: any) => d.itemCode === lineItem.itemCode);

    if (!decision) {
      // If admin didn't send decision, retain draft values (auto-reject or keep pending - standardizing to reject for high friction audit)
      return {
        ...lineItem,
        status: 'rejected' as const,
        approvedQty: 0,
        issuedQty: 0,
        approvedBy: adminUser.email,
        approvalDate: new Date().toISOString(),
        remarks: 'No action taken during evaluation.'
      };
    }

    const requestedVal = lineItem.requestedQty;
    const finalApprovedQty = decision.status === 'rejected' ? 0 : Number(decision.approvedQty);

    lineItem.approvedQty = finalApprovedQty;
    lineItem.issuedQty = finalApprovedQty; // immediately issued upon approval
    lineItem.status = decision.status;
    lineItem.remarks = decision.remarks || '';
    lineItem.approvedBy = adminUser.email;
    lineItem.approvalDate = new Date().toISOString();

    if (decision.status === 'approved') {
      anyApproved = true;

      // Handle stock reduction transaction
      if (finalApprovedQty > 0) {
        const itemObj = itemsList.find(i => i.code === lineItem.itemCode);
        const prevStockCount = itemObj ? itemObj.currentStock : 0;
        const newStockCount = prevStockCount - finalApprovedQty;

        // Add Ledger entry
        DB.addTransaction({
          id: 'TX-' + Math.floor(Math.random() * 10000000),
          itemCode: lineItem.itemCode,
          type: 'OUT',
          quantity: finalApprovedQty,
          reference: requisition.id,
          date: new Date().toISOString(),
          remarks: `Issued to ${requisition.userName} (${requisition.userDepartment}) via request ${requisition.id}. ${decision.remarks ? 'Remarks: ' + decision.remarks : ''}`,
          user: adminUser.email,
          prevStock: prevStockCount,
          newStock: newStockCount
        });
      }

      // Log quantity changes if they differ
      if (requestedVal !== finalApprovedQty) {
        const messageString = `Requested quantity changed from ${requestedVal} to ${finalApprovedQty} by Admin on ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`;
        summaryLogs.push(messageString);
        DB.addAuditLog({
          userId: adminUser.id,
          userName: adminUser.name,
          action: 'REQUISITION_QUANTITY_ADJUST',
          dateTime: new Date().toISOString(),
          prevValue: `${lineItem.itemName} request Qty: ${requestedVal}`,
          newValue: messageString
        });
      }
    } else {
      anyRejected = true;
    }

    return lineItem;
  });

  // Calculate high-level status of entire requisition card
  let finalStatus: RequisitionStatus = 'pending';
  if (anyApproved && anyRejected) {
    finalStatus = 'partially_approved';
  } else if (anyApproved) {
    finalStatus = 'issued'; // "issued" as items are deducted from stock and dispatched here
  } else {
    finalStatus = 'rejected';
  }

  requisition.items = processedItems;
  requisition.status = finalStatus;
  requisition.remarks = remarks || '';
  requisition.approvedBy = adminUser.email;
  requisition.approvalDate = new Date().toISOString();

  DB.save();

  // Audit of overall approval action
  DB.addAuditLog({
    userId: adminUser.id,
    userName: adminUser.name,
    action: `REQUISITION_${finalStatus.toUpperCase()}`,
    dateTime: new Date().toISOString(),
    prevValue: 'Pending',
    newValue: `Requisition ${requisition.id} processed to "${finalStatus}" status.`
  });

  // Send notifications to the user who requested
  const messageOutcome = finalStatus === 'issued' 
    ? `Your request ${requisition.id} has been fully approved & items have been issued.`
    : finalStatus === 'partially_approved'
    ? `Your request ${requisition.id} was partially approved with quantity adjustments. Please look at details.`
    : `Your request ${requisition.id} was rejected. Reason: ${remarks || 'Not specified'}`;

  DB.addNotification({
    userId: requisition.userId,
    title: `Requisition Status Changed: ${finalStatus.toUpperCase().replace('_', ' ')}`,
    message: messageOutcome,
    date: new Date().toISOString(),
    read: false,
    type: 'both', // represents email + in_app simulated notifications
    triggeredBy: adminUser.name
  });

  res.json({
    success: true,
    requisition,
    quantityChanges: summaryLogs
  });
});


// -------------------------------------------------------------------
// REPORTS ENDPOINT (Admin Only)
// -------------------------------------------------------------------

router.get('/reports/summary', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const items = DB.getInventoryItems();
  const txs = DB.getStockTransactions();
  const reqs = DB.getRequisitions();

  // Total items counts
  const totalItemsCount = items.length;

  // Active items
  const activeItemsCount = items.filter(i => i.status === 'active').length;

  // Low stock items list (items strictly below minStock safety level)
  const lowStockItems = items.filter(i => i.currentStock < i.minStock);

  // Total current value of active stock (currentStock * active unit price)
  const totalStockValue = items.reduce((acc, item) => acc + (item.currentStock * (item.price || 5.0)), 0);

  // Requisitions counts by status
  const pendingCount = reqs.filter(r => r.status === 'pending').length;
  const approvedCount = reqs.filter(r => r.status === 'approved' || r.status === 'partially_approved').length;
  const issuedCount = reqs.filter(r => r.status === 'issued').length;

  // Compile consumption by Category data
  const categoryConsumptionMap: Record<string, number> = {};
  
  // Compile monthly consumption (Stock Out volume over the last month)
  // Let's count totals per item code for the OUT tx
  const itemOutQtyMap: Record<string, number> = {};
  const ledgerOutTxs = txs.filter(tx => tx.type === 'OUT');

  // Gather consumption details group by category / items
  for (const item of items) {
    categoryConsumptionMap[item.category] = 0;
    itemOutQtyMap[item.code] = 0;
  }

  for (const t of ledgerOutTxs) {
    const item = items.find(i => i.code === t.itemCode);
    if (item) {
      categoryConsumptionMap[item.category] = (categoryConsumptionMap[item.category] || 0) + t.quantity;
      itemOutQtyMap[t.itemCode] = (itemOutQtyMap[t.itemCode] || 0) + t.quantity;
    }
  }

  const categoryConsumption = Object.entries(categoryConsumptionMap).map(([category, value]) => ({
    category,
    value
  }));

  const itemConsumption = Object.entries(itemOutQtyMap).map(([code, value]) => {
     const i = items.find(item => item.code === code);
     return {
       code,
       name: i ? i.name : code,
       value
     };
  }).filter(v => v.value > 0).sort((a,b) => b.value - a.value);

  res.json({
    totalItemsCount,
    activeItemsCount,
    lowStockCount: lowStockItems.length,
    lowStockItems,
    totalStockValue,
    pendingCount,
    approvedCount,
    issuedCount,
    categoryConsumption,
    itemConsumption,
    totalInventory: items.reduce((acc, item) => acc + item.currentStock, 0),
    stockValue: Math.round(totalStockValue),
    pendingRequests: pendingCount,
    lowStockAlerts: lowStockItems.length
  });
});

// GET /api/reports/monthly-store (Compiles deep inventory reports over current stored history)
router.get('/reports/monthly-store', authenticateToken, requireInventoryAdmin, (req: Request, res: Response): void => {
  const items = DB.getInventoryItems();
  const txs = DB.getStockTransactions();
  const requisitions = DB.getRequisitions();
  const users = DB.getUsers();
  const departments = DB.getDepartments();

  const allUsers = Array.from(new Set(users.map(u => u.name).filter(Boolean))).sort();
  const allDepartments = Array.from(new Set(departments.map(d => d.name).filter(Boolean))).sort();

  // 1. Inventory Consumption (Opening, Received, Issued, Closing per item)
  const inventoryConsumptionReport = items.map((item) => {
    // Total Received (IN Transactions)
    const received = txs
      .filter(t => t.itemCode === item.code && t.type === 'IN')
      .reduce((sum, t) => sum + t.quantity, 0);

    // Total Issued (OUT Transactions)
    const issued = txs
      .filter(t => t.itemCode === item.code && t.type === 'OUT')
      .reduce((sum, t) => sum + t.quantity, 0);

    // Opening Stock = Closing Stock (currentStock) - Received + Issued
    const openingStock = Math.max(0, item.currentStock - received + issued);

    return {
      itemCode: item.code,
      itemName: item.name,
      category: item.category,
      unit: item.unit,
      openingStock,
      receivedQuantity: received,
      issuedQuantity: issued,
      closingStock: item.currentStock,
      isLowStock: item.currentStock < item.minStock
    };
  });

  // 2. Requisition Report (date, employee, department, items, rates, stats)
  const requisitionReport: any[] = [];
  for (const r of requisitions) {
    for (const item of r.items) {
      requisitionReport.push({
        id: r.id,
        date: r.date,
        employeeName: r.userName,
        department: r.userDepartment,
        itemCode: item.itemCode,
        itemName: item.itemName,
        requestedQty: item.requestedQty,
        approvedQty: item.approvedQty,
        status: item.status,
        overallStatus: r.status,
        remarks: item.remarks || r.remarks || ''
      });
    }
  }

  // 3. Low Stock Report
  const lowStockReport = items
    .filter(i => i.currentStock < i.minStock)
    .map(i => ({
      itemCode: i.code,
      itemName: i.name,
      category: i.category,
      currentStock: i.currentStock,
      minStock: i.minStock,
      shortage: i.minStock - i.currentStock,
      unit: i.unit
    }));

  // 4. Department-wise Consumption
  const departmentConsumptionMap: Record<string, Record<string, { name: string, quantity: number }>> = {};
  
  // Fill from issued requisitions
  const issuedReqs = requisitions.filter(r => r.status === 'issued' || r.status === 'partially_approved');
  for (const r of issuedReqs) {
    const dept = r.userDepartment;
    if (!departmentConsumptionMap[dept]) {
      departmentConsumptionMap[dept] = {};
    }

    for (const item of r.items) {
      if (item.status === 'approved' && item.approvedQty > 0) {
        if (!departmentConsumptionMap[dept][item.itemCode]) {
          departmentConsumptionMap[dept][item.itemCode] = {
            name: item.itemName,
            quantity: 0
          };
        }
        departmentConsumptionMap[dept][item.itemCode].quantity += item.approvedQty;
      }
    }
  }

  const departmentConsumptionReport: any[] = [];
  for (const [deptName, itemsMap] of Object.entries(departmentConsumptionMap)) {
    for (const [itemCode, detail] of Object.entries(itemsMap)) {
      departmentConsumptionReport.push({
        departmentName: deptName,
        itemCode,
        itemName: detail.name,
        quantityConsumed: detail.quantity
      });
    }
  }

  // 5. User-wise Consumption
  const userConsumptionMap: Record<string, { name: string, itemsList: Record<string, { name: string, quantity: number }> }> = {};
  
  for (const r of issuedReqs) {
    const uName = r.userName;
    const uId = r.userId;
    if (!userConsumptionMap[uId]) {
      userConsumptionMap[uId] = {
        name: uName,
        itemsList: {}
      };
    }

    for (const item of r.items) {
      if (item.status === 'approved' && item.approvedQty > 0) {
        if (!userConsumptionMap[uId].itemsList[item.itemCode]) {
          userConsumptionMap[uId].itemsList[item.itemCode] = {
            name: item.itemName,
            quantity: 0
          };
        }
        userConsumptionMap[uId].itemsList[item.itemCode].quantity += item.approvedQty;
      }
    }
  }

  const userConsumptionReport: any[] = [];
  for (const [uId, data] of Object.entries(userConsumptionMap)) {
    const itemsConcatenated = Object.entries(data.itemsList).map(([code, d]) => `${d.name} (${d.quantity})`).join(', ');
    const totalQty = Object.values(data.itemsList).reduce((sum, d) => sum + d.quantity, 0);

    userConsumptionReport.push({
      employeeId: uId,
      employeeName: data.name,
      itemsReceived: itemsConcatenated || 'None',
      totalQuantity: totalQty
    });
  }

  res.json({
    inventoryConsumptionReport,
    requisitionReport,
    lowStockReport,
    departmentConsumptionReport,
    userConsumptionReport,
    allUsers,
    allDepartments
  });
});


// -------------------------------------------------------------------
// AUDIT LOGS ENDPOINTS (Admin Only)
// -------------------------------------------------------------------

router.get('/audit-logs', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const logs = DB.getAuditLogs();
  const sorted = [...logs].sort((a,b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
  res.json(sorted);
});


// -------------------------------------------------------------------
// NOTIFICATIONS ENDPOINTS
// -------------------------------------------------------------------

router.get('/notifications', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const notifs = DB.getNotifications();

  const isAnyAdmin = user.role === 'admin' || getInventoryRole(user) === 'admin' || getCarPoolRole(user) === 'admin' || getStaffDirectoryRole(user) === 'admin';

  // Filters notifications either dedicated to the user, marked "all" for admins, or general
  const filtered = notifs.filter(n => {
    if (n.userId === user.id) return true;
    if (n.userId === 'all' && isAnyAdmin) return true;
    return false;
  });

  filtered.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  res.json(filtered);
});

router.put('/notifications/:id/read', authenticateToken, (req: Request, res: Response): void => {
  const notifId = req.params.id;
  const user = (req as any).user;
  const notifs = DB.getNotifications();

  const isAnyAdmin = user.role === 'admin' || getInventoryRole(user) === 'admin' || getCarPoolRole(user) === 'admin' || getStaffDirectoryRole(user) === 'admin';

  const notif = notifs.find(n => n.id === notifId && (n.userId === user.id || (n.userId === 'all' && isAnyAdmin)));
  
  if (!notif) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }

  notif.read = true;
  DB.save();
  res.json({ success: true, notification: notif });
});

router.put('/notifications/read-all', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const notifs = DB.getNotifications();

  const isAnyAdmin = user.role === 'admin' || getInventoryRole(user) === 'admin' || getCarPoolRole(user) === 'admin' || getStaffDirectoryRole(user) === 'admin';

  let count = 0;
  for (const n of notifs) {
    if ((n.userId === user.id || (n.userId === 'all' && isAnyAdmin)) && !n.read) {
      n.read = true;
      count++;
    }
  }

  if (count > 0) {
    DB.save();
  }

  res.json({ success: true, markedCount: count });
});

// -------------------------------------------------------------------
// VEHICLE & CAR POOL ENDPOINTS
// -------------------------------------------------------------------

// GET /api/vehicles
router.get('/vehicles', authenticateToken, (req: Request, res: Response): void => {
  res.json(DB.getVehicles());
});

// POST /api/vehicles (Admin only - register new car)
router.post('/vehicles', authenticateToken, requireCarPoolAdmin, (req: Request, res: Response): void => {
  const { id, details, seatingCapacity, assetGroup } = req.body;
  if (!id || !details || !seatingCapacity) {
    res.status(400).json({ error: 'Please supply Asset ID, Details and Seating Capacity.' });
    return;
  }

  try {
    const newVehicle = DB.addVehicle({
      id,
      assetGroup: assetGroup || 'Vehicle',
      details,
      seatingCapacity: Number(seatingCapacity),
      status: 'available'
    });

    DB.addAuditLog({
      userId: (req as any).user.id,
      userName: (req as any).user.name,
      action: 'VEHICLE_REGISTER',
      dateTime: new Date().toISOString(),
      prevValue: 'None',
      newValue: `Registered vehicle asset: ${id} (${details})`
    });

    res.json({ success: true, vehicle: newVehicle });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to register fleet asset.' });
  }
});

// PUT /api/vehicles/:id (Admin only)
router.put('/vehicles/:id', authenticateToken, requireCarPoolAdmin, (req: Request, res: Response): void => {
  const { id } = req.params;
  const { status, seatingCapacity, details } = req.body;
  
  if (status) {
    DB.updateVehicleStatus(id, status);
  }
  
  const vehicles = DB.getVehicles();
  const index = vehicles.findIndex(v => v.id === id);
  if (index !== -1) {
    if (seatingCapacity !== undefined) {
      vehicles[index].seatingCapacity = Number(seatingCapacity);
    }
    if (details !== undefined) {
      vehicles[index].details = details;
    }
    DB.save();
  }
  
  res.json({ success: true, vehicle: DB.getVehicles().find(v => v.id === id) });
});

// DELETE /api/vehicles/:id (Admin only)
router.delete('/vehicles/:id', authenticateToken, requireCarPoolAdmin, (req: Request, res: Response): void => {
  const { id } = req.params;
  
  const target = DB.getVehicles().find(v => v.id === id);
  if (!target) {
    res.status(404).json({ error: 'Vehicle asset not found.' });
    return;
  }

  const success = DB.deleteVehicle(id);
  if (success) {
    DB.addAuditLog({
      userId: (req as any).user.id,
      userName: (req as any).user.name,
      action: 'VEHICLE_DELETE',
      dateTime: new Date().toISOString(),
      prevValue: id,
      newValue: 'DELETED'
    });
    res.json({ success: true, message: `Vehicle ${id} successfully removed from roster.` });
  } else {
    res.status(500).json({ error: 'Failed to delete vehicle asset.' });
  }
});

// GET /api/vehicles/bookings
router.get('/vehicles/bookings', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const bookings = DB.getVehicleBookings();
  
  if (getCarPoolRole(user) === 'admin') {
    res.json(bookings);
  } else {
    // Return user-specific bookings
    res.json(bookings.filter(b => b.userId === user.id));
  }
});

// POST /api/vehicles/bookings
router.post('/vehicles/bookings', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { 
    vehicleId, 
    purpose, 
    destination, 
    fromLocation, 
    toLocation, 
    travelType, 
    startDate, 
    endDate, 
    startTime, 
    endTime, 
    remarks 
  } = req.body;
  
  const finalFrom = fromLocation || 'Dhaka Office';
  const finalTo = toLocation || destination || 'Unknown Destination';
  const finalTravelType = travelType || 'inside_dhaka';

  if (!vehicleId || !purpose || !finalTo || !startDate || !endDate || !startTime || !endTime) {
    res.status(400).json({ error: 'Please fill in all booking fields.' });
    return;
  }
  
  const vehicles = DB.getVehicles();
  const vehicle = vehicles.find(v => v.id === vehicleId);
  if (!vehicle) {
    res.status(404).json({ error: 'Requested vehicle not registered.' });
    return;
  }
  
  const newBooking = DB.addVehicleBooking({
    vehicleId,
    vehicleDetails: vehicle.details,
    userId: user.id,
    userName: user.name,
    userDepartment: user.department,
    purpose,
    fromLocation: finalFrom,
    toLocation: finalTo,
    destination: finalTo,
    travelType: finalTravelType,
    startDate,
    endDate,
    startTime,
    endTime,
    status: 'pending',
    remarks,
    createdAt: new Date().toISOString()
  });

  // Notify admins
  const admins = DB.getUsers().filter(u => getCarPoolRole(u) === 'admin');
  for (const admin of admins) {
    DB.addNotification({
      userId: admin.id,
      title: 'New Vehicle Pool Request',
      message: `${user.name} (${user.department}) has requested the vehicle ${vehicle.id} from "${finalFrom}" to "${finalTo}" (${finalTravelType === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'}) on ${startDate}.`,
      date: new Date().toISOString(),
      read: false,
      type: 'in_app'
    });
  }

  // Create an Audit Log
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'VEHICLE_BOOKING_REQUEST',
    dateTime: new Date().toISOString(),
    prevValue: 'None',
    newValue: `Requested vehicle ${vehicleId} (id: ${newBooking.id})`
  });

  res.json({ success: true, booking: newBooking });
});

// PUT /api/vehicles/bookings/:idStatus (Update Status)
router.put('/vehicles/bookings/:idStatus', authenticateToken, (req: Request, res: Response): void => {
  const { idStatus } = req.params;
  const user = (req as any).user;
  const { status, remarks } = req.body; // approved, rejected, cancelled, completed
  
  if (!status) {
    res.status(400).json({ error: 'Status is required.' });
    return;
  }
  
  const bookings = DB.getVehicleBookings();
  const booking = bookings.find(b => b.id === idStatus);
  if (!booking) {
    res.status(404).json({ error: 'Vehicle booking not found.' });
    return;
  }
  
  // Security guard: Non-admin can only cancels their own request
  if (getCarPoolRole(user) !== 'admin') {
    if (booking.userId !== user.id) {
      res.status(403).json({ error: 'Unauthorized to modify other user bookings.' });
      return;
    }
    if (status !== 'cancelled') {
      res.status(400).json({ error: 'Non-admins can only cancel pending booking requests.' });
      return;
    }
  }
  
  const previousStatus = booking.status;
  const updatePayload: Partial<VehicleBooking> = { status };
  
  if (getCarPoolRole(user) === 'admin') {
    updatePayload.approvedBy = user.name;
    updatePayload.approvalDate = new Date().toISOString();
  }
  
  if (remarks) {
    updatePayload.remarks = remarks;
  }
  
  const success = DB.updateVehicleBooking(idStatus, updatePayload);
  if (!success) {
    res.status(500).json({ error: 'Failed to update vehicle record status.' });
    return;
  }
  
  // Trigger user notification
  DB.addNotification({
    userId: booking.userId,
    title: `Vehicle Request ${status.toUpperCase()}`,
    message: `Your booking request for ${booking.vehicleId} on ${booking.startDate} was marked as ${status} by ${user.name}. ${remarks ? 'Reason: ' + remarks : ''}`,
    date: new Date().toISOString(),
    read: false,
    type: 'in_app'
  });

  // Create an Audit Log
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: `VEHICLE_BOOKING_${status.toUpperCase()}`,
    dateTime: new Date().toISOString(),
    prevValue: previousStatus,
    newValue: status
  });
  
  res.json({ success: true, booking: DB.getVehicleBookings().find(b => b.id === idStatus) });
});

// -------------------------------------------------------------------
// GOOGLE DRIVE BACKUP & EXTENSION FUNCTIONS
// -------------------------------------------------------------------

// Google Drive Upload helpers
async function refreshGoogleAccessToken(userId: string, refreshToken: string): Promise<string> {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!googleClientId || !googleClientSecret) {
    throw new Error('Google OAuth credentials are not configured on the server.');
  }

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: googleClientId,
      client_secret: googleClientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    }).toString()
  });

  if (!tokenResponse.ok) {
    const errText = await tokenResponse.text();
    throw new Error(`Failed to refresh Google access token: ${errText}`);
  }

  const tokenData = await tokenResponse.json() as any;
  const newAccessToken = tokenData.access_token;
  if (!newAccessToken) {
    throw new Error('Google token refresh did not return an access token.');
  }

  // Update in DB
  const users = DB.getUsers();
  const dbUser = users.find(u => u.id === userId);
  if (dbUser) {
    dbUser.googleAccessToken = newAccessToken;
    if (tokenData.refresh_token) {
      dbUser.googleRefreshToken = tokenData.refresh_token;
    }
    DB.save();
  }

  return newAccessToken;
}

async function getOrCreateFolder(token: string): Promise<string> {
  const folderName = 'Bypass Boarding Passes';
  try {
    // Search for a folder with this name created by this app (drive.file scope restriction)
    const query = `name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (searchRes.ok) {
      const searchData = await searchRes.json() as any;
      if (searchData.files && searchData.files.length > 0) {
        console.log(`[Google Drive] Found existing folder '${folderName}' with ID: ${searchData.files[0].id}`);
        return searchData.files[0].id;
      }
    }

    // Try creating it if not found
    console.log(`[Google Drive] Folder '${folderName}' not found. Creating a new one...`);
    const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder'
      })
    });

    if (createRes.ok) {
      const createData = await createRes.json() as any;
      console.log(`[Google Drive] Successfully created '${folderName}' folder with ID: ${createData.id}`);
      return createData.id;
    } else {
      const errText = await createRes.text();
      console.error(`[Google Drive] Failed to create folder (status: ${createRes.status}):`, errText);
    }
  } catch (err) {
    console.error(`[Google Drive] Error in getOrCreateFolder:`, err);
  }

  // Fallback to 'root' if anything fails
  console.log(`[Google Drive] Falling back to 'root' folder.`);
  return 'root';
}

async function uploadToGoogleDrive(
  userId: string,
  fileName: string,
  contentType: string,
  fileBase64: string
): Promise<{ fileId: string; webViewLink?: string } | null> {
  const users = DB.getUsers();
  
  // Primary backup target: System Administrator (e.g. Tarik Aziz / tarikndc@gmail.com or any admin with tokens)
  const systemAdmin = users.find(u => 
    (u.email.toLowerCase() === 'tarikndc@gmail.com' || u.role === 'admin' || isSuperAdminEmail(u.email)) && 
    u.googleAccessToken
  );

  let accessToken = systemAdmin?.googleAccessToken;
  let refreshToken = systemAdmin?.googleRefreshToken;
  let tokenUserId = systemAdmin ? systemAdmin.id : userId;

  if (!accessToken) {
    // Fallback to the uploading user's personal Google credentials if system account is not linked yet
    const dbUser = users.find(u => u.id === userId);
    if (dbUser?.googleAccessToken) {
      accessToken = dbUser.googleAccessToken;
      refreshToken = dbUser.googleRefreshToken;
      tokenUserId = userId;
    }
  }

  if (!accessToken) {
    console.log(`[Google Drive] No valid Google Access Token found (either admin or user). Skipping Drive upload.`);
    return null;
  }

  // Convert base64 file data to Buffer
  let base64Content = fileBase64;
  if (fileBase64.startsWith('data:')) {
    const parts = fileBase64.split(';base64,');
    if (parts.length > 1) {
      base64Content = parts[1];
    }
  }
  const fileBuffer = Buffer.from(base64Content, 'base64');

  const makeUploadRequest = async (token: string): Promise<{ fileId: string; webViewLink?: string }> => {
    // Resolve folder dynamically (either find/create 'Bypass Boarding Passes' or fall back to 'root')
    const folderId = await getOrCreateFolder(token);

    // Step 1: Create file metadata
    const metadataRes = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: fileName,
        parents: [folderId]
      })
    });

    if (!metadataRes.ok) {
      const errText = await metadataRes.text();
      throw { status: metadataRes.status, message: errText };
    }

    const metadata = await metadataRes.json() as any;
    const createdFileId = metadata.id;

    // Step 2: Upload raw media body using PATCH
    const mediaRes = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${createdFileId}?uploadType=media`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': contentType
      },
      body: fileBuffer
    });

    if (!mediaRes.ok) {
      const errText = await mediaRes.text();
      throw { status: mediaRes.status, message: errText };
    }

    // Step 3: Get web view link
    const getRes = await fetch(`https://www.googleapis.com/drive/v3/files/${createdFileId}?fields=webViewLink`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    let webViewLink: string | undefined;
    if (getRes.ok) {
      const getMetadata = await getRes.json() as any;
      webViewLink = getMetadata.webViewLink;
    }

    return { fileId: createdFileId, webViewLink };
  };

  try {
    return await makeUploadRequest(accessToken);
  } catch (err: any) {
    if (err.status === 401 && refreshToken) {
      console.log(`[Google Drive] Token expired (401). Attempting refresh for token-owner ${tokenUserId}...`);
      try {
        const freshToken = await refreshGoogleAccessToken(tokenUserId, refreshToken);
        return await makeUploadRequest(freshToken);
      } catch (refreshErr: any) {
        console.error(`[Google Drive] Refresh and retry failed:`, refreshErr);
        return null;
      }
    } else {
      console.error(`[Google Drive] Upload failed:`, err);
      // Let's retry directly to the root folder of the user's Drive if custom folder upload failed
      try {
        console.log(`[Google Drive] Custom folder upload failed. Retrying direct upload to root folder...`);
        const makeRawRootRequest = async (token: string): Promise<{ fileId: string; webViewLink?: string }> => {
          const metadataRes = await fetch('https://www.googleapis.com/drive/v3/files', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              name: fileName,
              parents: ['root']
            })
          });

          if (!metadataRes.ok) {
            const errText = await metadataRes.text();
            throw { status: metadataRes.status, message: errText };
          }

          const metadata = await metadataRes.json() as any;
          const createdFileId = metadata.id;

          const mediaRes = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${createdFileId}?uploadType=media`, {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': contentType
            },
            body: fileBuffer
          });

          if (!mediaRes.ok) {
            const errText = await mediaRes.text();
            throw { status: mediaRes.status, message: errText };
          }

          const getRes = await fetch(`https://www.googleapis.com/drive/v3/files/${createdFileId}?fields=webViewLink`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          let webViewLink: string | undefined;
          if (getRes.ok) {
            const getMetadata = await getRes.json() as any;
            webViewLink = getMetadata.webViewLink;
          }

          return { fileId: createdFileId, webViewLink };
        };

        return await makeRawRootRequest(accessToken);
      } catch (rootErr) {
        console.error(`[Google Drive] Root folder retry also failed:`, rootErr);
        return null;
      }
    }
  }
}

// -------------------------------------------------------------------
// TICKET MANAGEMENT SYSTEM ENDPOINTS
// -------------------------------------------------------------------

// GET /api/tickets - Retrieve all tickets (Admins) or user specific tickets
router.get('/tickets', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const allTickets = DB.getTravelTickets();
  
  // Super admins and regular admins see everything
  if (user.role === 'admin' || isSuperAdminEmail(user.email)) {
    res.json(allTickets);
  } else {
    // Standard staff only see their own uploaded tickets
    const userTickets = allTickets.filter(t => t.userId === user.id);
    res.json(userTickets);
  }
});

// POST /api/tickets - Upload a boarding pass / ticket
router.post('/tickets', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;
  const { 
    fromLocation, 
    toLocation, 
    travelType, 
    startDate, 
    endDate, 
    uploadedFileName, 
    fileSize, 
    fileData, 
    contentType 
  } = req.body;

  if (!fromLocation || !toLocation || !travelType || !startDate || !fileData) {
    res.status(400).json({ error: 'Please submit all required fields: travel dates, destination points, and a ticket file.' });
    return;
  }

  // Exact rule check: File size up to 200KB (204800 bytes)
  if (fileSize > 200 * 1024) {
    res.status(400).json({ error: 'Upload restricted. Boarding pass/ticket files must not exceed 200KB.' });
    return;
  }

  // Auto rename formatting according to instructions: "Tarik Aziz DHK2CXB"
  const cleanName = user.name.trim();
  const cleanFrom = fromLocation.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cleanTo = toLocation.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  
  // Extract extension or decide it
  let ext = 'png';
  if (contentType?.includes('pdf')) ext = 'pdf';
  else if (contentType?.includes('jpeg') || contentType?.includes('jpg')) ext = 'jpg';
  else if (contentType?.includes('png')) ext = 'png';

  const suggestedName = `${cleanName} ${cleanFrom}2${cleanTo}.${ext}`;

  // Save base64 file to the local uploads directory
  const savedLocalPath = saveBase64ToFile(suggestedName, fileData);

  const newTicket: Omit<TravelTicket, 'id'> = {
    userId: user.id,
    userName: user.name,
    userDepartment: user.department || 'Shared',
    fromLocation: fromLocation.trim(),
    toLocation: toLocation.trim(),
    travelType,
    startDate,
    endDate: travelType === 'round_trip' ? endDate : undefined,
    uploadedFileName: suggestedName,
    fileSize,
    fileData: savedLocalPath,
    contentType: contentType || 'image/png',
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  try {
    const saved = DB.addTravelTicket(newTicket);
    
    // Upload to Google Drive folder asynchronously or inline
    let googleDriveFileId: string | undefined;
    let googleDriveUrl: string | undefined;
    
    try {
      const driveResult = await uploadToGoogleDrive(user.id, suggestedName, contentType || 'image/png', fileData);
      if (driveResult) {
        googleDriveFileId = driveResult.fileId;
        googleDriveUrl = driveResult.webViewLink;
        DB.updateTravelTicket(saved.id, { googleDriveFileId, googleDriveUrl });
        saved.googleDriveFileId = googleDriveFileId;
        saved.googleDriveUrl = googleDriveUrl;
      }
    } catch (driveErr: any) {
      console.error('[Google Drive] Boarding pass automatic backup failed:', driveErr);
    }
    
    // Add Audit Log
    DB.addAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'TICKET_UPLOADED',
      dateTime: new Date().toISOString(),
      prevValue: 'None',
      newValue: `Uploaded boarding ticket: ${suggestedName} (${(fileSize / 1024).toFixed(1)} KB)${googleDriveUrl ? ' (Backed up to Google Drive)' : ''}`
    });

    res.status(201).json(saved);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Server failed to save the uploaded travel ticket.' });
  }
});

// PATCH /api/tickets/:id - Approve or Reject a ticket
router.patch('/tickets/:id', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { id } = req.params;
  const { status, remarks } = req.body;

  if (user.role !== 'admin' && !isSuperAdminEmail(user.email)) {
    res.status(403).json({ error: 'Access denied. Administrative privileges are required.' });
    return;
  }

  if (status !== 'approved' && status !== 'rejected') {
    res.status(400).json({ error: 'Invalid operation status. Must be approved or rejected.' });
    return;
  }

  const tickets = DB.getTravelTickets();
  const ticket = tickets.find(t => t.id === id);
  if (!ticket) {
    res.status(404).json({ error: 'Boarding ticket not found.' });
    return;
  }

  const prevStatus = ticket.status;
  const success = DB.updateTravelTicket(id, {
    status,
    remarks,
    approvedBy: user.name,
    approvalDate: new Date().toISOString()
  });

  if (!success) {
    res.status(500).json({ error: 'Failed to write updated status to persistent store.' });
    return;
  }

  // Trigger Notification to ticket owner
  DB.addNotification({
    userId: ticket.userId,
    title: `Travel Ticket ${status === 'approved' ? 'Verified' : 'Rejected'}`,
    message: `Your travel boarding ticket from ${ticket.fromLocation} to ${ticket.toLocation} has been ${status} by ${user.name}.${remarks ? ' Remark: ' + remarks : ''}`,
    date: new Date().toISOString(),
    read: false,
    type: 'in_app'
  });

  // Audit Log
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: `TICKET_${status.toUpperCase()}`,
    dateTime: new Date().toISOString(),
    prevValue: prevStatus,
    newValue: status
  });

  res.json({ success: true, ticket: DB.getTravelTickets().find(t => t.id === id) });
});

// PUT /api/tickets/:id - Edit boarding pass metadata (Admin control)
router.put('/tickets/:id', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { id } = req.params;
  const { fromLocation, toLocation, travelType, startDate, endDate, status, remarks } = req.body;

  if (user.role !== 'admin' && !isSuperAdminEmail(user.email)) {
    res.status(403).json({ error: 'Access denied. Administrative privileges are required to perform records editing.' });
    return;
  }

  const tickets = DB.getTravelTickets();
  const ticket = tickets.find(t => t.id === id);
  if (!ticket) {
    res.status(404).json({ error: 'Boarding ticket target record not found.' });
    return;
  }

  const payload: Partial<TravelTicket> = {};
  if (fromLocation) payload.fromLocation = fromLocation.trim();
  if (toLocation) payload.toLocation = toLocation.trim();
  if (travelType) payload.travelType = travelType;
  if (startDate) payload.startDate = startDate;
  
  if (travelType === 'round_trip') {
    if (endDate) payload.endDate = endDate;
  } else {
    payload.endDate = undefined;
  }
  
  if (status) payload.status = status;
  if (remarks !== undefined) payload.remarks = remarks;

  // Auto-rename compliance file matching the structure if locations changed or travel type changed!
  if (fromLocation || toLocation || travelType) {
    const finalFrom = (fromLocation || ticket.fromLocation).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const finalTo = (toLocation || ticket.toLocation).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    
    let ext = 'png';
    if (ticket.contentType?.includes('pdf') || ticket.uploadedFileName.toLowerCase().endsWith('.pdf')) ext = 'pdf';
    else if (ticket.contentType?.includes('jpeg') || ticket.contentType?.includes('jpg') || ticket.uploadedFileName.toLowerCase().endsWith('.jpg') || ticket.uploadedFileName.toLowerCase().endsWith('.jpeg')) ext = 'jpg';
    
    const newSuggestedName = `${ticket.userName.trim()} ${finalFrom}2${finalTo}.${ext}`;
    payload.uploadedFileName = newSuggestedName;

    // Rename physical file on disk if it exists
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const oldPath = path.join(uploadsDir, ticket.uploadedFileName);
    const newPath = path.join(uploadsDir, newSuggestedName);
    if (fs.existsSync(oldPath) && oldPath !== newPath) {
      try {
        fs.renameSync(oldPath, newPath);
        payload.fileData = `/uploads/${newSuggestedName}`;
      } catch (err) {
        console.error('[Upload System] Failed to rename physical file:', err);
      }
    }
  }

  const success = DB.updateTravelTicket(id, payload);
  if (!success) {
    res.status(500).json({ error: 'Failed writing ticket amendment updates to persistent registers.' });
    return;
  }

  // Trigger Notification to ticket owner on modification
  DB.addNotification({
    userId: ticket.userId,
    title: `Travel Ticket details amended by board`,
    message: `Your travel ticket from ${ticket.fromLocation} to ${ticket.toLocation} has had details adjusted by administrator ${user.name}.`,
    date: new Date().toISOString(),
    read: false,
    type: 'in_app'
  });

  // Audit register index
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'TICKET_UPDATED',
    dateTime: new Date().toISOString(),
    prevValue: `Ticket ID: ${id} State: ${ticket.status}`,
    newValue: `Modified details for ${ticket.userName}'s ticket.`
  });

  res.json({ success: true, ticket: DB.getTravelTickets().find(t => t.id === id) });
});

// DELETE /api/tickets/:id - Delete / Cancel ticket upload
router.delete('/tickets/:id', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { id } = req.params;

  const tickets = DB.getTravelTickets();
  const ticket = tickets.find(t => t.id === id);
  if (!ticket) {
    res.status(404).json({ error: 'Boarding ticket not found.' });
    return;
  }

  // Guards: Can delete if admin OR if owner of the ticket
  if (user.role !== 'admin' && !isSuperAdminEmail(user.email) && ticket.userId !== user.id) {
    res.status(403).json({ error: 'Access denied. You can only delete your own boarding pass uploads.' });
    return;
  }

  const success = DB.deleteTravelTicket(id);
  if (!success) {
    res.status(500).json({ error: 'Failed to remove ticket record from disk.' });
    return;
  }

  // Delete physical file from uploads folder
  const uploadsDir = path.join(process.cwd(), 'uploads');
  const filePath = path.join(uploadsDir, ticket.uploadedFileName);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error('[Upload System] Failed to delete physical ticket file:', err);
    }
  }

  // Audit Log
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'TICKET_DELETED',
    dateTime: new Date().toISOString(),
    prevValue: ticket.uploadedFileName,
    newValue: 'Record permanently removed'
  });

  res.json({ success: true });
});

// GET /api/db/export - Export database as full JSON download
router.get('/db/export', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  try {
    const data = DB.load();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="ide_logistics_database_backup.json"');
    res.send(JSON.stringify(data, null, 2));
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to read database file for backup.' });
  }
});

// POST /api/db/restore - Restore database from uploaded JSON payload
router.post('/db/restore', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const backupData = req.body;

  if (!backupData) {
    res.status(400).json({ error: 'No backup data provided in request body.' });
    return;
  }

  const success = DB.restoreBackup(backupData);
  if (!success) {
    res.status(400).json({ error: 'Invalid database backup schema. Missing critical tables like users, departments or inventory.' });
    return;
  }

  // Audit register
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'DB_RESTORE',
    dateTime: new Date().toISOString(),
    prevValue: 'Active DB',
    newValue: 'Full database restored from uploaded JSON backup file.'
  });

  res.json({ success: true, message: 'Database restored successfully!' });
});

// -------------------------------------------------------------------
// MEMORANDUM OF UNDERSTANDING (MoU) ENDPOINTS
// -------------------------------------------------------------------

// GET /api/mous - Retrieve all MoUs (all authenticated users have access)
router.get('/mous', authenticateToken, (req: Request, res: Response): void => {
  const allMoUs = DB.getMoUs();
  res.json(allMoUs);
});

// POST /api/mous - Upload/Create a new MoU (requires Admin)
router.post('/mous', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const {
    title,
    refNumber,
    party1,
    party2,
    authorizedSignatories,
    effectiveDate,
    expirationDate,
    terminationNoticePeriod,
    summary,
    region,
    beneficiaries,
    cooperationAreas,
    associatedProjects,
    fundingStatus,
    ipBranding,
    uploadedFileName,
    fileSize,
    fileData,
    contentType
  } = req.body;

  if (
    !title ||
    !refNumber ||
    !party1 ||
    !party2 ||
    !effectiveDate ||
    !expirationDate ||
    !summary ||
    !region ||
    !cooperationAreas ||
    !fundingStatus ||
    !fileData
  ) {
    res.status(400).json({ error: 'Please submit all mandatory fields and the actual MoU PDF file.' });
    return;
  }

  // strict PDF format
  const extension = 'pdf';
  const suggestedName = `MoU_${party1.replace(/\s+/g, '_')}_${party2.replace(/\s+/g, '_')}_${refNumber.replace(/[^a-zA-Z0-9]/g, '_')}.${extension}`;

  // Save the base64 MoU file physically to the local uploads directory
  const savedLocalPath = saveBase64ToFile(suggestedName, fileData);

  const newMoU: Omit<MoU, 'id'> = {
    title: title.trim(),
    refNumber: refNumber.trim(),
    party1: party1.trim(),
    party2: party2.trim(),
    authorizedSignatories: authorizedSignatories?.trim() || undefined,
    effectiveDate,
    expirationDate,
    terminationNoticePeriod: terminationNoticePeriod?.trim() || undefined,
    summary: summary.trim(),
    region: region.trim(),
    beneficiaries: beneficiaries?.trim() || undefined,
    cooperationAreas: cooperationAreas.trim(),
    associatedProjects: associatedProjects?.trim() || undefined,
    fundingStatus: fundingStatus.trim(),
    ipBranding: ipBranding?.trim() || undefined,
    uploadedFileName: suggestedName,
    fileSize,
    fileData: savedLocalPath,
    contentType: contentType || 'application/pdf',
    createdBy: user.email,
    createdByUserName: user.name,
    createdAt: new Date().toISOString()
  };

  try {
    const saved = DB.addMoU(newMoU);

    // Audit register
    DB.addAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'MOU_UPLOADED',
      dateTime: new Date().toISOString(),
      prevValue: 'None',
      newValue: `Uploaded MoU: [Ref: ${refNumber}] "${title}" between ${party1} and ${party2}`
    });

    res.status(201).json(saved);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to save Memorandum of Understanding.' });
  }
});

// Edit/update MoU
router.put('/mous/:id', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { id } = req.params;
  const mous = DB.getMoUs();
  const index = mous.findIndex(m => m.id === id);

  if (index === -1) {
    res.status(404).json({ error: 'MoU record not found.' });
    return;
  }

  const existing = mous[index];
  const {
    title,
    refNumber,
    party1,
    party2,
    authorizedSignatories,
    effectiveDate,
    expirationDate,
    terminationNoticePeriod,
    summary,
    region,
    beneficiaries,
    cooperationAreas,
    associatedProjects,
    fundingStatus,
    ipBranding,
    uploadedFileName,
    fileSize,
    fileData,
    contentType
  } = req.body;

  const updated: Partial<MoU> = {
    title: title !== undefined ? title.trim() : existing.title,
    refNumber: refNumber !== undefined ? refNumber.trim() : existing.refNumber,
    party1: party1 !== undefined ? party1.trim() : existing.party1,
    party2: party2 !== undefined ? party2.trim() : existing.party2,
    authorizedSignatories: authorizedSignatories !== undefined ? authorizedSignatories.trim() : existing.authorizedSignatories,
    effectiveDate: effectiveDate !== undefined ? effectiveDate : existing.effectiveDate,
    expirationDate: expirationDate !== undefined ? expirationDate : existing.expirationDate,
    terminationNoticePeriod: terminationNoticePeriod !== undefined ? terminationNoticePeriod.trim() : existing.terminationNoticePeriod,
    summary: summary !== undefined ? summary.trim() : existing.summary,
    region: region !== undefined ? region.trim() : existing.region,
    beneficiaries: beneficiaries !== undefined ? beneficiaries.trim() : existing.beneficiaries,
    cooperationAreas: cooperationAreas !== undefined ? cooperationAreas.trim() : existing.cooperationAreas,
    associatedProjects: associatedProjects !== undefined ? associatedProjects.trim() : existing.associatedProjects,
    fundingStatus: fundingStatus !== undefined ? fundingStatus.trim() : existing.fundingStatus,
    ipBranding: ipBranding !== undefined ? ipBranding.trim() : existing.ipBranding,
  };

  const extension = 'pdf';
  const newParty1 = party1 !== undefined ? party1.trim() : existing.party1;
  const newParty2 = party2 !== undefined ? party2.trim() : existing.party2;
  const newRef = refNumber !== undefined ? refNumber.trim() : existing.refNumber;
  const newSuggestedName = `MoU_${newParty1.replace(/\s+/g, '_')}_${newParty2.replace(/\s+/g, '_')}_${newRef.replace(/[^a-zA-Z0-9]/g, '_')}.${extension}`;

  if (fileData) {
    // If a new file is uploaded, write it and replace the path
    const finalFileName = uploadedFileName || newSuggestedName;
    const savedPath = saveBase64ToFile(finalFileName, fileData);
    updated.fileData = savedPath;
    updated.fileSize = fileSize;
    updated.contentType = contentType || 'application/pdf';
    updated.uploadedFileName = finalFileName;
  } else {
    // If only metadata changed, rename the physical file on disk
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const oldPath = path.join(uploadsDir, existing.uploadedFileName);
    const newPath = path.join(uploadsDir, newSuggestedName);
    if (fs.existsSync(oldPath) && oldPath !== newPath) {
      try {
        fs.renameSync(oldPath, newPath);
        updated.uploadedFileName = newSuggestedName;
        updated.fileData = `/uploads/${newSuggestedName}`;
      } catch (err) {
        console.error('[Upload System] Failed to rename physical MoU file:', err);
      }
    }
  }

  const success = DB.updateMoU(id, updated);
  if (!success) {
    res.status(500).json({ error: 'Failed to update MoU record.' });
    return;
  }

  // Audit register
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'MOU_UPDATED',
    dateTime: new Date().toISOString(),
    prevValue: `Ref: ${existing.refNumber}, Title: ${existing.title}`,
    newValue: `Updated MoU details for ID ${id}.`
  });

  res.json({ success: true, message: 'MoU details updated successfully' });
});

// Delete/Retract MoU
router.delete('/mous/:id', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { id } = req.params;
  const mous = DB.getMoUs();
  const existing = mous.find(m => m.id === id);

  if (!existing) {
    res.status(404).json({ error: 'MoU record not found.' });
    return;
  }

  const success = DB.deleteMoU(id);
  if (!success) {
    res.status(500).json({ error: 'Failed to delete MoU record from database store.' });
    return;
  }

  // Delete physical file from disk
  const uploadsDir = path.join(process.cwd(), 'uploads');
  const filePath = path.join(uploadsDir, existing.uploadedFileName);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error('[Upload System] Failed to delete physical MoU file:', err);
    }
  }

  // Audit register
  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'MOU_DELETED',
    dateTime: new Date().toISOString(),
    prevValue: `MoU ID ${id} [Ref: ${existing.refNumber}]`,
    newValue: `Deleted MoU record and retracted permissions.`
  });

  res.json({ success: true, message: 'MoU record removed successfully.' });
});

// -------------------------------------------------------------------
// MODULE: SLA & AGREEMENTS REGISTRY
// -------------------------------------------------------------------

// GET /api/slas - Retrieve all SLAs
router.get('/slas', authenticateToken, (req: Request, res: Response): void => {
  const allSLAs = DB.getSLAs();
  res.json(allSLAs);
});

// POST /api/slas - Create a new SLA
router.post('/slas', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const {
    contract_id,
    classification,
    document_details,
    parties,
    legal_compliance,
    uploadedFileName,
    fileSize,
    fileData,
    contentType
  } = req.body;

  if (
    !classification ||
    !classification.agreement_type ||
    !classification.service_category ||
    !document_details ||
    !document_details.title ||
    !document_details.effective_date ||
    !document_details.expiry_date ||
    !parties ||
    !parties.first_party ||
    !parties.first_party.name ||
    !parties.second_party ||
    !parties.second_party.name ||
    !fileData
  ) {
    res.status(400).json({ error: 'Please submit all mandatory fields and the actual SLA/Agreement PDF file.' });
    return;
  }

  // Generate automatic contract ID if not supplied or selected automatic
  const computedContractId = contract_id && contract_id.trim() !== '' 
    ? contract_id.trim() 
    : `CON-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

  const cleanId = computedContractId.replace(/[^a-zA-Z0-9]/g, '_');
  const cleanTitle = document_details.title.replace(/\s+/g, '_');
  const suggestedName = `SLA_${cleanId}_${cleanTitle}`;

  // Save the base64 file to local uploads folder
  const savedLocalPath = saveBase64ToFile(suggestedName, fileData);

  const newSLA: Omit<SLA, 'id'> = {
    contract_id: computedContractId,
    classification: {
      agreement_type: classification.agreement_type.trim(),
      service_category: classification.service_category.trim(),
      parent_agreement_id: classification.parent_agreement_id?.trim() || undefined,
    },
    document_details: {
      title: document_details.title.trim(),
      effective_date: document_details.effective_date,
      expiry_date: document_details.expiry_date,
    },
    parties: {
      first_party: {
        name: parties.first_party.name.trim(),
      },
      second_party: {
        name: parties.second_party.name.trim(),
      },
    },
    legal_compliance: {
      stamp_serial_number: legal_compliance?.stamp_serial_number?.trim() || '',
    },
    uploadedFileName: suggestedName,
    fileSize,
    fileData: savedLocalPath,
    contentType: contentType || 'application/pdf',
    createdBy: user.email,
    createdByUserName: user.name,
    createdAt: new Date().toISOString()
  };

  try {
    const saved = DB.addSLA(newSLA);

    DB.addAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'SLA_UPLOADED',
      dateTime: new Date().toISOString(),
      prevValue: 'None',
      newValue: `Uploaded SLA: [Contract ID: ${contract_id}] "${document_details.title}" between ${parties.first_party.name} and ${parties.second_party.name}`
    });

    res.status(201).json(saved);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to save SLA/Agreement.' });
  }
});

// PUT /api/slas/:id - Update an SLA
router.put('/slas/:id', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { id } = req.params;
  const slas = DB.getSLAs();
  const index = slas.findIndex(s => s.id === id);

  if (index === -1) {
    res.status(404).json({ error: 'SLA record not found.' });
    return;
  }

  const existing = slas[index];
  const {
    contract_id,
    classification,
    document_details,
    parties,
    legal_compliance,
    uploadedFileName,
    fileSize,
    fileData,
    contentType
  } = req.body;

  const updated: Partial<SLA> = {
    contract_id: contract_id !== undefined ? contract_id.trim() : existing.contract_id,
    classification: {
      agreement_type: classification?.agreement_type !== undefined ? classification.agreement_type.trim() : existing.classification.agreement_type,
      service_category: classification?.service_category !== undefined ? classification.service_category.trim() : existing.classification.service_category,
      parent_agreement_id: classification?.parent_agreement_id !== undefined ? classification.parent_agreement_id.trim() : existing.classification.parent_agreement_id,
    },
    document_details: {
      title: document_details?.title !== undefined ? document_details.title.trim() : existing.document_details.title,
      effective_date: document_details?.effective_date !== undefined ? document_details.effective_date : existing.document_details.effective_date,
      expiry_date: document_details?.expiry_date !== undefined ? document_details.expiry_date : existing.document_details.expiry_date || '',
    },
    parties: {
      first_party: {
        name: parties?.first_party?.name !== undefined ? parties.first_party.name.trim() : existing.parties.first_party.name,
      },
      second_party: {
        name: parties?.second_party?.name !== undefined ? parties.second_party.name.trim() : existing.parties.second_party.name,
      }
    },
    legal_compliance: {
      stamp_serial_number: legal_compliance?.stamp_serial_number !== undefined ? legal_compliance.stamp_serial_number.trim() : existing.legal_compliance.stamp_serial_number,
    }
  };

  const newId = contract_id !== undefined ? contract_id.trim() : existing.contract_id;
  const newTitle = document_details?.title !== undefined ? document_details.title.trim() : existing.document_details.title;
  const newSuggestedName = `SLA_${newId.replace(/[^a-zA-Z0-9]/g, '_')}_${newTitle.replace(/\s+/g, '_')}`;

  if (fileData) {
    const finalFileName = uploadedFileName || newSuggestedName;
    const savedPath = saveBase64ToFile(finalFileName, fileData);
    updated.fileData = savedPath;
    updated.fileSize = fileSize;
    updated.contentType = contentType || 'application/pdf';
    updated.uploadedFileName = finalFileName;
  } else {
    // If only metadata changed, rename physical file
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const oldPath = path.join(uploadsDir, existing.uploadedFileName);
    const newPath = path.join(uploadsDir, newSuggestedName);
    if (fs.existsSync(oldPath) && oldPath !== newPath) {
      try {
        fs.renameSync(oldPath, newPath);
        updated.uploadedFileName = newSuggestedName;
        updated.fileData = `/uploads/${newSuggestedName}`;
      } catch (err) {
        console.error('[Upload System] Failed to rename physical SLA file:', err);
      }
    }
  }

  const success = DB.updateSLA(id, updated);
  if (!success) {
    res.status(500).json({ error: 'Failed to update SLA record.' });
    return;
  }

  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'SLA_UPDATED',
    dateTime: new Date().toISOString(),
    prevValue: `Contract ID: ${existing.contract_id}, Title: ${existing.document_details.title}`,
    newValue: `Updated SLA details for ID ${id}.`
  });

  res.json({ success: true, message: 'SLA details updated successfully' });
});

// DELETE /api/slas/:id - Delete an SLA
router.delete('/slas/:id', authenticateToken, requireAdmin, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const { id } = req.params;
  const slas = DB.getSLAs();
  const existing = slas.find(s => s.id === id);

  if (!existing) {
    res.status(404).json({ error: 'SLA record not found.' });
    return;
  }

  const success = DB.deleteSLA(id);
  if (!success) {
    res.status(500).json({ error: 'Failed to delete SLA record from database store.' });
    return;
  }

  const uploadsDir = path.join(process.cwd(), 'uploads');
  const filePath = path.join(uploadsDir, existing.uploadedFileName);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error('[Upload System] Failed to delete physical SLA file:', err);
    }
  }

  DB.addAuditLog({
    userId: user.id,
    userName: user.name,
    action: 'SLA_DELETED',
    dateTime: new Date().toISOString(),
    prevValue: `SLA ID ${id} [Contract ID: ${existing.contract_id}]`,
    newValue: `Deleted SLA record and retracted permissions.`
  });

  res.json({ success: true, message: 'SLA record removed successfully.' });
});

export default router;
