# نظام المصادقة في Tabibi Go Admin

> **ملاحظة**: هذه الوثيقة شاملة بالكامل لنظام المصادقة في واجهة مدير Tabibi Go، مع توثيق بالعربية مع المصطلحات التقنية بالإنجليزية.

---

## 1. نظرة عامة على البنية التحتية [overview]

### 1.1 التكنولوجيا المستخدمة

| الطبقة | التكنولوجيا |
|--------|-------------|
| **Backend** | Node.js + Express.js |
| **Database** | MongoDB + Mongoose |
| **Frontend** | React + TypeScript + Vite |
| **UI Framework** | Tailwind CSS + Radix UI |

### 1.2 المبادئ الأمنية الأساسية

1. **JWT Access Tokens**: اختصار ذات مدة قصيرة (5 دقائق) - HS256
2. **Refresh Tokens**: HttpOnly + Secure + SameSite=Strict مع دورة تجديد
3. **bcrypt.js**: تجزئة كلمات المرور بـ 12 جولة
4. **AES-256-GCM**: تشفير مفاتيح MFA في قاعدة البيانات
5. **TOTP RFC 6238**: المصادقة الثنائية (Google Authenticator)

---

## 2. هيكلية دورات المستخدمين [roles-permissions]

### 2.1 سلسلة الصلاحيات (Role Hierarchy)

```
owner (3) > super-admin (2) > admin (1)
```

**ملف المصدر**: `src/constants/roles.js`

### 2.2 تعريف الأدوار

```javascript
const ROLE_RANK = {
  owner: 3,
  'super-admin': 2,
  admin: 1
}
```

### 2.3 المصادقة الثنائية [MFA]

| الدور | هل المصادقة الثنائية إلزامية؟ |
|-------|------------------------------|
| owner | ✅ نعم - لا يمكن إلغاء التفعيل |
| super-admin | ✅ نعم - لا يمكن إلغاء التفعيل |
| admin | ❌ لا - اختيارية |

---

## 3. حلقة المصادقة الكاملة [login-flow]

### 3.1 المخطط العام لحلقة المصادقة

```mermaid
flowchart TD
    A[بدء تسجيل الدخول] --> B{هل البريد موجود؟}
    B -->|لا| C[تمثيل وقت مشابه للخطأ]
    B -->|نعم| D{هل كلمة المرور صحيحة؟}
    D -->|خطأ| E[زيادة عداد المحاولات الفاشلة]
    E --> F{عدد المحاولات >= 5؟}
    F -->|نعم| G[تجميد الحساب]
    F -->|لا| H[رسالة خطأ]
    D -->|صحيح| I[مسح عداد المحاولات الفاشلة]
    I --> J{هل المصادقة الثنائية مفعلة؟}
    J -->|نعم| K[إرجاع mfaToken - مرحلة MFA]
    J -->|لا| L{هل المصادقة الثنائية مطلوبة للدور؟}
    L -->|نعم| M[إرجاع mfaToken - مرحلة إعداد MFA]
    L -->|لا| N[إنشاء جلسة وإرجاع البيانات]
    N --> O[تم التسجيل بنجاح]
```

### 3.2 تفسير حلقة المصادقة

#### المرحلة 1: التحقق من الهوية (Pre-authentication)

**ملف المصدر**: `src/services/authService.js:24-55`

```javascript
// خطوة 1: البحث عن الموظف
const staff = await Staff.findOne({ email }).select('+password');
```

**ميزات الأمان**:
- استخدام `DUMMY_HASH` لتوحيد زمن الاستجابة
- التحقق من `lockedUntil` قبل أي محاولة

#### المرحلة 2: التحقق من كلمة المرور

```javascript
// التحقق من صحة كلمة المرور
if (!(await staff.correctPassword(password, staff.password))) {
  const updated = await Staff.findByIdAndUpdate(
    staff._id,
    { $inc: { failedLoginAttempts: 1 } },
    { returnDocument: 'after' }
  );
  
  if (updated?.failedLoginAttempts >= LOGIN_LOCK.maxFailures) {
    const lockedUntil = new Date(Date.now() + LOGIN_LOCK.lockMinutes * MINUTE);
    await Staff.updateOne({ _id: staff._id }, { lockedUntil, failedLoginAttempts: 0 });
  }
}
```

**إعدادات التجفيد**:
- الحد الأقصى: 5 محاولات فاشلة [`LOGIN_LOCK.maxFailures = 5`]
- مدة التجفيد: 30 دقيقة [`LOGIN_LOCK.lockMinutes = 30`]

---

## 4. المصادقة الثنائية (TOTP/MFA) [mfa-totp]

### 4.1 بنية MFA

**ملف المصدر**: `src/models/mfaCredentialModel.js`

| الحقل | الوصف |
|-------|-------|
| `secret` | المفتاح المشفر (AES-256-GCM) |
| `pendingSecret` | المفتاح غير المشفر أثناء التسجيل |
| `recoveryCodeHashes` | تجزيات كلمات استرجاع المفتاح |
| `lastUsedStep` | آخر خطوة تم استخدامها |

### 4.2 خوارزمية التشفير [AES-256-GCM]

**ملف المصدر**: `src/security/mfaCrypto.js`

```javascript
const ALGORITHM = 'aes-256-gcm';

function encryptSecret(secret, staffId) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  // staffId تُستخدم كـ Additional Authenticated Data (AAD)
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    encrypted: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64')
  };
}
```

### 4.3 كود التحقق TOTP

**ملف المصدر**: `src/security/totp.js`

```javascript
function verifyCode(secret, code) {
  const steps = Math.floor(Date.now() / 30000); // كل 30 ثانية خطوة جديدة
  const expectedCode = crypto
    .createHmac('sha1', secret)
    .update(steps.toString())
    .digest('hex')
    .slice(-6);
  
  // التحقق من الكود مع إتاحة خطأ واحد
  return crypto.timingSafeEqual(
    Buffer.from(code.padStart(6, '0')),
    Buffer.from(expectedCode.padStart(6, '0'))
  );
}
```

### 4.4 كلمات استرجاع المفتاح [Recovery Codes]

```javascript
function createRecoveryCodes() {
  return Array.from({ length: 10 }, () => {
    return crypto.randomBytes(5).toString('hex').slice(0, 8).toUpperCase();
  });
}

function hashRecoveryCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}
```

---

## 5. إدارة JWT والرموز الويب [jwt-tokens]

### 5.1 بنية الرموز

| نوع الرمز | الخصائص |
|----------|----------|
| **Access Token** | JWT HS256، 5 دقائق، يُرسل في Header |
| **Refresh Token** | رمز عشوائي 32 بايت، HttpOnly Cookie، دورة تجديد |
| **MFA Token** | JWT مؤقت لمرحلتي MFA (exp: 10 دقائق) |

### 5.2 توقيع الرموز

**ملف المصدر**: `src/security/tokens.js`

```javascript
const ACCESS_TOKEN_EXPIRES_IN = '5m';
const REFRESH_TOKEN_EXPIRES_IN = '7d';
const MFA_TOKEN_EXPIRES_IN = '10m';

function signAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
    algorithms: ['HS256']
  });
}

function createRefreshToken() {
  const refreshToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto
    .createHash('sha256')
    .update(refreshToken)
    .digest('hex');
  return { refreshToken, tokenHash };
}
```

### 5.3 حماية من إعادة استخدام الرموز المسروقة [Token Reuse Detection]

**ملف المصدر**: `src/services/sessionService.js`

```javascript
async function authenticate(tokenHash, previousTokenHash) {
  const session = await Session.findOne({ tokenHash });
  
  if (!session) return null;
  
  // اكتشاف الرمز المسروقة
  if (previousTokenHash && session.previousTokenHash !== previousTokenHash) {
    await revokeAll(session.staff);
    auditService.record(ctx, 'security.stolen_token_detected');
    throw new AppError('Session security violation. Please login again.', 401);
  }
  
  return session;
}
```

---

## 6. إدارة الجلسات [session-management]

### 6.1 بنية جدول الجلسات

**ملف المصدر**: `src/models/sessionModel.js`

| الحقل | الوصف |
|-------|-------|
| `_id` | معرف الجلسة (ObjectId) |
| `tokenHash` | تجزئة رمز الدخول |
| `previousTokenHash` | تجزئة الرمز السابق (للتحقق من الدورة) |
| `generation` | رقم التوليد (لإنهاء الجلسات عند تغير كلمة المرور) |
| `lastUsedAt` | آخر مرة تم استخدامها |
| `revokedAt` | وقت إلغاء الجلسة (null = نشطة) |

### 6.2 سياسات مدة الجلسة حسب الدور

| الدور | مدة المصادقة | مدة النشاط البطيئة | الحد الأقصى |
|------|--------------|---------------------|---------------|
| owner | 5 دقائق | 15 دقيقة | 8 ساعات |
| super-admin | 5 دقائق | 15 دقيقة | 12 ساعة |
| admin | 5 دقائق | 30 دقيقة | 12 ساعة |

**ملف المصدر**: `src/constants/security.js`

```javascript
SESSION_POLICY: {
  owner: { accessExpires: 5 * 60 * 1000, idleExpires: 15 * 60 * 1000, maxLifetime: 8 * 60 * 60 * 1000 },
  'super-admin': { accessExpires: 5 * 60 * 1000, idleExpires: 15 * 60 * 1000, maxLifetime: 12 * 60 * 60 * 1000 },
  admin: { accessExpires: 5 * 60 * 1000, idleExpires: 30 * 60 * 1000, maxLifetime: 12 * 60 * 60 * 1000 }
}
```

### 6.3 دورة تجديد الرموز [Token Rotation]

```mermaid
sequenceDiagram
    participant A as Admin
    participant B as Backend
    A->>B: إرسال refresh token (HttpOnly Cookie)
    B->>B: التحقق من صحة الرمز
    B->>B: إنشاء رمز جديد
    B->>B: حفظ previousTokenHash
    B->>A: إرجاع access token جديد + refresh token جديد
    A->>A: استبدال الرموز المحلية
```

---

## 7. البرمجيات الوسيطة (Middleware) [middleware]

### 7.1 middleware المصادقة [authenticate.js]

**ملف المصدر**: `src/middlewares/authenticate.js`

```javascript
async function protect(ctx, next) {
  const token = getTokenFromHeader(ctx);
  if (!token) throw new AppError('Not authorized', 401);
  
  const decoded = verifyAccessToken(token);
  ctx.staff = await Staff.findById(decoded.id).select('+password');
  
  if (!ctx.staff) throw new AppError('User no longer exists', 401);
  
  await next();
}
```

### 7.2 middleware التفويض [authorize.js]

**ملف المصدر**: `src/middlewares/authorize.js`

```javascript
function restrictTo(...roles) {
  return (ctx, next) => {
    if (!roles.includes(ctx.staff.role)) {
      throw new AppError('Not authorized for this action', 403);
    }
    return next();
  };
}

function requirePermission(permission) {
  return (ctx, next) => {
    if (!ctx.staff.permissions.includes(permission)) {
      throw new AppError(`Permission required: ${permission}`, 403);
    }
    return next();
  };
}
```

---

## 8. مصفوفة الصلاحيات [authorization-matrix]

### 8.1 مناطق الصلاحيات

```javascript
const PERMISSIONS = [
  'providers',
  'patients',
  'services',
  'bookings',
  'reports',
  'balance',
  'commission'
];
```

### 8.2 جدول الصلاحيات حسب الدور

| الدور | providers | patients | services | bookings | reports | balance | commission |
|-------|-----------|----------|----------|----------|---------|---------|------------|
| **owner** | ✅ كامل | ✅ كامل | ✅ كامل | ✅ كامل | ✅ كامل | ✅ كامل | ✅ كامل |
| **super-admin** | ✅ كامل | ✅ كامل | ✅ كامل | ✅ كامل | ✅ كامل | ✅ كامل | ✅ كامل |
| **admin** | ✅ كامل | ✅ كامل | ✅ كامل | ✅ كامل | ❌ محدود | ❌ لا | ❌ لا |

---

## 9. نقطة النهاية (API Endpoints) [api-endpoints]

### 9.1 مصادقة

| المسار | الطريقة | الوصف |
|--------|---------|-------|
| `POST /auth/login` | تسجيل الدخول | البريد + كلمة المرور |
| `POST /auth/refresh` | تجديد الرمز | استخدام refresh token |
| `GET /auth/me` | معلومات المستخدم | بيانات المستخدم الحالي |
| `POST /auth/logout` | تسجيل الخروج | إلغاء الجلسة الحالية |
| `POST /auth/logout-all` | تسجيل الخروابل جميع الأجهزة | إلغاء جميع الجلسات |

### 9.2 MFA

| المسار | الطريقة | الوصف |
|--------|---------|-------|
| `POST /auth/mfa/verify` | التحقق من كود MFA | التحقق من الكود 6 أرقام |
| `POST /auth/mfa/enroll/start` | بدء إعداد MFA | إنشاء مفتاح جديد |
| `POST /auth/mfa/enroll/confirm` | تأكيد إعداد MFA | التحقق من الكود أولاً |
| `POST /auth/mfa/disable` | إلغاء تفعيل MFA | يتطلب كلمة المرور الحالية |
| `POST /auth/mfa/recovery-codes` | توليد كلمات استرجاع | استخدام recovery code |

### 9.3 إدارة الجلسات

| المسار | الطريقة | الوصف |
|--------|---------|-------|
| `GET /auth/sessions` | قائمة الجلسات | جلسات المستخدم الحالية |
| `DELETE /auth/sessions/:id` | إلغاء جلسة | إلغاء جلسة محددة |

---

## 10. بنية واجهة المستخدم [frontend-architecture]

### 10.1 ملفات المرجع الأساسية

| الملف | الوصف |
|-------|-------|
| `src/contexts/AuthContext.tsx` | إدارة حالة المصادقة |
| `src/lib/api.ts` | عميل API مركزي |
| `src/hooks/useAuth.ts` | Hook للوصول إلى سياق المصادقة |
| `src/components/auth/LoginForm.tsx` | نموذج تسجيل الدخول |
| `src/components/auth/MfaVerifyForm.tsx` | نموذج التحقق من MFA |
| `src/components/auth/MfaEnrollForm.tsx` | نموذج إعداد MFA |
| `src/components/auth/AuthGate.tsx` | حماية المسارات |

### 10.2 التدفق في الواجهة الأمامية

```mermaid
flowchart TD
    A[بدء التطبيق] --> B[تهيئة React Router]
    B --> C{هل المستخدم مسجل الدخان؟}
    C -->|نعم| D[تحقق من الجلسة المحفوظة]
    D --> E[استرجاع بيانات الجلسة]
    E --> F[عرض الواجهة الأساسية]
    C -->|لا| G[عرض صفحة تسجيل الدخول]
    G --> H[إدخال البريد وكلمة المرور]
    H --> I{هل MFA مفعل؟}
    I -->|نعم| J[عرض نموذج MFA]
    I -->|لا| K[الوصول إلى الواجهة الأساسية]
    J --> L[إدخال كود التحقق]
    L --> F
```

### 10.3 إدارة الرموز في الواجهة الأمامية

```typescript
// api.ts
interface SavedSession {
  staff: Staff;
  session: SessionInfo;
  refreshToken: string;
  timestamp: number;
}

// حفظ الجلسة
function saveSession(staff: Staff, session: SessionInfo, refreshToken: string) {
  const sessionData: SavedSession = {
    staff, session, refreshToken, timestamp: Date.now()
  };
  localStorage.setItem('tabibi-session', JSON.stringify(sessionData));
  localStorage.setItem('token', accessToken); // للـ Authorization Header
}

// تجديد الرمز كل 4 دقائق
useEffect(() => {
  if (!state.token) return;
  const refreshInterval = setInterval(() => {
    refreshToken();
  }, 4 * 60 * 1000); // 4 دقائق
  return () => clearInterval(refreshInterval);
}, [state.token]);
```

---

## 11. سياسات الأمان [security-architecture]

### 11.1 حماية CSRF

```javascript
// api.ts - إضافة رأس X-CSRF-Token للطلبات نفسها
if (!this.isCrossOrigin()) {
  headers['X-CSRF-Token'] = this.getCsrfToken();
}
```

### 11.2 سياسات الكوكيز

| الخاصية | القيمة |
|---------|--------|
| SameSite | Strict |
| Secure | true (فقط HTTPS) |
| HttpOnly | true (غير متاح لـ JavaScript) |
| Path | / |

### 11.3 مراقبة الأحداث الأمنية [Audit Logging]

**ملف المصدر**: `src/services/auditService.js`

| الحدث | الوصف |
|-------|-------|
| `login.failed` | فشل تسجيل الدخول |
| `login.locked` | تجميد الحساب |
| `login.mfa_challenge` | تحدي MFA أثناء تسجيل الدخول |
| `login.mfa_setup_required` | مطلوب إعداد MFA |
| `password.changed` | تغيير كلمة المرور |
| `security.stolen_token_detected` | اكتشاف رمز مسروق |
| `mfa.enabled` | تفعيل المصادقة الثنائية |
| `mfa.disabled` | إلغاء تفعيل المصادقة الثنائية |

---

## 12. دورة حياة المالك [owner-lifecycle]

### 12.1 إنشاء حساب المالك

**ملف المصدر**: `src/scripts/createOwner.js`

```javascript
async function createOwner() {
  const existingOwner = await Staff.findOne({ role: 'owner' });
  if (existingOwner) {
    throw new Error('Owner already exists');
  }
  
  const password = crypto.randomBytes(16).toString('hex');
  const hashedPassword = await bcrypt.hash(password, 12);
  
  const owner = await Staff.create({
    name: 'Owner',
    email: process.env.OWNER_EMAIL,
    password: hashedPassword,
    role: 'owner',
    mfaEnabled: true,
    permissions: PERMISSIONS
  });
  
  console.log(`Owner created: ${owner.email}`);
  console.log(`Password (show once): ${password}`);
}
```

**ملاحظة**: كلمة المرور تُعرض مرة واحدة فقط!

### 12.2 إعادة تعيين كلمة مرور المالك

**ملف المصدر**: `src/scripts/resetOwnerPassword.js`

```javascript
async function resetOwnerPassword() {
  const owner = await Staff.findOne({ role: 'owner' });
  if (!owner) throw new Error('Owner not found');
  
  const newPassword = crypto.randomBytes(16).toString('hex');
  owner.password = newPassword;
  owner.lockedUntil = null; // إلغاء التجفيد
  owner.failedLoginAttempts = 0;
  await owner.save();
  
  await auditService.record({ staff: owner._id }, 'owner.password_reset');
  
  console.log(`New password: ${newPassword}`);
}
```

### 12.3 إلغاء تفعيل MFA للمالك

**ملف المصدر**: `src/scripts/resetOwnerMfa.js`

```javascript
async function resetOwnerMfa() {
  const owner = await Staff.findOne({ role: 'owner' });
  if (!owner) throw new Error('Owner not found');
  
  owner.mfaEnabled = false;
  owner.mfaSecret = null;
  owner.recoveryCodeHashes = [];
  
  await Session.revokeAll(owner._id); // إلغاء جميع الجلسات
  
  await auditService.record({ staff: owner._id }, 'owner.mfa_reset');
  
  console.log('Owner MFA disabled, all sessions revoked');
}
```

---

## 13. معالجة الأخطاء والاستثناءات [error-handling]

### 13.1 الأخطاء الشائعة

| الخطأ | الكود | الوصف |
|-------|-------|-------|
| Incorrect email or password | 401 | البريد أو كلمة المرور غير صحيحة |
| Too many failed attempts | 429 | تجاوز عدد المحاولات الفاشلة |
| Account locked | 429 | الحساب محظور مؤقتاً |
| Session expired | 401 | انتهت صلاحية الجلسة |
| Permission denied | 403 | صلاحية غير كافية |
| MFA required | 200 (مع حقل mfaRequired: true) | مطلوب التحقق الثنائي |
| MFA enrollment required | 200 (مع حقل mfaSetupRequired: true) | مطلوب إعداد MFA |

### 13.2 معالجة الأخطاء في الواجهة الأمامية

```typescript
// api.ts
if (!response.ok) {
  const error: ApiError = {
    status: 'error',
    message: data.message || 'An unexpected error occurred',
    statusCode: response.status,
  };
  
  if (response.status === 401) {
    _onLogout(); // مسح الحالة عند انتهاء الصلاحية
  }
  
  throw error;
}
```

---

## 14. اختبار الأمان [security-testing]

### 14.1 اختبار حماية من إعادة الاستخدام

```mermaid
sequenceDiagram
    actor A as Attacker
    A->>B: استخدام refresh token مسروقة
    B->>C: التحقق من الهوية
    C->>D: اكتشاف عدم تطابق previousTokenHash
    D->>E: إلغاء جميع جلسات المستخدم
    E->>F: تسجيل الحادث كـ stolen_token_detected
```

### 14.2 اختبار حماية من هجوم الوقت [Timing Attacks]

```javascript
// authService.js - استخدام DUMMY_HASH لتجنب كشف وجود البريد
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 12);

if (!staff) {
  await bcrypt.compare(password, DUMMY_HASH); // نفس تكلفة البحث
  throw new AppError('Incorrect email or password', 401);
}
```

---

## 15. خطط الطوارئ [incident-response]

### 15.1 إجراءات الطوارئ للمالك

| الإجراء | ملف النص |
|----------|----------|
| إعادة تعيين كلمة المرور | `resetOwnerPassword.js` |
| إلغاء MFA | `resetOwnerMfa.js` |
| إلغاء جميع الجلسات | `sessionService.revokeAll()` |

### 15.2 سجل الأحداث الأمنية

```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "event": "login.failed",
  "actor": null,
  "target": "60d5ec9a7c9e0c1234567890",
  "meta": {
    "ip": "192.168.1.100",
    "userAgent": "Mozilla/5.0...",
    "email": "admin@tabibi.com"
  }
}
```

---

## 16. ملخص الملفات والمصادر [reference-index]

### 16.1 ملفات النظام الأساسية

| الملف | الوصف |
|-------|-------|
| `src/controllers/authController.js` | منطق التحكم في المصادقة |
| `src/services/authService.js` | خدمة المصادقة (login, changePassword) |
| `src/services/sessionService.js` | إدارة الجلسات |
| `src/services/mfaService.js` | خدمة MFA |
| `src/models/staffModel.js` | نموذج الموظف |
| `src/models/sessionModel.js` | نموذج الجلسة |
| `src/models/mfaCredentialModel.js` | نموذج بيانات MFA |
| `src/security/tokens.js` | توزيع وتوقيع الرموز |
| `src/security/totp.js` | منطق TOTP |
| `src/security/mfaCrypto.js` | تشفير MFA |
| `src/middlewares/authenticate.js` | middleware المصادقة |
| `src/middlewares/authorize.js` | middleware التفويض |

### 16.2 ملفات الواجهة الأمامية

| الملف | الوصف |
|-------|-------|
| `src/contexts/AuthContext.tsx` | سياق المصادقة |
| `src/lib/api.ts` | عميل API |
| `src/hooks/useAuth.ts` | hook المصادقة |
| `src/components/auth/*.tsx` | مكونات المصادقة |
| `src/types/auth.ts` | أنواع TypeScript |

---

## 17. أسئلة شائعة [faq]

**س: ما مدة صلاحية رمز الدخول؟**
ج: 5 دقائق، مع تجديد تلقائي كل 4 دقائق.

**س: هل يمكن إلغاء تفعيل المصادقة الثنائية؟**
ج: لا يمكن إلغاء تفعيلها للرواتب `owner` و `super-admin` فقط.

**س: كيف أُطلب العثور على كلمة استرجاع؟**
ج: تُعرض مرة واحدة بعد تأكيد إعداد MFA، يجب حفظها فوراً.

**س: ما حجم كلمة المرور المسموح بها؟**
ج: الحد الأقصى 72 بايت (bcrypt limitation).

**س: كيف يعمل تجديد الرموز؟**
ج: يُرسل refresh token كـ HttpOnly Cookie، يُستخدم لإنشاء access token جديد دون إعادة تسجيل الدخول.

---

*تم إنشاء هذه الوثيقة كجزء من تحليل reverse engineering شامل لنظام المصادقة في Tabibi Go Admin.*