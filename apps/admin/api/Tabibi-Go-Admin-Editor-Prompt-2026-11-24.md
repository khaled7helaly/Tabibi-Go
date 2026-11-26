# Tabibi Go: Admin API: برومبت الـ editor agent الكامل (2026-11-24)

## الجزء 0: لخالد (اقراه الأول، ما تلزقوش للـ agent)

الملف ده فيه كل اللي الـ agent محتاجه عشان يخلّص الـ Admin API: **الجزء A** (البريف الرئيسي) و**ستيبات 9A لحد 17**. الجزء ده (0) ليك إنت بس.

### إزاي تشتغل بيه

1. الزق **الجزء A** للـ agent مرة واحدة. مش هيعمل حاجة لحد ما يجيله ستيب.
2. الزق **ستيب واحد بس** في المرة (كل ستيب في بلوك لوحده وليه زرار نسخ). الـ agent بيشتغل فيه، يكتب تقرير من 10 نقاط، ويقف.
3. شغّل الـ seed بتاع الستيب (لو فيه)، وشغّل فولدر Postman بتاعه بالترتيب. لو عدّى قول "yalla" وألزق اللي بعده. لو فيه مشكلة ابعتلي تقرير الـ agent وأنا أظبطها.
4. **ستيب 9A بيقف عشان توافق على السكيما قبل ما أي كود يتغير.** دي أهم وقفة في الخطة: راجع الأقسام 1 (مين بيكتب إيه) و3 (الـ enums) و6 (الفلوس).
5. ملف السكيما نفسه منفصل في `Tabibi-Go-SCHEMA-v1-2026-11-24.md` (نفس اللي جوه ستيب 9A). بعد ما توافق عليه تقدر تبدأ الـ Client API بالتوازي من نفس الملف.

### الستيبات

| # | الاسم | بيعمل إيه | إنت بعده |
|---|---|---|---|
| 9A | ملف السكيما | يكتب `docs/database/SCHEMA.md` + جدول الفروق بين الموديلات الحالية والسكيما. من غير أي تغيير في الكود | تراجع وتوافق |
| 9B | مواءمة الكود | الموديلات الستة تمشي على السكيما + helpers (transactions, notify, objectId, labels) | `npm run seed:providers -- --reset` وPostman ستيبات 5 و6 و7 |
| 10 | المستندات المطلوبة لكل مهنة | professions + جدول مستندات علاج طبيعي/تمريض + مراحل التوثيق الأربعة + شرط الموافقة (مستندات كاملة + مقابلة ناجحة) | `seed:professions` ثم `seed:providers -- --reset` |
| 11 | الداشبورد | endpoint واحد بأقسام حسب صلاحية الموظف | — |
| 12 | المرضى: توثيق الهوية | طابور صور البطاقة والسيلفي: قبول أو رفض بسبب | `seed:patients` |
| 13 | الخدمات (أ): الكتالوج | الـ owner والـ super-admin يعملوا الخدمات من الداشبورد (مهن، checklist، مدد، سعر مرجعي، استهداف بالتقييم) | راجع `seedCatalog.js` ثم `seed:catalog` |
| 14 | الخدمات (ب): طلبات الخدمة | امتحان عملي للخدمة، قبول/رفض/سحب، كارت الخدمة | `seed:access` |
| 15 | الرصيد والعمولة | تسجيل التحويلات، تسويات يدوية، الـ ledger، نسبة العمولة، فحص تطابق الرصيد | `seed:balance` |
| 16 | الحجوزات (متابعة) والتقارير | قائمة وتفاصيل الحجوزات (قراءة بس) + 5 تقارير | `seed:bookings` |
| 17 | التسليم | دليل الـ API، مراجعة الأمان، فحص السكيما، النشر، تأمين Atlas، التزامات الـ Client API، smoke test | — |

**ترقيم الـ agent القديم → الجديد:** Dashboard (9) = 11، Patients (10) = 12، Services (11) = 13 و14، Bookings (12) = 16A، Balance and Commission (13) = 15، Reports (14) = 16B، Handover (15) = 17. الجديد: 9A و9B (السكيما) و10 (المستندات).

### ردّي على أسئلة الـ agent التلاتة

**1) الـ Admin بيقرا بيانات الـ Client إزاي؟** اخترت (a): نفس الداتابيز مباشرة (الـ provider review شغّال كده أصلًا)، **بضمانات**: كلاستر واحد وداتابيز واحدة، برنامجين وأسرار وتسجيل دخول منفصلين، مفيش HTTP بينهم، ملف `SCHEMA.md` هو العقد (فيه جدول مين بيكتب كل collection)، كل تغيير حالة بـ conditional update (الخاسر ياخد 409)، وأي تغيير في أكتر من document بيتم في MongoDB transaction، والفلوس في الـ ledger بس. الـ `/internal` والـ service token اتأجلوا للـ BACKLOG. السبب: 12 يوم، وإنت اللي بتبني الاتنين، وملف سكيما واحد يمنع الاختلاف. **اللي بيكتب السكيما** هو الـ agent في 9A من محتوى جاهز في البرومبت، وإنت بتوافق، والـ Client API بيتبني من نفس الملف.

**2) قواعد البيزنس:**
- **المرضى:** توثيق الهوية بس (صورة البطاقة + سيلفي). الأدمن يقبل أو يرفض بسبب (5 لـ 500 حرف). مفيش تعديل ولا تعطيل. الأدمن عمره ما بيقرا البيانات الصحية.
- **الخدمات:** الكتالوج بيعمله owner/super-admin. كل خدمة ليها امتحان عملي بتاعها (checklist) ومفيش مقابلة جديدة (المقابلة مرة واحدة مع الطلب). الأدمن يوافق بس بعد ما الامتحان ينجح. الامتحان الفاشل بيرفض الطلب تلقائي. المقدّم يطلب تاني بعد 30 يوم من الرفض أو السحب. الموافقة بتعمل كارت الخدمة، والمقدّم يكمّل السعر والمدة والوصف وينشر. سحب الخدمة بيخفي الكارت ومبيلمسش الحجوزات الموجودة.
- **الحجوزات:** متابعة بس (قائمة، فلاتر، تفاصيل). مفيش إلغاء ولا استرداد من الأدمن (الدفع كاش وقواعد الإلغاء لسه ماتقرّرتش، قرار 9).
- **الرصيد:** المقدّم يحوّل للمنصة بنكيًا برّه التطبيق ويدخّل المبلغ والمرجع. الأدمن يطابقه مع كشف الحساب ويسجّله (أو يرفضه)، أو يسجّل تحويل مباشرة. أقل مبلغ 200 جنيه. هدية الترحيب 50 جنيه بيكتبها الـ Client API وقت إنشاء الحساب. كل الفلوس بالقروش (piastres) أرقام صحيحة.
- **العمولة:** نسبة واحدة للمنصة (`commission_rate`، الافتراضي 0.10). بتتخصم **أوتوماتيك من الـ Client API** وقت اكتمال الحجز، مش من الأدمن. الأدمن يغيّر النسبة بس (owner/super-admin وبالباسورد) ويقرا الـ ledger ويعمل تسوية يدوية بسبب. النسبة الجديدة بتسري على الحجوزات اللي بتكتمل بعد التغيير.

**3) المواعيد والإشعارات والنشر:**
- هدف الـ Admin API: ستيب 9 لـ 17 بحلول **2026-11-30**. لو الوقت ضاق، القص بالترتيب ده: التقارير (16B)، قائمة المرضى (12C)، قسم الموظفين في الداشبورد، وبعدين الحجوزات (16A). **ما بيتقصّش أبدًا:** السكيما، المستندات المطلوبة، توثيق المرضى، الكتالوج وطلبات الخدمة، الرصيد والعمولة، التسليم.
- **الإشعارات:** داخل التطبيق بس (صفوف في collection `notifications` والجرس في الـ Client web). الإيميل والـ SMS في الـ BACKLOG. تقدر تشوف الصفوف في Atlas Compass بعد كل قرار.
- **النشر:** الداتابيز على Atlas، الـ APIs على Render، الـ webs على Vercel مع rewrites عشان المتصفح يكلّم أصل واحد (الكوكي بتاعة الـ refresh بـ `SameSite=Strict` ومش هتشتغل لو الـ web والـ API على دومينين مختلفين). التفاصيل في ستيب 17 (`docs/DEPLOY-ADMIN.md`).

### المستندات المطلوبة: فهمي لطلبك

فهمت "المستندات المطلوبة" إنها ملف **جدول المستندات المطلوبة لكل مهنة** (علاج طبيعي مقابل تمريض) مع **مراحل التوثيق الأربعة** (الهوية، الترخيص، الخبرة، المهارات) و**قاعدة الموافقة**، اللي كنت عملته في Step 4 (`Tabibi-Go-Provider-Review-Step4-v2`). حطيته **ستيب مستقل (ستيب 10)**. لو كنت تقصد حاجة تانية (مثلًا مستندات لكل خدمة، دي في الـ BACKLOG دلوقتي ومعمولة كنص "requirements" في الكتالوج) قولّي.

### قرارات صغيرة أخدتها (غيّر اللي مش عاجبك)

- "التقييم" في استهداف الخدمات = **متوسط التقييم** (min شامل، max غير شامل). المقدّم اللي معندوش تقييمات يشوف الخدمات اللي من غير قاعدة بس.
- الكتالوج بيكتبه **owner و super-admin بس**، والـ admin العادي يشوف بس.
- الخمس خدمات (3 علاج طبيعي، 2 تمريض) **مسودة مقترحة**: راجع الأسماء والـ checklists والأسعار والمدد في `seedCatalog.js` قبل ما تشغّله، ولازم أخصائي علاج طبيعي وممرض مرخّصين يراجعوا الـ checklists قبل أي استخدام حقيقي.
- **سحب الخدمة** (revoke) للـ owner/super-admin بس وبالباسورد.
- **رفض top-up** من غير باسورد (مفيش فلوس بتتحرك). **تسجيله** والتسويات وتغيير النسبة بالباسورد.
- الأدمن **مش بيشوف عنوان الحجز**، والتليفونات بتظهر مخفية (`phoneMasked`).
- مرجع التحويل البنكي لازم يكون فريد، وده معناه إن مرجع top-up اتّرفض ما ينفعش يتستخدم تاني. لو المبلغ المكتوب غلط، الأدمن بيسجّله بالمبلغ الصح بدل ما يرفضه.

### جدول زمني تقديري

| اليوم | Admin API | Client API (إنت مع الـ AI) |
|---|---|---|
| الثلاثاء 24/11 | 9A + موافقتك | — |
| الأربعاء 25/11 | 9B + 10 | يبدأ من `SCHEMA.md` المعتمد: الدخول والحسابات |
| الخميس 26/11 | 11 + 12 | توثيق المريض، طلب انضمام المقدّم والمستندات |
| الجمعة 27/11 | 13 + 14 | طلب الخدمة وكارت الخدمة |
| السبت 28/11 | 15 | طلبات الشحن (top-ups) |
| الأحد 29/11 | 16 | الحجوزات والعمولة عند الاكتمال |
| الاثنين 30/11 | 17 | تكملة وربط |
| 1 لـ 4 ديسمبر | الـ webs (الأدمن والعميل) | تكامل واختبار |

ده تقدير ضيق. لو اتأخرنا نقص بالترتيب المكتوب فوق.

### اللي إنت بس اللي بتعمله (الـ agent مش بيعمله)

- **`config.env`**: ما حدش يفتحه غيرك. الـ agent بيضيف أسماء متغيرات جديدة في `config.env.example` بس، وإنت بتحط القيم.
- **الـ seeds**: الـ agent بيكتبها ومش بيشغّلها. الترتيب: `seed:professions` ثم `seed:catalog` ثم `seed:providers` ثم `seed:patients` ثم `seed:access` ثم `seed:balance` ثم `seed:bookings`. الـ reset بالعكس. (الترتيب الفعلي حسب الستيبات، وستيب 17 بيوثّقه.)
- **Atlas**: لازم يكون كلاستر Atlas عادي (replica set) عشان الـ transactions. بعد ستيب 17 تعمل مستخدمين للداتابيز بصلاحيات مخصوصة حسب `docs/database/ATLAS-HARDENING.md`.
- **git**: إنت بتعمل commit وpush. الـ agent مبيعملش.
- **Postman**: كل ستيب ليه فولدر. شغّله بالترتيب بعد الـ seed.

### لسه مفتوح (محتاج قرار منك للـ Client API، مش بيوقف الـ Admin)

- **تخزين الملفات** (قرار 10): الـ Admin بيتعامل مع أي رابط ملف كنص مبهم، فمش بيوقفه. اقتراحي: bucket خاص مع روابط مؤقتة موقّعة (Cloudinary أو Supabase Storage).
- **مزوّد الـ SMS** (قرار 49) للـ Client API.
- مين بيبني الـ Client server والـ webs (إنت مع الـ AI، وأنا أجهّزلك بروميتات بنفس الأسلوب لما تقول).

### ملفات قديمة اتلغت

`Tabibi-Go-Client-API-3-Contract-01-Provider-Review` وجزئي 11 و13 في `Tabibi-Go-Client-API-1-Master-Prompt` كانوا مبنيين على `/internal` وده اتلغى (A-02 في السكيما). قولّي لو عايزني أحدّثهم على السكيما المشتركة.

---

## الجزء A: البريف الرئيسي (الزقه للـ agent مرة واحدة في الأول)

`````text
PART A: MASTER BRIEF for the Tabibi Go Admin API (read it fully, then wait for a STEP block)

You are the coding agent of Khaled, who builds Tabibi Go: a Talabat-style marketplace for home medical services in Egypt (patients, providers such as physiotherapists and nurses, bookings, a prepaid provider balance with a commission). Web only. Defense in December 2026. Khaled tests everything himself in Postman.

This brief answers the questions in your last status report and gives the plan for everything that is left in the Admin API. Do nothing until Khaled pastes a STEP block. Then do ONLY that step.

======================================================================
A1. STATE OF PLAY
======================================================================
Done and on GitHub (apps/admin/api): login, refresh cookie, sessions, staff management, roles owner > super-admin > admin with permission areas, audit log, two-factor, provider review (documents, interviews, practical exams of an application).
Left: Steps 9 to 17 below (your old list was: 9 Dashboard, 10 Patients, 11 Services, 12 Bookings, 13 Balance and Commission, 14 Reports, 15 Handover; the new numbering adds the schema file and the required-documents step).

Existing code you must reuse (do not rewrite it): utils/appError, catchAsync, pick, paginate, audit, constants, corsOrigins, checkCurrentPassword; middlewares protect, restrictTo, requirePermission, reauthenticate, reauthLimiter, globalLimiter, errorHandler, notFound; models Staff, Session, MfaCredential, AuditLog, User, ProviderProfile, ProviderApplication, ProviderDocument, Interview, PracticalExam; controllers providerApplicationController and assessmentController (the buildHandlers pattern); dev-data/seedProviders.js; the Postman folders under postman/collections/Tabibi Go Admin API.

======================================================================
A2. NEVER-BEND RULES (they apply to every step)
======================================================================
1. Never open, print, read, stage, create or edit config.env or any .env file. Only config.env.example, and only to add variable NAMES with a comment. Khaled fills values himself.
2. No secret in code or in logs: tokens, passwords, password hashes, two-factor secrets, file URLs of ID photos or documents, full phone numbers.
3. No new npm package. If you think one is needed, STOP and write the reason in your report; Khaled decides. (This plan needs none.)
4. No git commit, push, reset, rebase or force. Khaled does git.
5. Do not run: npm run seed, any seed:* script, npm run dev, npm start, node src/server.js. You may run node --check on the files you wrote or changed. Seed scripts are written by you and run by Khaled.
6. No test code: no jest, vitest, supertest, test files or test scripts. Postman collection files (the YAML under postman/) ARE expected and are not test code.
7. Touch only: apps/admin/api/**, postman/** and docs/**, and inside them only what the step names. Never touch apps/admin/web or anything for the Client API.
8. One step at a time. When a step is done, write the report (A7) and STOP. Do not start the next step, and do not "improve" things that are not in the step.
9. Edit shared files with small targeted edits (constants.js, app.js, auditLogModel.js, errorHandler.js, config.env.example, BACKLOG.md). Never replace a whole shared file. Keep the line endings each file already has.
10. Match the existing style: CommonJS, 2 spaces, single quotes, semicolons, a short plain-English header comment at the top of each file, short comments that say WHY. Messages to the API user are plain English.
11. If this prompt and docs/database/SCHEMA.md disagree, SCHEMA.md wins on the shape of data, this prompt wins on behaviour. If you find a real conflict or a gap, STOP and ask (A8).

======================================================================
A3. ARCHITECTURE DECISION (answers your question 1)
======================================================================
Answer: option (a), with guardrails. The Admin API reads and writes the shared MongoDB database directly, exactly as the provider review already does. ADR-005 (/internal routes with a service token) is moved to BACKLOG.md as phase 2.

Why: 12-day deadline; the provider review already works this way; Khaled builds both APIs himself, so there is no team boundary to protect; and one schema file removes drift.

Guardrails that keep it safe:
- One Atlas cluster, one database. Two separate programs, separate secrets, separate login systems. The two APIs NEVER call each other over HTTP.
- docs/database/SCHEMA.md is the contract. It lists who may write which field of which collection. You write only what the Admin API is allowed to write. Staff-only collections (staffs, sessions, mfacredentials, auditlogs) are never touched by the Client API.
- Every change of state is a conditional update (the filter contains the current status), so two people cannot cross. The loser gets 409.
- Anything that changes more than one document (decision + cached field, approval + service card, top-up + ledger + balance) runs in one MongoDB transaction (utils/inTransaction, built in Step 9B).
- Money lives only in the ledger. providerprofiles.balance changes only together with a ledger entry, in one transaction.
- Notifications are rows inserted into the notifications collection after the change is saved. Email and SMS are NOT in the MVP.

Who writes the schemas (your question): you draft docs/database/SCHEMA.md (Step 9A). This prompt gives you its full content. Khaled approves it, then the Client API is built from the same file.

======================================================================
A4. CONVENTIONS FOR EVERY ENDPOINT
======================================================================
- Routes live under /api/v1/<area>. Mount new routers in app.js next to the existing ones. Start each router with router.use(protect) and the permission it needs: requirePermission('providers' | 'patients' | 'services' | 'bookings' | 'reports' | 'balance' | 'commission'). The owner always passes.
- Role limits use restrictTo('owner', 'super-admin'). A staff action that moves money, revokes something or changes the commission also uses [reauthLimiter, reauthenticate]: the body carries currentPassword, like the staff routes. Daily review actions (approve a document, etc.) do NOT ask for the password, as today.
- Answers: { status: 'success', data: {...} } for one item. Lists add results, total and page: { status: 'success', results, total, page, data: { <plural>: [...] } }. Errors keep the existing shape { status: 'fail' | 'error', message } and, only when useful, code and details (Step 9B adds them to AppError and the error handler).
- Status codes: 200 read or update, 201 create, 400 bad input or a rule that blocks the action, 401, 403, 404 (id not found or not allowed to see it), 409 someone changed it meanwhile or a duplicate, 413, 429.
- Validation by hand, as now: pick() the body keys, check typeof and ranges, trim strings, reject unknown enum values. Ids from the URL or body must match /^[0-9a-f]{24}$/i (use utils/objectId.isId, built in Step 9B). Query strings: only plain strings are accepted; never pass req.query objects into a filter.
- Own operators inside filters use mongoose.trusted(...) (sanitizeFilter is on). Aggregation pipelines are built only from validated values.
- Lists: paginate(req.query) (default 20, max 100), a stable sort (field, then _id), .lean() when you only read, populate only the fields you show. A search text q is at most 50 characters, escaped with utils/escapeRegex and used as a prefix match.
- Every write: audit(req, action, { target, targetModel, meta }) AFTER the write succeeded. Add new actions to AUDIT_ACTIONS, new targets to AUDIT_TARGET_MODELS and new meta keys to the whitelist in auditLogModel.js, in the step that needs them. Never put a password, a note, a URL or a phone number in meta.
- Staff who reviewed something: populate reviewedBy with the existing populateReviewer shape (name email role, includeInactive).
- Time: store UTC, accept ISO strings with a timezone, display is the front's job. Reports that group by day use the Africa/Cairo timezone in the aggregation.
- Money: see SCHEMA.md section 6. Piastres are integers in every ledger, top-up, adjustment and balance field. Say "piastres" in error messages (example: "amount is in piastres: 20000 means 200 EGP").
- Seeds: a seed script creates only clearly fake data (fixed email and phone patterns), is safe to run twice (does nothing if the data exists), and has --reset that deletes ONLY its own fake data. You write them; Khaled runs them. Add an npm script for each in package.json.
- Postman: for every step add one folder "Step N - <name>" under postman/collections/Tabibi Go Admin API with the same YAML shape as Step 7 (a .resources/definition.yaml with a short Arabic description, request files named "<Letter><n> [<Persona>] <Title>.request.yaml", Arabic description line starting with "المتوقع:" that says the expected status and message, bearer token variables like {{ownerToken}}, scripts that save ids with pm.collectionVariables.set, and an order value). Use a letter that earlier steps did not use. Personas: Owner, Sara, Omar from Step 3 (add the people you need to the first request of the folder as a comment, do not invent logins). Each folder must prove: 401 without a token, 403 for staff without the permission, 403 for the wrong role, 400 bad id and bad body, 404, 409 where it applies, the happy path, and the audit line.
- Keep BACKLOG.md current: anything you decide to postpone goes there with one line of reason.

======================================================================
A5. BUSINESS DECISIONS (answers to your questions 2 and 3)
======================================================================
PATIENTS
- What is verified: identity only. The patient uploads a photo of the national ID and a selfie. (The phone is verified by the SMS code at sign-in, in the Client API, not by admins.)
- Admin actions: approve, or reject with a reason of 5 to 500 characters. Nothing else in the MVP (no deactivate, no edit). The patient can submit again after a rejection.
- The admin never sees a patient's health information.

SERVICES
- The catalog (the public list of services a provider may ask for) is created and edited by the owner or a super-admin from the Admin API: Arabic and English name, description, professions (one or more), practical-exam checklist, requirements text, allowed durations, reference price range, rating eligibility, on/off switch. Services are deactivated, never deleted. A new active service shows automatically to every provider of those professions.
- Rating rule (eligibility): minRating inclusive, maxRating exclusive, on the provider's average rating. Providers with no rating only see services without a rule. Checked by the Client API when the provider asks for the service, never afterwards.
- A provider asks for a service. A service needs the practical exam of THAT service (default). It never needs a new interview: the interview is once per provider and is part of the application (Step 10). The owner can switch the exam off for a service (requiresPracticalExam false) and then an admin approves it directly.
- An admin approves only after a passed exam (when the service requires one). A failed exam rejects the access automatically. The provider can ask again 30 days after a rejection or a revoke.
- Approving creates the service card (title copied from the catalog). The provider fills price, duration and description and publishes it. Revoking unpublishes the card and keeps existing bookings.
- Per-service uploaded documents are NOT in the MVP. The catalog "requirements" text is shown to the provider instead. (Backlog.)

REQUIRED DOCUMENTS (Step 10)
- Each profession lists the document types a provider must upload (physiotherapist and nurse differ). The application can be approved only when every required type has an approved document, an interview was passed, and nothing is pending.

BOOKINGS
- Admin view only: list, filters, details. No admin cancel or refund: payment is cash only, and cancellation rules are still undecided (decision 9). Backlog.

BALANCE
- The provider pays the platform by bank transfer outside the app, then enters the amount and the transfer reference. An admin matches it with the bank statement and records it (or rejects it). An admin can also record a transfer directly. Minimum 200 EGP (20000 piastres). Welcome credit 50 EGP is written by the Client API when the account is created.
- Commission is NOT deducted by the admin. The Client API deducts it automatically when a booking completes. The admin changes the rate, reads the ledger and makes manual adjustments (reason required, owner or super-admin only).
- All money actions ask for the password again.

COMMISSION
- One rate for the whole platform: setting commission_rate, default 0.10. Only the owner and super-admins can change it. Per-profession or per-service rates: backlog.

NOTIFICATIONS
- In-app rows only (bell icon in the Client web). Email and SMS are not in the MVP (backlog).

FILES
- Photos and documents are stored by the Client API. You treat every file URL as an opaque string and only return it. The storage provider (decision 10) is not decided yet.

LIMITS OF TIME
- Admin API target: Step 9 to 17 finished by 2026-11-30. If time runs short, cut in this order: reports (16B), patients list and details (12C), the staff section of the dashboard, then bookings (16A). Never cut: schema, required documents, patients review, catalog and service access, balance and commission, handover.

DEPLOYMENT
- Database on MongoDB Atlas. APIs on Render. Webs on Vercel with rewrites so the browser talks to one origin (the refresh cookie is SameSite=Strict, so a web and an API on different sites would not work). Details in Step 17.

======================================================================
A6. STEP PLAN
======================================================================
9A  Write docs/database/SCHEMA.md and a drift report. No code changes. STOP for Khaled's approval.
9B  Align the existing models, seeds and controllers to the schema, add the shared helpers.
10  Professions and required documents (the verification stages and the approval rule).
11  Dashboard.
12  Patients: identity verification review.
13  Services A: the catalog (admin creates services, targeting by profession and rating).
14  Services B: provider service access, practical exams, approve, reject, revoke, service cards.
15  Balance and commission.
16  Bookings monitor (16A) and reports (16B).
17  Handover: API guide, production review, Atlas hardening notes.

======================================================================
A7. REPORT AFTER EACH STEP (short, in this order)
======================================================================
1. Files created or changed (one line each).
2. New endpoints: method, path, who may call it.
3. Differences from SCHEMA.md: there should be none. If you believe SCHEMA.md needs a change, list it as a proposal; do not apply it.
4. Postman: folder name, how many requests, what Khaled must set first.
5. Seeds you wrote: script name, what it creates, how to reset. (You did not run them.)
6. Security: what you checked for the new endpoints, and anything you are not sure about.
7. Decisions you took that this prompt did not cover.
8. Not done or cut, with the reason.
9. node --check: the list of files checked.
10. What Khaled must do by hand (variable NAMES to add to config.env, seeds to run, Atlas actions).

======================================================================
A8. WHEN TO STOP AND ASK
======================================================================
Stop and tell Khaled, in the report, instead of guessing, when: a file is not what this prompt says it is; this prompt needs something that is not in SCHEMA.md; two rules conflict; a package seems necessary; anything needs config.env, a secret or a change outside the allowed folders; MongoDB answers "Transaction numbers are only allowed on a replica set member" (the database must be Atlas or a replica set); an existing Postman request would break.

Now wait for the STEP block.
`````


---

## ستيب 9A: ملف السكيما وتقرير الفروق (من غير تغيير كود)

الزق البلوك ده للـ agent بعد الجزء A. ده ستيب السكيما: هيقف عشان توافق.

`````text
STEP 9A: write the schema file and the drift report (NO code changes in this step)

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; do this step, write the report, STOP.

GOAL
Create the single schema file that both APIs will follow, check it against the code that exists today, and report every difference. Khaled approves the file. Only then does Step 9B change code.

DO
1. Create docs/database/SCHEMA.md at the repository root (next to apps/ and postman/). UTF-8. Its content is the text between the two marker lines below, with ONE exception: section 4.1. Do not copy the marker lines themselves.
2. Section 4.1 (Admin-only collections) is yours to write. Read staffModel.js, sessionModel.js, mfaCredentialModel.js and auditLogModel.js and, for each one, write: the collection name, a table of its fields (name, type, notes, never print a secret value), its indexes, and the line "Client API: no access." Replace the paragraph that tells you to do this.
3. Do not change anything else in the text. If you think something in it is wrong, keep it as written and put your proposal in the report.
4. Drift report: compare, field by field, the six client-side models that exist (userModel, providerProfileModel, providerApplicationModel, providerDocumentModel, interviewModel, practicalExamModel) with sections 4.2, 4.5, 4.6, 4.7, 4.8 and 4.9. Also compare their indexes and their enums with section 3. Show it as a table: collection | field or index | today in the code | in SCHEMA.md | what Step 9B must do. Include fields that exist only in the code (to be removed) and fields that exist only in the schema (to be added).
5. Also list every file that reads or writes a field the schema removes or renames: controllers, utils, dev-data/seedProviders.js, and Postman request files under postman/. One line each: file, field.
6. Do not edit any model, controller, util, seed or Postman file in this step. The only file you create or change is docs/database/SCHEMA.md.
7. Run no command that writes outside docs/.

REPORT (A7), plus: the drift table, the list of files from item 5, and your questions (if any).
Then STOP. Khaled reads SCHEMA.md and says yalla before Step 9B.

=====BEGIN docs/database/SCHEMA.md=====
# Tabibi Go: Database Schema (docs/database/SCHEMA.md)

- schemaVersion: 1
- Date: 2026-11-24
- Status: DRAFT v1. It becomes APPROVED when Khaled says so (the editor then changes this line and nothing else).
- Written by: the Admin API editor (Step 9A). Adopted by: the Admin API and the Client API.

This file is the single source of truth for the shape of the MongoDB database that BOTH APIs use. When it disagrees with the Make documentation (DB tab) or with the old provider-auth SCHEMA.md, THIS FILE WINS. Section 9 lists every difference from the Make documentation.

## 0. Rules for both APIs

1. Names, types, enums, defaults and indexes below are exact. Do not rename, add or drop a field, an enum value or an index in code without changing this file first.
2. To change this file: edit it, raise `schemaVersion`, add one line to the changelog (section 10), and tell Khaled. Then both APIs follow.
3. The Writer column says who may write a field: `C` = Client API, `A` = Admin API, `S` = a seed script that Khaled runs. Never write a field you are not the writer of.
4. Every shared collection is declared in each API with the same collection name, the same fields and enums, and exactly the same indexes. Do not add a private index on a shared collection.
5. Money: see section 6. Ledger entries are append-only.
6. Files (photos, documents) are stored by the Client API. Both APIs treat a file URL as an opaque string and never log it.
7. The only secrets in the database are hashes (`codeHash`, `tokenHash`, staff password hashes). Plain codes, tokens and passwords are never stored or logged.
8. All dates are stored in UTC. Egypt time (Africa/Cairo) is only for display and for reports that group by day.

## 1. Architecture and ownership

- One MongoDB Atlas cluster and ONE database. Each API reads its own `MONGO_URI` from its own `config.env`; both must name the same database.
- The Admin API (`apps/admin/api`, port 3000) and the Client API (`apps/client/api`, port 4000) are two separate programs: separate code, separate secrets, separate login systems. They never call each other over HTTP. The database is where they meet, and this file is the contract.
- Admin-only collections (the Client API never reads or writes them): `staffs`, `sessions`, `mfacredentials`, `auditlogs`.
- Everything else is shared, with the ownership below. Admin staff ids appear in shared collections only as plain ObjectIds (`reviewedBy`, `revokedBy`, `recordedBy`, `createdBy`, `updatedBy`). The Client API never populates them and never shows them.

| Collection | Created by | Admin API may write | Client API may write |
|---|---|---|---|
| users | C | nothing (read: role, phone, email, phoneVerified, isActive, createdAt) | everything |
| patientprofiles | C | only `identityStatus` (inside the review transaction). NEVER read `healthInfo` | everything except setting `identityStatus` to verified or rejected |
| patientverifications | C | `status`, `rejectionReason`, `reviewedAt`, `reviewedBy` | create (status pending) |
| providerprofiles | C | `isApproved`; `balance` only together with a ledger entry | everything else; `balance` only together with a ledger entry |
| providerapplications | C | `status` (review steps), `rejectionReason`, `reviewedAt`, `reviewedBy` | create, `draft` to `submitted`, `rejected` to `draft` (re-apply), profile data |
| providerdocuments | C | `status`, `rejectionReason`, `reviewedAt`, `reviewedBy` | create |
| interviews | A | everything | read only |
| practicalexams | A | everything | read only |
| professions | A, S | everything | read only |
| servicecatalogs | A, S | everything | read only |
| providerserviceaccesses | C | status steps, `rejectionReason`, `reviewedAt`, `reviewedBy`, `revokedAt`, `revokedBy`, `revocationReason` | create (requested), re-request |
| services (cards) | A (on approval) | create the card; set `status` to unpublished when access is revoked | `description`, `price`, `durationMinutes`, `status` (draft, published, unpublished), `publishedAt` |
| bookings | C | nothing (read only) | everything |
| servicerequests, offers, ratings, otpcodes, refreshtokens | C | nothing (not used by Admin) | everything |
| notifications | C and A | insert only | insert, and set `readAt` |
| ledgerentries | C and A | insert only | insert only |
| banktopups | C | `status`, `rejectionReason`, `recordedBy`, `recordedAt`; may also create a row already `recorded` | create (status pending) |
| platformsettings | A, S | everything | read only |

## 2. Conventions

- Field names: camelCase. References to shared collections end with `Id` (`providerId`). References to a staff member are plain ObjectIds named `reviewedBy`, `revokedBy`, `recordedBy`, `createdBy`, `updatedBy`.
- Every collection has `_id`, `createdAt`, `updatedAt` (Mongoose `timestamps: true`), except where a section says otherwise (`ledgerentries` has no `updatedAt`).
- Collection names are written explicitly in the model (third argument of `mongoose.model`). They are the names used in this file.
- Required (Req) means required in the database. `-` means optional.
- "Unique when set" means a unique PARTIAL index with `partialFilterExpression: { field: { $type: 'string' } }`. Never use a plain unique index on an optional field.
- A rejection or revocation reason is text of 5 to 500 characters and is only allowed when the status says so.
- Status changes must be conditional (`findOneAndUpdate` with the current status in the filter) so two people cannot cross each other. The loser gets 409.
- Page size: default 20, never more than 100.

## 3. Shared enums (copy exactly)

| Name | Values |
|---|---|
| USER_ROLES | patient, provider |
| GENDERS | male, female |
| DOCUMENT_TYPES | national_id, degree, internship, license, syndicate_card, bls, experience, certificate, other |
| DOCUMENT_STATUSES | pending, approved, rejected |
| APPLICATION_STATUSES | draft, submitted, under_review, interview_required, approved, rejected |
| ASSESSMENT_TYPES | online, offline |
| ASSESSMENT_STATUSES | scheduled, completed, cancelled, rescheduled |
| ASSESSMENT_RESULTS | pending, passed, failed |
| IDENTITY_STATUSES (patient profile) | none, pending, verified, rejected |
| VERIFICATION_STATUSES (patient verification) | pending, verified, rejected |
| ACCESS_STATUSES | requested, in_assessment, approved, rejected, revoked |
| SERVICE_STATUSES | draft, published, unpublished |
| DELIVERY_MODES | home_visit |
| BOOKING_SOURCES | service, request |
| BOOKING_STATUSES | pending_provider, confirmed, upcoming, in_progress, completed, rated, provider_rejected, cancelled |
| PAYMENT_METHODS | cash |
| PAYMENT_STATUSES | unpaid, paid_cash |
| CANCELLED_BY | patient, provider, system |
| LEDGER_TYPES | welcome_credit, top_up, commission, adjustment |
| TOPUP_STATUSES | pending, recorded, rejected |
| SETTING_KEYS | commission_rate |
| NOTIFICATION_ENTITY_TYPES | booking, service, service_access, service_request, offer, assessment, provider_application, provider_document, patient_verification, bank_topup |
| NOTIFICATION_TYPES | booking_confirmed, booking_rejected, booking_cancelled, booking_upcoming, booking_completed, booking_reminder, booking_no_answer, booking_insufficient_balance, time_proposed, time_proposal_expired, offer_received, offer_accepted, offer_rejected, request_expired, request_cancelled, request_reopened, service_access_requested, assessment_scheduled, assessment_result, service_approved, service_rejected, service_revoked, application_decision, document_rejected, patient_verification_reviewed, balance_low, balance_negative, top_up_recorded, top_up_rejected, balance_adjusted |

## 4. Collections

### 4.1 Admin-only collections (staffs, sessions, mfacredentials, auditlogs)

THE EDITOR WRITES THIS SECTION IN STEP 9A, from the real models `staffModel.js`, `sessionModel.js`, `mfaCredentialModel.js` and `auditLogModel.js`: for each one give the collection name, a table of fields (name, type, notes) and the indexes. Add the line "Client API: no access." under each. Replace this paragraph with that content.

### 4.2 users (collection `users`)

Sign-in identity of patients and providers (phone with an SMS code, or Google). The Admin API only reads it.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| role | String enum USER_ROLES | yes | set at sign-up, never changes | C |
| phone | String | yes | Egyptian mobile in E.164: matches `^\+20(10\|11\|12\|15)\d{8}$` | C |
| email | String | - | lowercase, trimmed | C |
| googleId | String | - | never returned by any API; `select: false` | C |
| phoneVerified | Boolean | yes | default false | C |
| isActive | Boolean | yes | default true. Inactive accounts cannot sign in | C |

Indexes: `{ phone: 1 }` unique. `{ email: 1 }` unique when set. `{ googleId: 1 }` unique when set.

### 4.3 patientprofiles (collection `patientprofiles`)

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| userId | ObjectId (users) | yes | one profile per user | C |
| fullName | String | - | 2 to 80 characters. Locked after identity is verified | C |
| dateOfBirth | Date | - | the patient must be 16 or older. Locked after identity is verified | C |
| gender | String enum GENDERS | - | | C |
| location | Object `{ governorate, area, address, coordinates }` | - | `coordinates` is a GeoJSON Point | C |
| healthInfo | Object `{ conditions[], allergies[], medications[], notes }` | - | `select: false`. The Admin API must NEVER read it | C |
| identityStatus | String enum IDENTITY_STATUSES | yes | default `none`. Cache of the latest verification (see 5.3) | C and A |

Indexes: `{ userId: 1 }` unique. `{ identityStatus: 1, createdAt: -1 }`.

### 4.4 patientverifications (collection `patientverifications`)

One row per identity submission. A patient can submit again after a rejection.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| patientId | ObjectId (patientprofiles) | yes | | C |
| idDocumentUrl | String | yes | photo of the national ID. Opaque, never logged | C |
| selfieUrl | String | yes | selfie. Opaque, never logged | C |
| status | String enum VERIFICATION_STATUSES | yes | default `pending` | C creates, A decides |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |
| reviewedAt | Date | - | | A |
| reviewedBy | ObjectId (staffs) | - | | A |

Indexes: `{ patientId: 1, createdAt: -1 }`. `{ status: 1, createdAt: 1 }`. `{ patientId: 1 }` unique with `partialFilterExpression: { status: 'pending' }` (only one pending submission per patient).

### 4.5 providerprofiles (collection `providerprofiles`)

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| userId | ObjectId (users) | yes | one profile per user | C |
| professionId | ObjectId (professions) | - | chosen during onboarding. Locked after the first service request | C |
| fullName | String | - | required before the application is submitted | C |
| photoUrl | String | - | opaque | C |
| bio | String | - | up to 1000 characters | C |
| yearsOfExperience | Number | - | 0 to 60 | C |
| education | Array of `{ degree, institution, year }` | - | | C |
| certifications | Array of `{ name, issuer, year }` | - | | C |
| serviceArea | Object `{ governorates[], radiusKm }` | - | | C |
| availability | Object `{ weeklySlots: [{ day, from, to }] }` | - | `day` 0 to 6, `from` and `to` are `HH:mm` | C |
| baseLocation | Object `{ coordinates: [lng, lat] }` | - | | C |
| isApproved | Boolean | yes | default false. Set to true when the application is approved (Admin) | A |
| ratingAvg | Number | - | 0 to 5. Empty (null) while `ratingCount` is 0 | C |
| ratingCount | Number | yes | default 0 | C |
| balance | Number (integer) | yes | PIASTRES. Default 0. Changes ONLY together with a ledger entry, in one transaction, with `$inc` (section 6) | C and A |

Indexes: `{ userId: 1 }` unique. `{ professionId: 1, isApproved: 1 }`. `{ 'baseLocation.coordinates': '2dsphere' }`.

### 4.6 providerapplications (collection `providerapplications`)

One application per provider.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | one application per provider | C |
| professionId | ObjectId (professions) | yes once submitted | snapshot of the profile profession when it was submitted | C |
| licenseNumber | String | - | up to 50 characters | C |
| licenseExpiry | Date | - | | C |
| status | String enum APPLICATION_STATUSES | yes | default `draft`. See 5.1 | C and A |
| submittedAt | Date | - | | C |
| reviewedAt | Date | - | time of the last review step. For approved or rejected it is the decision time | A |
| reviewedBy | ObjectId (staffs) | - | | A |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |

Indexes: `{ providerId: 1 }` unique. `{ status: 1, submittedAt: 1 }`.

### 4.7 providerdocuments (collection `providerdocuments`)

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| applicationId | ObjectId (providerapplications) | yes | | C |
| providerId | ObjectId (providerprofiles) | yes | | C |
| documentType | String enum DOCUMENT_TYPES | yes | | C |
| fileUrl | String | yes | opaque, never logged | C |
| fileName | String | yes | | C |
| status | String enum DOCUMENT_STATUSES | yes | default `pending` | C creates, A decides |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |
| reviewedAt | Date | - | | A |
| reviewedBy | ObjectId (staffs) | - | | A |

Indexes: `{ applicationId: 1, documentType: 1 }`. `{ providerId: 1 }`.

A rejected document does not change the application status. The provider uploads a new document of the same type. Old rejected rows stay as history.

### 4.8 interviews (collection `interviews`)

The interview of a provider application. Created and managed by the Admin API. The Client API only reads it (to show the provider the date and link or place).

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| applicationId | ObjectId (providerapplications) | yes | | A |
| interviewType | String enum ASSESSMENT_TYPES | yes | | A |
| scheduledAt | Date | yes | | A |
| meetingUrl | String | - | https link. Required when online | A |
| location | String | - | 3 to 300 characters. Required when offline | A |
| description | String | - | up to 1000 characters | A |
| status | String enum ASSESSMENT_STATUSES | yes | default `scheduled` | A |
| result | String enum ASSESSMENT_RESULTS | yes | default `pending`. Set once, only when `completed` | A |
| notes | String | - | up to 2000 characters. For staff only. The Client API must never return it | A |
| reviewedBy | ObjectId (staffs) | - | last staff who changed it | A |

Indexes: `{ applicationId: 1 }`. `{ status: 1, scheduledAt: 1 }`.

### 4.9 practicalexams (collection `practicalexams`)

Same fields as `interviews`, with `examType` instead of `interviewType`, plus the two fields below. Admin writes it, Client reads it.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| applicationId | ObjectId (providerapplications) | yes | | A |
| serviceAccessId | ObjectId (providerserviceaccesses) | - | empty for an exam of the whole application; set for the exam of ONE service | A |
| checklist | Array of `{ item: String, passed: Boolean }` | - | required when `serviceAccessId` is set. Copied from the catalog `practicalChecklist` when the exam is scheduled, with `passed` empty (null) until the examiner marks it | A |
| examType | String enum ASSESSMENT_TYPES | yes | | A |

Other fields: `scheduledAt`, `meetingUrl`, `location`, `description`, `status`, `result`, `notes`, `reviewedBy`: exactly as in 4.8.

Result rule: when `serviceAccessId` is set, the Admin API computes `result` when the exam is completed: `passed` if every checklist item has `passed: true`, otherwise `failed`. It is never typed by hand. An exam without `serviceAccessId` records its result by hand (as built in Step 7).

Indexes: `{ applicationId: 1 }`. `{ serviceAccessId: 1 }`. `{ status: 1, scheduledAt: 1 }`.

### 4.10 professions (collection `professions`)

Reference data. Created by the Admin API (screen or seed). The Client API only reads it.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| code | String | yes | lowercase letters, digits and underscore, 3 to 30 characters. Never changes | A, S |
| nameAr | String | yes | 2 to 60 characters | A, S |
| nameEn | String | yes | 2 to 60 characters | A, S |
| requiredDocumentTypes | Array of DOCUMENT_TYPES | yes | 1 to 9 items, no duplicates, must include `national_id` | A, S |
| isActive | Boolean | yes | default true. An inactive profession is hidden from new sign-ups | A, S |

Indexes: `{ code: 1 }` unique.

### 4.11 servicecatalogs (collection `servicecatalogs`)

The list of services providers can ask to offer. Created and edited by the owner or a super-admin in the Admin API. Services are deactivated, never deleted.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| code | String | yes | `^[a-z0-9][a-z0-9_-]{2,39}$`. Never changes | A, S |
| nameAr | String | yes | 3 to 100 characters | A, S |
| nameEn | String | yes | 3 to 100 characters | A, S |
| descriptionAr | String | - | up to 1000 characters | A, S |
| descriptionEn | String | - | up to 1000 characters | A, S |
| professionIds | Array of ObjectId (professions) | yes | 1 to 5 items | A, S |
| isActive | Boolean | yes | default true. Inactive items disappear from "available services" only. Cards that already exist stay as they are | A, S |
| requiresPracticalExam | Boolean | yes | default true. When false, an admin may approve the access without an exam | A, S |
| practicalChecklist | Array of String | yes | each item 3 to 200 characters. 1 to 15 items when `requiresPracticalExam` is true, may be empty otherwise | A, S |
| requirements | Array of String | - | 0 to 10 items, each up to 200 characters. Shown to the provider as the conditions of the service (not uploaded documents) | A, S |
| durationOptions | Array of Number | yes | 1 to 6 unique integers, each from 15 to 480 and a multiple of 5, sorted ascending | A, S |
| priceReference | Object `{ min, max }` | - | EGP. `0 < min <= max <= 100000`, at most 2 decimals | A, S |
| eligibility | Object `{ minRating, maxRating }` | - | both optional, each 0 to 5 with at most one decimal. Rule: provider `ratingAvg >= minRating` and `ratingAvg < maxRating`. When both are set, `minRating < maxRating`. A provider with no ratings (`ratingCount` 0) only sees items WITHOUT an eligibility rule. Checked by the Client API when the provider requests the service, never afterwards | A, S |

Indexes: `{ code: 1 }` unique. `{ isActive: 1, professionIds: 1 }`.

### 4.12 providerserviceaccesses (collection `providerserviceaccesses`)

One row per provider and catalog item: the provider's request to offer a service, and its review.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | | C |
| catalogId | ObjectId (servicecatalogs) | yes | | C |
| status | String enum ACCESS_STATUSES | yes | default `requested`. See 5.4 | C and A |
| requestedAt | Date | yes | set on every (re-)request | C |
| reviewedAt | Date | - | approve or reject time | A |
| reviewedBy | ObjectId (staffs) | - | | A |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |
| revokedAt | Date | - | | A |
| revokedBy | ObjectId (staffs) | - | | A |
| revocationReason | String | - | required when `revoked`, forbidden otherwise | A |

Indexes: `{ providerId: 1, catalogId: 1 }` unique. `{ status: 1, requestedAt: 1 }`.

Re-request: allowed only for `rejected` or `revoked`, and only 30 days after `reviewedAt` (rejected) or `revokedAt` (revoked). The Client API then sets `status: requested`, sets `requestedAt`, and clears `reviewedAt`, `reviewedBy`, `rejectionReason`, `revokedAt`, `revokedBy`, `revocationReason`. The history stays in the Admin audit log.

### 4.13 services (collection `services`): the service card

Created by the Admin API when an access is approved. The provider completes and publishes it.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | | A |
| catalogId | ObjectId (servicecatalogs) | yes | | A |
| serviceAccessId | ObjectId (providerserviceaccesses) | yes | one card per access | A |
| titleAr | String | yes | copy of the catalog `nameAr` when created. Locked | A |
| titleEn | String | yes | copy of the catalog `nameEn` when created. Locked | A |
| description | String | - | up to 1000 characters. Needed to publish | C |
| price | Number | - | EGP, more than 0, at most 2 decimals, inside the catalog `priceReference` when there is one. Needed to publish | C |
| durationMinutes | Number | - | one of the catalog `durationOptions`. Needed to publish | C |
| deliveryMode | String enum DELIVERY_MODES | yes | `home_visit`. Locked | A |
| status | String enum SERVICE_STATUSES | yes | default `draft`. See 5.5 | C and A |
| publishedAt | Date | - | | C |

Indexes: `{ serviceAccessId: 1 }` unique. `{ providerId: 1, status: 1 }`. `{ catalogId: 1, status: 1 }`.

### 4.14 bookings (collection `bookings`): read only for the Admin API

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| patientId | ObjectId (patientprofiles) | yes | | C |
| providerId | ObjectId (providerprofiles) | yes | | C |
| source | String enum BOOKING_SOURCES | yes | | C |
| serviceId | ObjectId (services) | - | set when source is `service` | C |
| requestId | ObjectId (servicerequests) | - | set when source is `request` | C |
| offerId | ObjectId (offers) | - | set when it comes from an accepted offer | C |
| catalogId | ObjectId (servicecatalogs) | yes | | C |
| deliveryMode | String enum DELIVERY_MODES | yes | | C |
| price | Number | yes | EGP snapshot at booking time | C |
| address | String | yes | snapshot | C |
| scheduledAt | Date | yes | | C |
| durationMinutes | Number | yes | snapshot, used for overlap checks | C |
| status | String enum BOOKING_STATUSES | yes | See 5.7 | C |
| paymentMethod | String enum PAYMENT_METHODS | yes | | C |
| paymentStatus | String enum PAYMENT_STATUSES | yes | | C |
| cancelledBy | String enum CANCELLED_BY | - | | C |
| cancelReason | String | - | | C |
| rejectionReason | String | - | set when the provider rejects | C |
| proposedScheduledAt | Date | - | open time proposal | C |
| proposalExpiresAt | Date | - | | C |
| reminderOneSentAt | Date | - | | C |
| reminderTwoSentAt | Date | - | | C |
| completedAt | Date | - | set when status becomes `completed` | C |

Indexes: `{ status: 1, scheduledAt: -1 }`. `{ providerId: 1, scheduledAt: -1 }`. `{ patientId: 1, scheduledAt: -1 }`. `{ createdAt: -1 }`.

### 4.15 notifications (collection `notifications`)

In-app notifications. Both APIs insert; the Client API shows them and sets `readAt`. Email and SMS are not part of the MVP.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| userId | ObjectId (users) | yes | recipient | C and A |
| type | String enum NOTIFICATION_TYPES | yes | | C and A |
| title | String | yes | up to 100 characters | C and A |
| body | String | yes | up to 500 characters | C and A |
| entityType | String enum NOTIFICATION_ENTITY_TYPES | - | | C and A |
| entityId | ObjectId | - | | C and A |
| eventKey | String | - | makes a notification happen only once. See section 8 | C and A |
| readAt | Date | - | | C |

Indexes: `{ userId: 1, readAt: 1, createdAt: -1 }`. `{ eventKey: 1 }` unique when set.

### 4.16 ledgerentries (collection `ledgerentries`): append-only

Every change of a provider's balance. Never updated, never deleted (both APIs block `save` on an existing row and every update and delete operation, like the audit log does). A correction is a new `adjustment` entry.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | | C and A |
| type | String enum LEDGER_TYPES | yes | | C and A |
| amount | Number (integer) | yes | PIASTRES, not zero. Positive adds money, negative takes money | C and A |
| balanceAfter | Number (integer) | yes | PIASTRES. The balance right after this entry (from the `$inc` result) | C and A |
| reference | String | - | booking id, top-up id or transfer reference this entry belongs to | C and A |
| reason | String | - | 5 to 300 characters. Required for `adjustment` | A |
| createdBy | ObjectId (staffs) | - | empty for entries made by the system | A |
| idempotencyKey | String | yes | stops the same entry being posted twice. Formats: `welcome:<providerId>`, `topup:<banktopupId>`, `commission:<bookingId>`, `adjustment:<requestId>` | C and A |
| meta | Object `{ bookingPrice, rate }` | - | for `commission`: the booking price in EGP and the rate used | C |

Only `createdAt` exists (no `updatedAt`).

Indexes: `{ idempotencyKey: 1 }` unique. `{ providerId: 1, createdAt: -1 }`. `{ type: 1, createdAt: -1 }`.

### 4.17 banktopups (collection `banktopups`)

A bank transfer from a provider to the platform. The provider says "I transferred X with reference R". An admin matches it with the bank statement and records it. An admin can also record a transfer directly.

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| providerId | ObjectId (providerprofiles) | yes | | C and A |
| amount | Number (integer) | yes | PIASTRES, at least 20000 (200 EGP) | C and A |
| transferReference | String | yes | 3 to 64 characters, letters, digits, space, `-`, `_`, `/`. Unique | C and A |
| status | String enum TOPUP_STATUSES | yes | default `pending`. See 5.6 | C creates, A decides |
| rejectionReason | String | - | required when `rejected`, forbidden otherwise | A |
| recordedBy | ObjectId (staffs) | - | set when `recorded` | A |
| recordedAt | Date | - | set when `recorded` | A |

Indexes: `{ transferReference: 1 }` unique. `{ status: 1, createdAt: 1 }`. `{ providerId: 1, createdAt: -1 }`.

### 4.18 platformsettings (collection `platformsettings`)

| Field | Type | Req | Rules | W |
|---|---|---|---|---|
| key | String | yes | one of SETTING_KEYS | A, S |
| value | Number | yes | for `commission_rate`: a fraction from 0 to 0.5 (0.10 means 10%), at most 4 decimals | A, S |
| updatedBy | ObjectId (staffs) | - | last staff who changed it | A |

Indexes: `{ key: 1 }` unique. If `commission_rate` does not exist yet, both APIs use 0.10.

### 4.19 Client-only collections

`otpcodes`, `refreshtokens`, `servicerequests`, `offers`, `ratings`: defined only by the Make documentation (OTP_CODE, REFRESH_TOKEN, SERVICE_REQUEST, OFFER, RATING) with no change. The Admin API never reads or writes them.

## 5. State machines

Each change in a state machine is a conditional update (section 2).

### 5.1 Provider application

| From | To | Who | Condition |
|---|---|---|---|
| draft | submitted | C | profile complete and every document type in the profession `requiredDocumentTypes` has a non-rejected document |
| submitted | under_review | A | |
| under_review | interview_required | A | every required document type has an approved document and no document is still pending |
| interview_required | approved | A | every required document type approved, no pending document, an interview `completed` with result `passed`, and no interview or exam still open. Also sets `providerprofiles.isApproved = true` in the same transaction |
| under_review, interview_required | rejected | A | reason of 5 to 500 characters |
| interview_required | rejected | A (automatic) | an interview is recorded as `failed`. Reason "Failed interview" |
| rejected | draft | C | the provider re-applies at any time |

`approved` is final in the MVP. There is no way to withdraw an approval yet.

### 5.2 Document

`pending` to `approved` or `rejected` (A). While the application is `under_review` or `interview_required`, an admin may change an `approved` or `rejected` document to the other value (a changed mind). A new upload is a new row with `pending`.

### 5.3 Patient verification and `identityStatus`

| Event | verification.status | patientprofiles.identityStatus |
|---|---|---|
| patient submits photos (C) | new row `pending` | `pending` |
| admin approves (A) | `verified` | `verified` |
| admin rejects (A) | `rejected` | `rejected` |

The two writes of an admin decision happen in one transaction. After `verified`, the Client API locks `fullName` and `dateOfBirth`.

### 5.4 Provider service access

| From | To | Who | Condition |
|---|---|---|---|
| (none) | requested | C | the provider is approved, the profession matches, the eligibility rule is met |
| requested | in_assessment | A | a practical exam is scheduled for it (happens automatically) |
| requested, in_assessment | approved | A | if `requiresPracticalExam`: a completed exam with result `passed` exists and no exam is still open. Creates the service card in the same transaction |
| requested, in_assessment | rejected | A | reason 5 to 500 characters |
| in_assessment | rejected | A (automatic) | the exam is recorded as failed. Reason "Failed practical exam" |
| approved | revoked | A | reason 5 to 500 characters. Sets the card to `unpublished` in the same transaction. Bookings that already exist continue normally |
| rejected, revoked | requested | C | 30 days after the decision (section 4.12) |

### 5.5 Service card

`draft` to `published` (C, when description, price and duration are valid and the access is `approved`). `published` to `unpublished` and back (C, only while the access is `approved`). `published` or `draft` to `unpublished` (A, when the access is revoked).

### 5.6 Bank top-up

| From | To | Who |
|---|---|---|
| pending | recorded | A (writes the ledger entry and the balance in the same transaction) |
| pending | rejected | A (reason required) |
| (none) | recorded | A (direct record by an admin) |

### 5.7 Booking (the Admin API only reads)

`pending_provider` to `confirmed`, `provider_rejected` or `cancelled`. `confirmed` to `upcoming` or `cancelled`. `upcoming` to `in_progress` or `cancelled`. `in_progress` to `completed`. `completed` to `rated`. All of these are done by the Client API.

## 6. Money rules

- Balances, ledger amounts, top-ups and adjustments are INTEGER PIASTRES (1 EGP = 100 piastres). Field names stay `balance`, `amount`, `balanceAfter`; the unit is piastres.
- Prices (catalog `priceReference`, service `price`, offer price, booking `price`) are EGP numbers with at most 2 decimals. Convert with `Math.round(egp * 100)`.
- Commission is taken when a booking completes (Client API): `commission = Math.round(bookingPricePiastres * rate)`, written as a `commission` ledger entry with `amount = -commission`, `reference = bookingId`, `meta = { bookingPrice, rate }`. The rate is `platformsettings.commission_rate`. The Admin API never takes commission.
- Welcome credit: the Client API writes one `welcome_credit` entry of 5000 piastres (50 EGP) when the provider account is created (`idempotencyKey: welcome:<providerId>`).
- Minimum top-up: 20000 piastres. An adjustment is not zero and its size is at most 1000000 piastres (10000 EGP).
- Balance may become negative (a commission after the balance ran out). A zero or negative balance pauses new accepts and offers (Client API rule).
- Posting an entry (same algorithm in both APIs, always inside a transaction):
  1. `providerprofiles.findOneAndUpdate({ _id: providerId }, { $inc: { balance: amount } }, { returnDocument: 'after', session })`
  2. `ledgerentries.create([{ ..., balanceAfter: updated.balance, idempotencyKey }], { session })`
  3. If step 2 fails with a duplicate `idempotencyKey`, abort: the entry was already posted.
- Nobody ever edits or deletes a ledger entry or `balanceAfter`.

## 7. Transactions and safety

- Multi-document writes use a MongoDB transaction (Atlas supports it). These are: patient decision (verification + profile), application approval (application + `isApproved`), access approval (access + card), access revoke (access + card), top-up record (top-up + ledger + balance), adjustment (ledger + balance), and the Client API's commission.
- Audit log lines and notifications are written AFTER the transaction commits and never break the request.
- Duplicate protection: unique indexes (`transferReference`, `idempotencyKey`, `eventKey`, `serviceAccessId`, `{ providerId, catalogId }`).

## 8. Notifications

- One notification = one row in `notifications`. Titles and bodies are Arabic. They never contain staff names or internal notes.
- `eventKey` makes each event happen once. The Admin API uses `<type>:<entityId>:<decisionTimeMs>` (decision time in milliseconds, the same value stored in `reviewedAt`, `revokedAt` or `recordedAt`). The Client API uses its own keys (for example `booking_reminder:<bookingId>:1`). Inserting a row whose `eventKey` already exists is not an error: ignore it.
- Admin API events: `application_decision`, `document_rejected`, `assessment_scheduled`, `assessment_result`, `service_approved`, `service_rejected`, `service_revoked`, `patient_verification_reviewed`, `top_up_recorded`, `top_up_rejected`, `balance_adjusted`.

## 9. Amendments to the Make documentation

| # | Change | Why |
|---|---|---|
| A-01 | `users` is phone first (phone required, email optional, Google). The old provider-auth SCHEMA.md (email and password) is replaced | Decision 1 of the documentation |
| A-02 | ADR-005 changes: both APIs share one database and this file is the contract. No `/internal` routes and no service token in the MVP. Moved to the backlog | 12-day deadline; one team owns both sides |
| A-03 | Admin references are plain ObjectIds named `reviewedBy`, `revokedBy`, `recordedBy`, `createdBy`, `updatedBy` (documentation: `...ByAdminId`). `decidedAt`, `decidedByAdminId`, `decisionReason` of applications and accesses become `reviewedAt`, `reviewedBy`, `rejectionReason`. The Admin collection is `staffs` with roles owner, super-admin, admin | Names of the code that already exists |
| A-04 | PROFESSION gets `requiredDocumentTypes` and `isActive` | Required documents per profession |
| A-05 | PROVIDER_DOCUMENT `documentType` adds `degree`, `internship`, `syndicate_card`, `bls`, `experience` | Required documents per profession |
| A-06 | SERVICE_CATALOG gets `descriptionAr`, `descriptionEn`, `requiresPracticalExam`, `eligibility`, and is created and edited from the Admin API (Decision 4 changes) | Owner creates services from the dashboard and can target by profession and rating |
| A-07 | ASSESSMENT is stored as two collections, `interviews` and `practicalexams`. Mode values are `online` and `offline` (documentation: video, onsite). `practicalexams` gets `serviceAccessId` and `checklist` | What is already built and tested |
| A-08 | PROVIDER_APPLICATION keeps `professionId` (snapshot) next to `licenseNumber` and `licenseExpiry` | The admin list and the required documents need it |
| A-09 | PROVIDER_PROFILE `balance` is in piastres (documentation said EGP). `ratingAvg` is empty while there are no ratings | The ledger is in piastres |
| A-10 | SERVICE `title` becomes `titleAr` and `titleEn` | The app is bilingual |
| A-11 | NOTIFICATION gets `eventKey`; types add `top_up_rejected` and `balance_adjusted`; entity types add `bank_topup` | Idempotency and two new events |
| A-12 | LEDGER_ENTRY gets `idempotencyKey` and `meta`; `createdByAdminId` becomes `createdBy` | Idempotency and an audit trail for commission |
| A-13 | BANK_TOPUP status adds `rejected` and gets `rejectionReason` | An admin must be able to refuse a transfer that does not match |
| A-14 | BOOKING gets `completedAt` | Reports |
| A-15 | A failed practical exam rejects the service access automatically (Decision 18) | Documentation Decision 18 |
| A-16 | The interview is mandatory for approval, and a failed interview rejects the application automatically (Decisions 17 and 21). Exams of the whole application (Step 7) stay optional | Documentation Decisions 17 and 21 |
| A-17 | The Admin API creates the service card when it approves an access | There is no `/internal` call any more |

## 10. Changelog

- v1 (2026-11-24): first version.
=====END docs/database/SCHEMA.md=====
`````


---

## ستيب 9B: مواءمة الكود مع السكيما وإضافة الـ helpers

الزق البلوك ده للـ agent بعد ما يخلّص اللي قبله وتراجع تقريره.

`````text
STEP 9B: make the code follow the schema, and add the shared helpers

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; targeted edits on shared files; do this step, write the report, STOP.

PREREQUISITE: docs/database/SCHEMA.md exists and Khaled approved it (he said yalla). Read it again before you start. If it is missing, STOP.

GOAL
Nothing new for the user yet. The six existing client-side models, the seed and the provider controllers must match SCHEMA.md exactly, and the helpers every later step needs must exist. All behaviour that Steps 5, 6 and 7 tested must keep working.

DO
1. Models. Bring userModel, providerProfileModel, providerApplicationModel, providerDocumentModel, interviewModel and practicalExamModel to exactly what SCHEMA.md says: field names, types, enums, defaults, validators of shape, and the indexes (same keys and options, including the partial unique indexes). Use the enums from SCHEMA.md section 3. Notes:
   - userModel: phone is required and must match the Egyptian mobile pattern; email is optional (unique when set); googleId is select:false (unique when set); remove passwordHash and emailVerified. Keep a toJSON that never leaks googleId.
   - providerProfileModel: add isApproved, ratingAvg, ratingCount, balance (integer piastres, default 0), baseLocation, structured education, certifications, serviceArea, availability; rename profilePhoto to photoUrl; remove the fields the schema does not have (for example specializationIds, location as text, professionalLicense, previousExperience).
   - providerApplicationModel: licenseNumber, licenseExpiry; remove professionalInformation and specializationIds; providerId is unique; keep professionId, status, rejectionReason, submittedAt, reviewedAt, reviewedBy and the existing "rejectionReason only when rejected" check.
   - providerDocumentModel: documentType is the enum.
   - practicalExamModel: add serviceAccessId (ref 'ProviderServiceAccess', the model comes in Step 14) and checklist (array of { item, passed } with no _id on each item, passed Boolean default null). When serviceAccessId is set, checklist must have at least one item.
   - Keep every existing validator that is not in conflict with the schema (online needs meetingUrl, offline needs location, and so on).
2. constants.js: add SCHEMA_VERSION = 1 and the enums these six models need (DOCUMENT_TYPES and the others you use). Do not remove existing exports. Each later step adds its own enums and audit actions.
3. Health route: GET /api/v1/health also answers schemaVersion (from constants).
4. New helpers (small files with a header comment):
   - utils/inTransaction.js: inTransaction(async (session) => {...}) starts a session, runs the callback with session.withTransaction, ends the session in finally, and returns what the callback returned. If MongoDB answers that transactions need a replica set, throw an AppError (500, not operational leak) whose logged text says "MongoDB transactions need Atlas or a replica set".
   - utils/objectId.js: isId(value) is true only for a string that matches /^[0-9a-f]{24}$/i.
   - utils/escapeRegex.js: escapes every regex special character in a string.
   - utils/appError.js and middlewares/errorHandler.js: AppError accepts an optional third argument { code, details } (details is an array of short strings). The error handler answers { status, message, code?, details? } in production and in development. Nothing else about the handler changes. AppError calls with two arguments behave exactly as before.
   - models/notificationModel.js (SCHEMA 4.15; the Admin API only inserts), utils/labels.js (Arabic names of the document types, below), utils/notificationTemplates.js and utils/notify.js:
       notify(userId, type, { variant, entityType, entityId, eventKey, vars }) builds title and body from the template, inserts one row, and NEVER throws. If the insert fails because eventKey already exists, ignore it. Any other failure is logged to the console as "NOTIFY FAILED: <type>" with the error message only.
       Build eventKey with notify.key(type, entityId, decisionDate) = `${type}:${entityId}:${decisionDate.getTime()}`.
       Format dates with Intl.DateTimeFormat('ar-EG', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Cairo' }) and money with Intl.NumberFormat('ar-EG') on EGP (piastres / 100).
   Document type labels (utils/labels.js, key: label): national_id: بطاقة الرقم القومي; degree: شهادة التخرج; internship: شهادة الامتياز; license: ترخيص مزاولة المهنة; syndicate_card: كارنيه النقابة; bls: شهادة BLS; experience: شهادة الخبرة; certificate: شهادة; other: مستند آخر.
   Templates (type, variant: title / body). Variables are written as {name}:
     application_decision, approved: تم قبول طلبك / مبروك! تم قبول طلب انضمامك كمقدّم خدمة. تقدر دلوقتي تختار الخدمات اللي بتقدّمها.
     application_decision, rejected: تم رفض طلبك / تم رفض طلب انضمامك. السبب: {reason}. تقدر تقدّم من جديد في أي وقت.
     document_rejected: تم رفض أحد مستنداتك / تم رفض مستند «{documentLabel}». السبب: {reason}. ارفع نسخة جديدة.
     assessment_scheduled, interview: تم تحديد موعد المقابلة / موعد المقابلة: {when}. {where}
     assessment_scheduled, exam: تم تحديد موعد الامتحان العملي / موعد الامتحان العملي{forService}: {when}. {where}
        where = online: الرابط: {meetingUrl}; offline: المكان: {location}. forService = " لخدمة «{serviceName}»" when there is a service.
     assessment_result, interview_passed: تم اجتياز المقابلة / مبروك! نجحت في المقابلة.
     assessment_result, interview_failed: لم يتم اجتياز المقابلة / للأسف لم تنجح في المقابلة، وتم رفض الطلب. تقدر تقدّم من جديد في أي وقت.
     assessment_result, exam_passed: تم اجتياز الامتحان العملي / مبروك! نجحت في الامتحان العملي{forService}.
     assessment_result, exam_failed: لم يتم اجتياز الامتحان العملي / للأسف لم تنجح في الامتحان العملي{forService}. تقدر تطلب الخدمة تاني بعد ٣٠ يوم.
     service_approved: تم قبول خدمة / تم قبول خدمة «{serviceName}». أكمل بيانات الكارت وانشره عشان تظهر للمرضى.
     service_rejected: تم رفض خدمة / تم رفض خدمة «{serviceName}». السبب: {reason}. تقدر تطلبها تاني بعد ٣٠ يوم.
     service_revoked: تم سحب خدمة / تم سحب خدمة «{serviceName}». السبب: {reason}.
     patient_verification_reviewed, verified: تم توثيق هويتك / تم قبول بطاقتك. تقدر دلوقتي تحجز وتبعت طلبات.
     patient_verification_reviewed, rejected: تم رفض توثيق الهوية / السبب: {reason}. ارفع صور جديدة وحاول تاني.
     top_up_recorded: تم تسجيل شحن رصيدك / تم إضافة {amountEgp} جنيه لرصيدك.
     top_up_rejected: تم رفض طلب الشحن / السبب: {reason}.
     balance_adjusted, credit: تم تعديل رصيدك / تم إضافة {amountEgp} جنيه إلى رصيدك. السبب: {reason}.
     balance_adjusted, debit: تم تعديل رصيدك / تم خصم {amountEgp} جنيه من رصيدك. السبب: {reason}.
   A template whose variables are missing must not crash: use an empty string for a missing variable.
5. dev-data/seedProviders.js: make it create data that follows the new models (valid Egyptian phone numbers, photoUrl, serviceArea object, education array, documentType values from the enum, no removed fields). Keep its behaviour: fixed email pattern, does nothing if the data exists, --reset deletes only its own fake data. Keep a fake random professionId for now (professions arrive in Step 10).
6. providerApplicationController: update the selects and populates that name renamed or removed fields (for example profilePhoto, location). Search every file under apps/admin/api/src for removed field names and fix what you find. Do not change behaviour.
7. Postman: search postman/ for the removed or renamed field names in request bodies, scripts and descriptions and fix them. Do not add a folder.
8. BACKLOG.md: change the "Out of scope" line so it says that docs/ and postman/ are allowed too, and add these postponed items, one line each with the reason: /internal API with a service token (phase 2, replaced by the shared schema); splitting into two databases (needs two connections and cross-database populate); email and SMS delivery of notifications; per-service uploaded documents; admin cancel or refund of bookings (decision 9 open); commission per profession or service; deactivating client accounts (decision 52 open); searching patients by phone or name; CSV or PDF export of reports; Redis store for the rate limiters (needed if more than one API instance runs); reinstating a revoked service (decision 22 open); withdrawing a provider approval.
9. SCHEMA.md: change only the Status line to "APPROVED v1 (2026-11-24, Khaled)".

DONE WHEN (what Khaled will check)
- Khaled runs: npm run seed:providers -- --reset. Then Steps 5, 6 and 7 of the Postman collection pass as before (the list shows the same fields except the renamed ones).
- GET /api/v1/health shows schemaVersion 1.
- node --check passes on every file you touched.
- You list, for each of the six models, "matches SCHEMA.md: yes" with the indexes you declared.

Then STOP and write the report (A7).
`````


---

## ستيب 10: المستندات المطلوبة لكل مهنة ومراحل التوثيق وقاعدة الموافقة

الزق البلوك ده للـ agent بعد ما يخلّص اللي قبله وتراجع تقريره.

`````text
STEP 10: professions, required documents per profession, verification stages, and the approval rule

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; targeted edits on shared files; do this step, write the report, STOP.

PREREQUISITE: Step 9B is done (models follow SCHEMA.md; utils/inTransaction, notify, objectId, escapeRegex, labels exist; AppError accepts { code, details }). If not, STOP.

GOAL
Today an application can be approved when "every document is approved", whatever the documents are, and the interview is optional. Khaled's rules are stricter and depend on the profession: each profession has its own list of required documents, the review screen must show what is missing, the four verification stages are computed from the documents and the interview, and an application can only be approved after documents are complete and an interview was passed. Build exactly that. Read SCHEMA.md sections 4.5 to 4.10 and 5.1 first.

----------------------------------------------------------------------
PART 1. PROFESSIONS (reference data)
----------------------------------------------------------------------
1. Model professionModel.js, collection professions, exactly SCHEMA.md 4.10 (code, nameAr, nameEn, requiredDocumentTypes, isActive; unique index on code). AUDIT_TARGET_MODELS gets 'Profession'. AUDIT_ACTIONS gets 'profession.created' and 'profession.updated'.
2. Routes /api/v1/professions (professionRoutes.js, professionController.js). All routes use protect:
   - GET /            any logged-in staff. Query active=true|false|all (default all). Not paginated (the list is small). Sorted by nameEn.
   - GET /:id         any logged-in staff.
   - POST /           restrictTo('owner', 'super-admin'). Body: code, nameAr, nameEn, requiredDocumentTypes. Answer 201. A duplicate code answers 409.
   - PATCH /:id       restrictTo('owner', 'super-admin'). Body (all optional, at least one): nameAr, nameEn, requiredDocumentTypes, isActive. The code never changes: if the body has code, answer 400.
3. Validation: code 3 to 30 characters of lowercase letters, digits and underscore; names 2 to 60 characters; requiredDocumentTypes is an array of 1 to 9 values from DOCUMENT_TYPES, no duplicates, and it must contain national_id; isActive is a Boolean.
4. Changing requiredDocumentTypes only affects applications that are not decided yet (the rules below read the current list). Deactivating a profession only hides it from new sign-ups.
5. Every write is audited (meta: { code }).

----------------------------------------------------------------------
PART 2. REQUIRED DOCUMENTS PER PROFESSION (Khaled's table)
----------------------------------------------------------------------
Document types: national_id, degree, internship, license, syndicate_card, bls, experience, certificate, other.

| Document type | Physiotherapy | Nursing |
|---|---|---|
| national_id (بطاقة الرقم القومي) | required | required |
| degree (شهادة البكالوريوس أو التخرج) | required | required |
| internship (شهادة سنة الامتياز أو التدريب) | required | optional |
| license (ترخيص مزاولة المهنة) | required | required |
| syndicate_card (كارنيه النقابة) | required | required |
| bls (شهادة BLS) | optional | required |
| experience (شهادات الخبرة) | required | required |
| certificate and other (دراسات عليا، دورات) | optional | optional |

So the stored lists are:
- physiotherapist: national_id, degree, internship, license, syndicate_card, experience
- nurse: national_id, degree, license, syndicate_card, bls, experience
A new profession is a new row (POST /professions), with no code change.

Limits that must stay in the comments and in the API guide: checking documents with the issuing bodies (Ministry of Health, syndicates) and calling previous workplaces is done BY HAND by the admin. The system only gives a place to approve or reject each document with a reason, and a place for the call result in the interview notes (notes are for staff only: never copied to the provider, never written to the audit log).

----------------------------------------------------------------------
PART 3. VERIFICATION STAGES AND THE REQUIRED-DOCUMENTS CHECKLIST (computed, never stored)
----------------------------------------------------------------------
Write utils/verification.js. It receives the profession, the application's documents, its interviews, and whether the provider has an approved service, and returns:

1. requiredDocuments: one item per type in the profession's requiredDocumentTypes: { documentType, label, state }. state is:
   - approved: at least one document of that type is approved;
   - pending: no approved one, and at least one is pending;
   - rejected: documents of that type exist and all of them are rejected;
   - missing: no document of that type.
2. verification: { identity, license, experience, skills }, each verified, pending or rejected. For each stage take the stage's document types that are ALSO in the profession's required list:

| Stage | Document types | Extra condition |
|---|---|---|
| identity | national_id | none |
| license | degree, internship, license, syndicate_card | none |
| experience | experience | an interview with status completed and result passed exists |
| skills | bls | the provider has at least one approved service access |

   A stage is verified when each of its types has an approved document AND the extra condition is true. If the profession requires none of the stage's types, the document part is true. A stage is rejected when some of its types has documents and all of them are rejected. Otherwise it is pending.
3. blockers: an array of short strings that explain why the application cannot be approved yet. One string per reason, all of them at once:
   - document_missing:<type> for a required type whose state is missing or rejected;
   - document_pending:<type> for any pending document, of a required type or not (a pending document must be decided);
   - interview_not_passed when there is no interview with status completed and result passed;
   - assessment_open when an interview or an exam is still scheduled, or completed with its result still pending.
   A rejected document of a type that has an approved document does NOT block.

The skills stage needs the approved-service check. Services come in Step 14, so for now write a small function hasApprovedService(providerId) that returns false, with a comment "Step 14 replaces this with a real query". Do not create the access model in this step.

Where it appears (query the data in batches, never one query per row):
- GET /provider-applications/:id: add profession (id, code, nameAr, nameEn, requiredDocumentTypes), requiredDocuments, verification and blockers to the answer.
- GET /provider-applications (list): every item gets verification, plus an extra field readyToApprove (true when blockers is empty and status is interview_required). Use one query for the documents of the whole page, one for the interviews, and one for the professions.
- Add an optional filter professionId to the list.

----------------------------------------------------------------------
PART 4. THE APPROVAL RULES
----------------------------------------------------------------------
Change providerApplicationController and assessmentController so that:

1. PATCH /:id/require-interview (under_review to interview_required) is allowed only when there is no document_missing and no document_pending blocker. Otherwise answer 400, message "Documents must be complete before an interview", code DOCUMENTS_NOT_APPROVED, details = the blockers of those two kinds.
2. PATCH /:id/approve is allowed ONLY from interview_required (an application that is under_review answers 400 "Schedule and pass the interview first"). It is refused with 400, message "This application cannot be approved yet", code NOT_READY_TO_APPROVE and details = ALL the blockers, unless blockers is empty. A passed practical exam no longer replaces the interview. The old rule "every document must be approved" is replaced by the blockers rule above (a rejected document that has an approved replacement does not block).
3. On a successful approve, in ONE transaction (utils/inTransaction): the application becomes approved (still a conditional update on the current status) and providerprofiles.isApproved becomes true. Then audit and notification.
4. PATCH /:id/reject is unchanged (reason 5 to 500). It is allowed from under_review or interview_required as today.
5. Failed interview: when PATCH /:id/interviews/:itemId records result failed for an INTERVIEW (not for an exam), in ONE transaction the interview is updated and the application becomes rejected with rejectionReason "Failed interview", reviewedAt and reviewedBy set to now and the staff. Audit both ('interview.updated' and 'application.rejected', the second with meta reason). A failed exam does not reject the application.
6. Notifications (use utils/notify after the write; the recipient is the provider's user: application.providerId leads to the provider profile, which has userId). Event key: notify.key(type, entityId, the decision time you stored):
   - document approved: none. Document rejected: document_rejected, vars documentLabel (utils/labels) and reason.
   - application approved or rejected (manual or by a failed interview): application_decision, variant approved or rejected, vars reason.
   - interview or exam scheduled or rescheduled: assessment_scheduled, variant interview or exam, vars when, where details (meetingUrl or location).
   - interview or exam result recorded: assessment_result, variant interview_passed, interview_failed, exam_passed or exam_failed. For a failed interview send only this one (its text already says the application was rejected), not also application_decision.
7. The existing behaviour that must stay: conditional updates and 409 on a race, documents can only be decided while the application is under_review or interview_required, interviews and exams can only change while interview_required, rejectionReason validation, audit lines.

----------------------------------------------------------------------
PART 5. SEEDS
----------------------------------------------------------------------
1. New dev-data/seedProfessions.js and npm script seed:professions. It creates the two professions of PART 2 if their code does not exist (physiotherapist: أخصائي علاج طبيعي / Physiotherapist; nurse: ممرض / ممرضة / Nurse). It never overwrites and never deletes (this is reference data). It prints what it created or "already exists".
2. Update seedProviders.js: it must find the two professions by code and stop with the message "Run npm run seed:professions first" if they are missing. Give the fake providers those professions (alternate them). Create their documents from the profession's requiredDocumentTypes, all pending. Make the last submitted provider incomplete: leave out one required type, so the missing-document rule can be tested. Keep the draft provider and the reset behaviour.

----------------------------------------------------------------------
PART 6. POSTMAN: folder "Step 10 - Professions and required documents"
----------------------------------------------------------------------
Cover at least: professions list, create (owner), create as an admin without the role (403), duplicate code (409), bad code and bad document type (400), update, try to change code (400); application detail shows requiredDocuments, verification and blockers; require-interview with a missing document (400 with details); approve while under_review (400); approve with blockers (400, all blockers in details); the full happy path (approve every document, require interview, schedule interview, complete it as passed, approve: 200, then GET detail shows profile.isApproved true and verification.identity verified); the failed-interview path on a second application (application becomes rejected with reason "Failed interview"); audit lines. Add a note in the folder description that Khaled can check the notifications collection in Atlas (Compass) after each decision: expected rows are listed in the request descriptions.

DONE WHEN (what Khaled will check)
- npm run seed:professions then npm run seed:providers -- --reset work.
- The Step 10 Postman folder passes in order, and Steps 5 to 7 still pass (adjust their requests only where the new rules change the expected answer, and say which ones you changed).
- The incomplete fake provider shows document_missing:<type> in blockers.

Then STOP and write the report (A7).
`````


---

## ستيب 11: الداشبورد

الزق البلوك ده للـ agent بعد ما يخلّص اللي قبله وتراجع تقريره.

`````text
STEP 11: the dashboard

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; targeted edits on shared files; do this step, write the report, STOP.

PREREQUISITE: Step 10 is done. If not, STOP.

GOAL
One endpoint that fills the admin home page: counters and short lists, only for the areas the logged-in staff member may see. It is built so that every later step adds ITS section with one entry, without touching the others.

DO
1. Route: GET /api/v1/dashboard (dashboardRoutes.js, dashboardController.js). protect only. No permission is needed to call it; each section checks its own permission or role.
2. Registry: src/utils/dashboardSections.js exports an array of { key, allowed(staff), load() }. allowed uses staff.hasPermission(area) or the role. load returns a plain object. The controller runs every allowed section with Promise.allSettled: a section that fails is answered as { unavailable: true } and logged (message only), so the dashboard never fails because of one section. Every load uses countDocuments or an aggregation that uses an existing index, with no populate loops.
3. Answer: { status: 'success', data: { generatedAt, sections: { <key>: {...} } } }. Sections the staff may not see are absent, not empty.
4. Sections for this step:
   - providers (permission providers): counts of applications by status (submitted, under_review, interview_required, approved, rejected; drafts are never counted), pendingDocuments (documents with status pending that belong to applications under_review or interview_required), oldestWaitingSubmittedAt (the oldest submittedAt among submitted applications, or null).
   - assessments (permission providers): upcoming = the next 10 interviews and practical exams with status scheduled and scheduledAt in the next 7 days, soonest first, each { kind: interview or exam, id, applicationId, providerName, scheduledAt, type: online or offline }; overdue = the count of scheduled ones whose scheduledAt is already in the past. Use the indexes on { status, scheduledAt }.
   - staff (only owner and super-admin): total, active, byRole { owner, super-admin, admin }. Count deactivated staff correctly (they are hidden from normal find queries today: use the same includeInactive approach the staff list uses).
   - operations (everyone): the latest 10 audit entries { action, targetModel, target, createdAt, actor: { name, role } }. The owner sees all of them; anyone else sees only their own (actor = the staff id). Never include meta, ip or user agent.
5. How later steps plug in (write it as a comment at the top of dashboardSections.js): Step 12 adds patients, Step 13 and 14 add services, Step 15 adds balance, Step 16 adds bookings. Each one is a new object in the array.
6. Postman folder "Step 11 - Dashboard": 401 without a token; owner sees every section; an admin with only the providers permission sees providers, assessments and operations (and operations shows only that admin's own actions); an admin with no permission sees only operations; a super-admin sees staff; the counters match what the Step 5 to 10 folders created (say which request to run first).
7. No seed in this step.

DONE WHEN (what Khaled will check)
- One request returns the sections for each persona as described.
- The answer time is small on the seeded data (no per-row queries).

Then STOP and write the report (A7).
`````


---

## ستيب 12: المرضى: مراجعة توثيق الهوية

الزق البلوك ده للـ agent بعد ما يخلّص اللي قبله وتراجع تقريره.

`````text
STEP 12: patients, the identity verification review

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; targeted edits on shared files; do this step, write the report, STOP.

PREREQUISITE: Step 11 is done. If not, STOP. Read SCHEMA.md sections 4.2, 4.3, 4.4 and 5.3 first.

GOAL
A review queue for patients' identity photos. The patient uploads a photo of the national ID and a selfie in the Client app. An admin looks at them and approves, or rejects with a reason. The patient is told. That is all the admin does in the MVP: no edit, no deactivate. The admin never reads a patient's health information.

12A. MODELS
- models/patientProfileModel.js (collection patientprofiles) and models/patientVerificationModel.js (collection patientverifications), exactly SCHEMA.md 4.3 and 4.4, including the partial unique index (one pending submission per patient). healthInfo is select:false and must never be selected anywhere in the Admin API.
- AUDIT_TARGET_MODELS gets 'PatientVerification'. AUDIT_ACTIONS gets 'patient_verification.approved' and 'patient_verification.rejected'.

12B. ENDPOINTS (patientVerificationRoutes.js, controller; router.use(protect, requirePermission('patients')))
| Method and path | What it does |
|---|---|
| GET /patient-verifications?status=pending&page=&limit= | status is pending (default), verified, rejected or all. Oldest first (createdAt ascending, then _id) because it is a queue. Each item: id, status, createdAt, reviewedAt, reviewedBy (populateReviewer), patient { id, fullName, gender, age (computed from dateOfBirth, or null), governorate }, totalSubmissions (how many submissions this patient has made). Never return the photo URLs in the list |
| GET /patient-verifications/:id | Everything for the decision: the two photo URLs (idDocumentUrl, selfieUrl), the patient { id, fullName, dateOfBirth, gender, location.governorate and location.area only (NOT the full address), identityStatus }, the user { phoneMasked (keep the first 5 and the last 3 characters of the number, replace the rest with *), isActive }, and history: the patient's other submissions as { id, status, rejectionReason, createdAt, reviewedAt } newest first |
| PATCH /patient-verifications/:id/approve | pending to verified. No body. See rules |
| PATCH /patient-verifications/:id/reject | pending to rejected. Body { rejectionReason } of 5 to 500 characters (the patient reads it) |

RULES
- Only a pending submission can be decided. Anything else answers 400 "This submission is already <status>".
- Approve and reject run in ONE transaction: the verification is updated with a conditional filter ({ _id, status: 'pending' }), and patientprofiles.identityStatus is set to verified or rejected. If the conditional update matches nothing, answer 409 "Someone else changed this just now. Reload it and try again." and change nothing.
- The decision writes reviewedAt and reviewedBy. After the transaction: audit (meta: status, previousStatus, reason for a rejection; NEVER a URL) and notify the patient's user (type patient_verification_reviewed, variant verified or rejected, vars reason, entityType patient_verification, entityId the verification id, eventKey from notify.key). The recipient is patientprofiles.userId.
- The review actions do not ask for the password (daily work), like the provider review.
- Ids from the URL are checked with isId. status in the query is checked against the allowed values.

12C. PATIENTS LIST AND DETAILS (cut this part first if time is short; say so in the report)
- GET /patients?identityStatus=&page=&limit= : newest first. Item: id, fullName, gender, governorate, identityStatus, createdAt, user { phoneMasked, isActive }.
- GET /patients/:id : the same fields plus dateOfBirth, location.governorate and area, the last 5 verifications { id, status, createdAt }, and NOTHING from healthInfo.
- Same router guard (permission patients).

12D. DASHBOARD
- Add a patients section to dashboardSections.js: pendingVerifications, oldestPendingAt, verifiedTotal, rejectedTotal. Permission patients.

12E. SEED (you write it, Khaled runs it)
- dev-data/seedPatients.js, npm script seed:patients (and -- --reset). Fixed pattern: emails seed-patient-N@example.com and valid Egyptian phone numbers with a fixed prefix of their own. Creates 6 fake patients with their user and profile: three with a pending submission submitted 3, 2 and 1 days ago; one verified (with a reviewed submission); one rejected with a reason; one who was rejected and then submitted again (two submissions, the second pending). Use clearly fake image URLs under https://example.com/files/seed-patient-N/. Reset deletes only the fake patients and everything that points to them.

12F. POSTMAN: folder "Step 12 - Patients"
Cover: 401, 403 for an admin without patients permission; the queue is oldest first; detail has both photos and a masked phone and no health data; approve (200, then GET shows verified and the profile identityStatus verified); approve twice (400); reject without a reason (400), with a short reason (400), with a good reason (200); bad id (400), unknown id (404); the resubmitted patient shows two submissions in history; audit lines (no URL inside); the dashboard patients counters change. In the descriptions, tell Khaled which notification row to look for in Compass.

DONE WHEN: Khaled runs seed:patients, then the folder passes in order.

Then STOP and write the report (A7).
`````


---

## ستيب 13: الخدمات (أ): الكتالوج

الزق البلوك ده للـ agent بعد ما يخلّص اللي قبله وتراجع تقريره.

`````text
STEP 13: services A, the catalog (the owner creates services from the dashboard)

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; targeted edits on shared files; do this step, write the report, STOP.

PREREQUISITE: Step 12 is done and the professions exist (Step 10). If not, STOP. Read SCHEMA.md section 4.11 first.

GOAL
The owner or a super-admin creates the services that providers may ask to offer. Each service says which professions it is for, what the practical exam checks, what the provider must satisfy, which durations and prices are allowed, and (optionally) which providers may see it by their average rating. When a service is active it appears on its own for every provider of those professions (the Client API reads this collection). Services are switched off, never deleted.

13A. MODEL
- models/serviceCatalogModel.js (model name ServiceCatalog, collection servicecatalogs) exactly SCHEMA.md 4.11, with its indexes. AUDIT_TARGET_MODELS gets 'ServiceCatalog'; AUDIT_ACTIONS gets 'catalog.created', 'catalog.updated', 'catalog.activated', 'catalog.deactivated'.

13B. ENDPOINTS (serviceCatalogRoutes.js, controller; mounted at /api/v1/service-catalog; router.use(protect, requirePermission('services')))
| Method and path | Who | What it does |
|---|---|---|
| GET / | permission services | Query: professionId, isActive (true, false or all, default all), q (name prefix, Arabic or English, max 50, escaped), page, limit. Newest first. Each item: all fields plus professions [{ id, code, nameAr, nameEn }] |
| GET /:id | permission services | One item with its professions populated |
| POST / | restrictTo('owner', 'super-admin') | Create. Answer 201. Duplicate code answers 409 |
| PATCH /:id | restrictTo('owner', 'super-admin') | Change any editable field (not code, which answers 400 if sent) |
| PATCH /:id/activate | restrictTo('owner', 'super-admin') | isActive true. Already active answers 400 |
| PATCH /:id/deactivate | restrictTo('owner', 'super-admin') | isActive false. Already inactive answers 400 |

VALIDATION (write one function validateCatalogBody(body, { partial }) that both POST and PATCH use; it returns the clean object or throws a 400 that names the field)
- code: ^[a-z0-9][a-z0-9_-]{2,39}$ (create only). nameAr and nameEn: strings of 3 to 100 characters after trim. descriptionAr and descriptionEn: up to 1000 characters.
- professionIds: an array of 1 to 5 distinct ids, each must be a valid id of an EXISTING and ACTIVE profession (check them in one query).
- requiresPracticalExam: Boolean (default true). practicalChecklist: array of strings, each 3 to 200 characters; when requiresPracticalExam is true it needs 1 to 15 items; when false it may be empty. requirements: 0 to 10 strings of up to 200 characters.
- durationOptions: 1 to 6 distinct integers, each from 15 to 480 and a multiple of 5; store them sorted.
- priceReference (optional): { min, max } numbers with at most 2 decimals, 0 < min <= max <= 100000. Send null to remove it.
- eligibility (optional): { minRating, maxRating } each optional, each a number from 0 to 5 with at most one decimal; when both are present minRating < maxRating. Send null to remove it. The rule means: provider ratingAvg >= minRating AND ratingAvg < maxRating, and a provider without ratings sees only services with no eligibility. Write this sentence in the model comment. The Admin API does not enforce it; the Client API does when the provider asks for a service.
- Unknown keys in the body are dropped with pick(). Strings are trimmed. Never accept isActive in POST (new services start active) or in PATCH (use activate and deactivate, so each change is audited on its own).
- Editing a service changes only what happens from now on. Cards and accesses that already exist are not touched.

13C. DASHBOARD
- Add to dashboardSections.js a services section (permission services) with catalogActive and catalogInactive. Step 14 adds the access counters to the same section.

13D. SEED (you write it, Khaled runs it; Khaled reads the file before running it)
- dev-data/seedCatalog.js, npm script seed:catalog. It needs the two professions: if they are missing, stop with "Run npm run seed:professions first". It creates the five starter services below if their code does not exist (never overwrites or deletes, because this is real reference data). It also creates platformsettings commission_rate 0.10 ONLY if that row is missing, but the model for it comes in Step 15, so for now do NOT touch platformsettings here. Put this comment at the top of the file: "PROPOSED CONTENT. Khaled reviews names, checklists, durations and prices before running. A licensed professional should review the checklists before real use."
- All five: requiresPracticalExam true, isActive true, no eligibility rule.

1. code knee-treatment. professions: physiotherapist. nameAr: علاج الركبة. nameEn: Knee treatment. descriptionAr: تقييم وعلاج آلام وإصابات الركبة بجلسات علاج طبيعي في بيت المريض. descriptionEn: Assessment and treatment of knee pain and injuries with home physiotherapy sessions. durationOptions 45, 60. priceReference 300 to 800.
   practicalChecklist: غسل اليدين وتجهيز أدوات الجلسة بشكل نظيف. | التعريف بالنفس وشرح الجلسة للمريض وأخذ موافقته وتاريخه المرضي. | فحص الركبة: مدى الحركة والتورّم ونقاط الألم. | تنفيذ التمارين أو العلاج المناسب للحالة بطريقة صحيحة وآمنة. | متابعة استجابة المريض أثناء الجلسة وإيقافها عند ظهور ألم غير طبيعي. | شرح التمارين المنزلية وتعليمات المتابعة.
   requirements: خبرة لا تقل عن سنة في علاج المفاصل. | الحضور بالأدوات والمستلزمات اللازمة للجلسة.
2. code back-neck-pain. professions: physiotherapist. nameAr: آلام أسفل الظهر والرقبة. nameEn: Lower back and neck pain. descriptionAr: تقييم وعلاج آلام أسفل الظهر والرقبة بجلسات علاج طبيعي في بيت المريض. descriptionEn: Assessment and treatment of lower back and neck pain with home physiotherapy sessions. durationOptions 45, 60. priceReference 300 to 800.
   practicalChecklist: غسل اليدين وتجهيز أدوات الجلسة. | أخذ التاريخ المرضي والتأكد من عدم وجود علامات خطر تستدعي تحويل المريض لطبيب. | تقييم وضعية الجسم ومدى حركة العمود الفقري ونقاط الألم. | تنفيذ تمارين الإطالة والتقوية أو العلاج اليدوي المناسب بطريقة آمنة. | شرح وضعيات الجلوس والحركة الصحيحة للمريض. | توضيح خطة المتابعة وتمارين المنزل.
   requirements: خبرة لا تقل عن سنة في علاج آلام العمود الفقري.
3. code post-fracture-surgery-rehab. professions: physiotherapist. nameAr: تأهيل بعد الكسور والعمليات. nameEn: Rehabilitation after fractures and surgery. descriptionAr: برنامج تأهيل تدريجي بعد الكسور والعمليات الجراحية حسب تعليمات الطبيب المعالج. descriptionEn: A gradual rehabilitation program after fractures and surgery, following the treating doctor's instructions. durationOptions 60, 90. priceReference 400 to 1000.
   practicalChecklist: مراجعة تقرير الطبيب والتعليمات والقيود الخاصة بالحالة قبل البدء. | فحص مكان الكسر أو الجراحة والتأكد من سلامة الجرح وعدم وجود تورّم أو التهاب غير طبيعي. | تنفيذ تمارين تدريجية مناسبة لمرحلة التعافي. | تدريب المريض على استخدام الأدوات المساعدة (عكاز أو مشّاية) بأمان. | تسجيل تقدّم الحالة بعد الجلسة. | شرح التمارين المنزلية وعلامات الخطر التي تستدعي التواصل مع الطبيب.
   requirements: خبرة في التأهيل بعد الجراحة. | الالتزام بتعليمات الطبيب المعالج.
4. code home-injections-sampling. professions: nurse. nameAr: حقن وسحب عينات منزلي. nameEn: Home injections and blood sampling. descriptionAr: إعطاء الحقن وسحب عينات الدم في بيت المريض بأدوات معقمة وبالتزام كامل بإجراءات مكافحة العدوى. descriptionEn: Giving injections and drawing blood samples at the patient's home with sterile equipment and full infection control. durationOptions 15, 30. priceReference 80 to 250.
   practicalChecklist: غسل اليدين وارتداء القفازات. | التأكد من هوية المريض ومن الدواء والجرعة حسب الروشتة. | تجهيز الأدوات المعقمة وفحص صلاحيتها. | تنفيذ الحقن أو سحب العينة بالطريقة الصحيحة وفي المكان المناسب. | التخلص الآمن من الإبر والمخلفات الطبية. | تسجيل الإجراء وتوضيح تعليمات ما بعد الحقن أو السحب.
   requirements: شهادة BLS سارية. | الالتزام بالروشتة الطبية وعدم إعطاء أي دواء بدونها.
5. code wound-care-dressing. professions: nurse. nameAr: رعاية الجروح وتغيير الضمادات. nameEn: Wound care and dressing changes. descriptionAr: تنظيف الجروح وتغيير الضمادات في بيت المريض بأدوات معقمة. descriptionEn: Cleaning wounds and changing dressings at the patient's home with sterile equipment. durationOptions 30, 45. priceReference 120 to 400.
   practicalChecklist: غسل اليدين وارتداء القفازات والمستلزمات الوقائية. | تقييم الجرح: الحجم واللون والإفرازات وعلامات الالتهاب. | تنظيف الجرح بالطريقة المعقمة الصحيحة. | اختيار الضماد المناسب ووضعه بطريقة صحيحة. | التخلص الآمن من المخلفات الطبية. | شرح العناية بالجرح وعلامات الخطر للمريض.
   requirements: خبرة في التعامل مع الجروح. | الالتزام بالتعقيم الكامل.

13E. POSTMAN: folder "Step 13 - Service catalog"
Cover: 401; 403 for an admin without services permission; 403 for a plain admin (with the permission) on create, update, activate and deactivate; owner and super-admin create (201); duplicate code (409); bad code, one-letter name, empty professions, an inactive or unknown profession, bad durations (not a multiple of 5, duplicates, too many), priceReference with min above max, eligibility with min not below max or above 5, a checklist item that is too short or a checklist missing when the exam is required (all 400); update; send code in PATCH (400); eligibility set and removed with null; deactivate and activate (and repeating each, 400); list filters (professionId, isActive, q); bad id (400), unknown id (404); audit lines with the code in meta. Say in the first request which seeds to run first.

DONE WHEN: Khaled reviews seedCatalog.js, runs seed:catalog, and the folder passes in order.

Then STOP and write the report (A7).
`````


---

## ستيب 14: الخدمات (ب): طلبات الخدمة والامتحان العملي والكروت

الزق البلوك ده للـ agent بعد ما يخلّص اللي قبله وتراجع تقريره.

`````text
STEP 14: services B, provider service access (practical exam of the service, approve, reject, revoke, service cards)

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; targeted edits on shared files; do this step, write the report, STOP.

PREREQUISITE: Step 13 is done and Khaled ran seed:catalog. If not, STOP. Read SCHEMA.md sections 4.9, 4.11, 4.12, 4.13, 5.4 and 5.5 first.

GOAL
A provider who is already approved asks (in the Client app) to offer a service from the catalog. That creates a row in providerserviceaccesses with status requested. In this step the admin works that queue: schedule the practical exam of THAT service, mark its checklist, approve or reject the request, and later revoke an approved one. Approving creates the service card, which the provider then completes and publishes in the Client app. The Admin API never creates a request (the Client API does); the seed of this step creates fake requests so Khaled can test.

----------------------------------------------------------------------
14A. MODELS AND CONSTANTS
----------------------------------------------------------------------
1. models/providerServiceAccessModel.js (model ProviderServiceAccess, collection providerserviceaccesses) exactly SCHEMA.md 4.12, with its two indexes and these checks: rejectionReason is required (5 to 500 characters) when status is rejected and forbidden otherwise; revocationReason is required (5 to 500) when status is revoked and forbidden otherwise.
2. models/serviceModel.js (model Service, collection services) exactly SCHEMA.md 4.13, with its three indexes. The Admin API only creates a card (draft) and sets a card to unpublished. It never writes description, price, durationMinutes or publishedAt (they are declared so the shape is the same in both APIs).
3. practicalExamModel already has serviceAccessId and checklist (Step 9B). Change nothing in its shape.
4. constants.js, small edits: AUDIT_TARGET_MODELS gets 'ProviderServiceAccess' (and 'PracticalExam' if it is missing). AUDIT_ACTIONS gets 'service_exam.scheduled', 'service_exam.updated', 'service_exam.cancelled', 'service_access.approved', 'service_access.rejected', 'service_access.revoked'. The audit meta whitelist gets serviceAccessId, catalogCode, examType, result (add only what is missing). Never put notes, a meeting link, a location or a URL in meta.
5. utils/notificationTemplates.js: add ONE template: type assessment_scheduled, variant exam_cancelled. Title: تم إلغاء موعد الامتحان العملي. Body: تم إلغاء موعد الامتحان العملي{forService}. هنبلغك بموعد جديد.

----------------------------------------------------------------------
14B. THE READINESS RULE (utils/accessReview.js)
----------------------------------------------------------------------
Write a pure function getBlockers({ access, catalog, provider, exams }) that returns an array of short strings, all the reasons at once:
- catalog_inactive: the catalog item is switched off (an admin must switch it on, or reject the request).
- provider_not_approved: providerprofiles.isApproved is false.
- profession_mismatch: the provider professionId is not in the catalog professionIds.
- exam_not_passed: the catalog requiresPracticalExam is true and no exam of this access has status completed with result passed.
- assessment_open: any exam of this access has status scheduled.
No blockers means readyToApprove. The rating eligibility rule is NOT checked here: the Client API checks it when the provider asks, never afterwards.

----------------------------------------------------------------------
14C. ENDPOINTS (serviceAccessRoutes.js, controller; mounted at /api/v1/service-accesses; router.use(protect, requirePermission('services')))
----------------------------------------------------------------------
| Method and path | Who | What it does |
|---|---|---|
| GET / | permission services | Query: status = open (default, means requested and in_assessment), requested, in_assessment, approved, rejected, revoked or all; catalogId; providerId (both checked with isId); page; limit. Open items are oldest first (requestedAt, then _id); the others are newest first (updatedAt, then _id). Item: id, status, requestedAt, reviewedAt, revokedAt, provider { id, fullName, ratingAvg, ratingCount, profession { code, nameAr } }, catalog { id, code, nameAr, nameEn, requiresPracticalExam }, latestExam { id, status, result, scheduledAt } or null. Use batched queries (one for providers, one for catalog items, one for professions, one for the exams of the page) |
| GET /:id | permission services | Everything for the decision: the access with reviewedBy and revokedBy (populateReviewer); provider { id, fullName, photoUrl, yearsOfExperience, ratingAvg, ratingCount, isApproved, profession, applicationId }; the full catalog item (names, requirements, practicalChecklist, requiresPracticalExam, durationOptions, priceReference, eligibility, isActive); exams (all exams of this access, newest first, each with examType, scheduledAt, meetingUrl, location, description, status, result, notes, checklist); card { id, status, price, durationMinutes, publishedAt } or null; blockers and readyToApprove |
| POST /:id/exams | permission services | Schedule the practical exam of this service (see below). 201 |
| PATCH /:id/exams/:examId | permission services | Reschedule or edit a scheduled exam |
| PATCH /:id/exams/:examId/complete | permission services | Mark the checklist and finish the exam |
| PATCH /:id/exams/:examId/cancel | permission services | Cancel a scheduled exam |
| PATCH /:id/approve | permission services | requested or in_assessment to approved |
| PATCH /:id/reject | permission services | requested or in_assessment to rejected. Body { rejectionReason } 5 to 500 |
| PATCH /:id/revoke | restrictTo('owner', 'super-admin'), reauthLimiter, reauthenticate | approved to revoked. Body { revocationReason } 5 to 500 and { currentPassword } |

GENERAL RULES
- Every status change is a conditional update (the current status is in the filter). If nothing matches, answer 409 "Someone else changed this just now. Reload it and try again." and change nothing. A request that is not in an allowed status answers 400 "This request is already <status>".
- Anything that writes more than one document runs in ONE transaction (utils/inTransaction). Audit and notifications are written after it commits and never break the request.
- Ids from the URL are checked with isId. Query values are checked against the allowed lists. Operators inside filters use mongoose.trusted.
- The daily actions (schedule, edit, complete, cancel, approve, reject) do not ask for the password. Revoke does.

POST /:id/exams
- Body: examType (online or offline), scheduledAt (ISO with a timezone, at least 5 minutes in the future), meetingUrl (https, required when online), location (3 to 300 characters, required when offline), description (optional, up to 1000). Reuse the validation helper of the application-level exams (assessmentController); if it cannot be reused as it is, move the shared part into a small utils file with a targeted edit and keep the behaviour of the Step 7 endpoints exactly the same.
- Allowed only when: the access is requested or in_assessment; the catalog requiresPracticalExam is true (else 400 "This service does not need a practical exam"); no exam of this access has status scheduled (else 400 "An exam is already scheduled for this request"); the provider has an application (its id goes into applicationId).
- In one transaction: create the exam (applicationId, serviceAccessId, examType, the schedule fields, status scheduled, result pending, reviewedBy the staff, checklist = every item of the catalog practicalChecklist as { item, passed: null }) and move the access to in_assessment with a conditional update whose filter has status in (requested, in_assessment).
- After commit: audit service_exam.scheduled (meta serviceAccessId, catalogCode, examType); notify the provider user (providerprofiles.userId): assessment_scheduled, variant exam, vars when, meetingUrl or location, serviceName (the catalog nameAr), entityType assessment, entityId the exam id, eventKey notify.key('assessment_scheduled', exam id, the exam updatedAt).

PATCH /:id/exams/:examId (reschedule)
- Body: any of examType, scheduledAt, meetingUrl, location, description (same validation as above). Only while the exam status is scheduled (conditional update on { _id, serviceAccessId, status: 'scheduled' }). The same row is updated and keeps status scheduled (do not use the value rescheduled for service exams). When the date, the type, the link or the place changed, notify again (same template, a new eventKey from the new updatedAt). Audit service_exam.updated.

PATCH /:id/exams/:examId/complete
- Body: { checklist: [true, false, ...] } with exactly one boolean per checklist item of the exam, in the same order (anything else is 400 and the message says how many items are expected), and optional notes (up to 2000, staff only: never in audit, never in a notification). There is NO time rule: Khaled tests in Postman and cannot wait for the date.
- The result is computed here, never typed: passed when every item is true, otherwise failed.
- In one transaction: the exam becomes completed (conditional on status scheduled) with the checklist values, the result, notes and reviewedBy. When the result is failed, in the same transaction the access becomes rejected (conditional on status in requested or in_assessment) with rejectionReason "Failed practical exam", reviewedAt and reviewedBy now. If the access update matches nothing, the whole transaction is undone and the answer is 409.
- After commit: audit service_exam.updated (meta result) and, for a failed exam, service_access.rejected (meta reason "Failed practical exam"). Notify assessment_result with variant exam_passed or exam_failed and vars serviceName. For a failed exam send ONLY this one (its text already tells the provider to ask again after 30 days), not also service_rejected.
- A passed exam does NOT approve the access. An admin approves it with the approve endpoint.

PATCH /:id/exams/:examId/cancel
- No body. scheduled to cancelled (conditional). The access stays in_assessment so the admin can schedule another exam or reject. Audit service_exam.cancelled. Notify assessment_scheduled with variant exam_cancelled (eventKey from the exam updatedAt).

PATCH /:id/approve
- Load the access, the catalog item, the provider profile and the exams of this access; compute getBlockers. Any blocker: 400, message "This request cannot be approved yet", code NOT_READY_TO_APPROVE, details = all the blockers. When the catalog does not require a practical exam, a request with no exam can be approved directly (this is how the owner skips the exam).
- In one transaction: the access becomes approved (conditional on status in requested or in_assessment) with reviewedAt and reviewedBy now and the rejectionReason removed; then the service card for this access: if a card with this serviceAccessId already exists (an earlier approval that was revoked) leave it exactly as it is, otherwise create it with providerId, catalogId, serviceAccessId, titleAr and titleEn copied from the catalog (nameAr, nameEn), deliveryMode home_visit and status draft. A revoked and re-approved service keeps its old card, which is still unpublished: the provider publishes it again in the Client app.
- After commit: audit service_access.approved (meta serviceAccessId, catalogCode); notify service_approved (vars serviceName, entityType service_access, entityId the access id, eventKey from reviewedAt). Answer 200 with { access: { id, status }, card: { id, status } }.

PATCH /:id/reject
- Body { rejectionReason } 5 to 500 characters (the provider reads it). In one transaction: the access becomes rejected (conditional, status in requested or in_assessment) with reviewedAt and reviewedBy, and every exam of this access still scheduled becomes cancelled. After commit: audit service_access.rejected (meta reason); notify service_rejected (vars serviceName, reason).

PATCH /:id/revoke
- Body { revocationReason, currentPassword }. In one transaction: the access becomes revoked (conditional on status approved) with revokedAt, revokedBy and revocationReason, and its card, when it is draft or published, becomes unpublished. Bookings that already exist are not touched. After commit: audit service_access.revoked (meta reason); notify service_revoked (vars serviceName, reason, eventKey from revokedAt).

----------------------------------------------------------------------
14D. CHANGES TO CODE THAT ALREADY EXISTS (small targeted edits, behaviour of Steps 5 to 13 stays)
----------------------------------------------------------------------
1. utils/verification.js: replace the stub hasApprovedService (search the code for "Step 14 replaces this") with a real batched query: one query on providerserviceaccesses for the provider ids of the page, status approved, returning the set of provider ids that have at least one. The application detail and the list use it, so verification.skills is now computed from real data.
2. GET /provider-applications/:id: add serviceAccesses (every access of this provider: { id, status, requestedAt, reviewedAt, revokedAt, catalog { id, code, nameAr } }) and serviceAccessCounts ({ requested, in_assessment, approved, rejected, revoked }, all five keys always present).
3. The application-level exams (Step 7) must not mix with service exams. In assessmentController, in the application detail answer and in the blockers, only exams whose serviceAccessId is empty count (a filter serviceAccessId: null matches both a missing field and null). Asking the Step 7 routes for an exam that has a serviceAccessId answers 404. Those routes must ignore a serviceAccessId sent in a body.
4. dashboardSections.js: the assessments section (permission providers) counts only exams without serviceAccessId. The services section (from Step 13, permission services) gets: accessOpen { requested, inAssessment }, oldestOpenRequestedAt, approvedTotal, publishedCards (cards with status published), upcomingExams (the next 10 scheduled service exams in the next 7 days, soonest first, each { id, serviceAccessId, providerName, serviceName, scheduledAt, type }), overdueExams (count of scheduled service exams already in the past). Use the indexes and batched lookups, no queries inside loops.

----------------------------------------------------------------------
14E. CARDS MONITOR (read only; if time is short skip it and say so in the report)
----------------------------------------------------------------------
GET /api/v1/service-cards (serviceCardRoutes.js; protect, requirePermission('services')): query status (draft, published, unpublished or all, default all), catalogId, providerId, page, limit; newest first. Item: id, titleAr, titleEn, status, price, durationMinutes, publishedAt, provider { id, fullName }, catalog { id, code }. No write endpoints: the provider edits the card in the Client app and the Admin API changes it only through revoke.

----------------------------------------------------------------------
14F. SEED (you write it, Khaled runs it)
----------------------------------------------------------------------
dev-data/seedServiceAccess.js, npm script seed:access (and -- --reset). It stops with "Run npm run seed:professions and npm run seed:catalog first" when the two professions or the five catalog codes are missing. It creates its OWN four fake approved providers (emails seed-access-provider-N@example.com; valid Egyptian phones with a fixed prefix that no other seed uses: check dev-data/ and pick a free one; clearly fake Arabic names; each with its user, profile with isApproved true, and an approved application) and eight accesses with the exams and cards below. Fake URLs only under https://example.com/. Safe to run twice (does nothing if its data exists). Reset deletes only its own fake users, profiles, applications, accesses, exams, cards and the notifications of those users.
Providers: P1 physiotherapist, rating 4.6 from 12 ratings. P2 physiotherapist, rating 3.9 from 5. P3 nurse, rating 4.8 from 30. P4 nurse, no ratings (ratingAvg empty, ratingCount 0).
Accesses:
1. P1 knee-treatment: requested 3 days ago, no exam.
2. P1 back-neck-pain: in_assessment, requested 4 days ago, with an online exam scheduled for tomorrow (checklist copied from the catalog, every passed empty).
3. P2 knee-treatment: in_assessment with a completed exam, result passed, every checklist item true (ready to approve).
4. P2 post-fracture-surgery-rehab: rejected 5 days ago, reason "Failed practical exam", with a completed exam, result failed (one item false).
5. P3 home-injections-sampling: approved 20 days ago, a passed exam, and a PUBLISHED card (description, price 150, durationMinutes 30, publishedAt).
6. P3 wound-care-dressing: requested 1 day ago, no exam.
7. P4 home-injections-sampling: approved 10 days ago, a passed exam, and a DRAFT card (no price yet).
8. P4 wound-care-dressing: revoked 2 days ago, reason "Seed data for testing", with an UNPUBLISHED card.

----------------------------------------------------------------------
14G. POSTMAN: folder "Step 14 - Service access"
----------------------------------------------------------------------
Say in the first request that Khaled must run npm run seed:professions, seed:catalog and seed:access first. Scripts find ids through the list endpoint and save them in collection variables. Cover: 401; 403 for staff without the services permission; 403 for a plain admin on revoke; the list (default open, each status, filters, bad id 400); detail of a requested one (blockers include exam_not_passed) and of a ready one (readyToApprove true); approve with blockers (400 with all of them in details); schedule an exam on access 1 (201, the access becomes in_assessment), schedule a second one while the first is scheduled (400), a bad body (past date, online without a link, 400); reschedule; cancel and schedule again; complete with the wrong number of booleans (400); complete with every item true (result passed) then approve (200, and the card exists in detail); complete with one false on another exam (result failed, the access becomes rejected with "Failed practical exam"); approve twice (400); reject with a short reason (400) and a good one (200); revoke without a password (400 or 401 as the existing reauth behaves), with a wrong password, as a plain admin (403), as the owner (200, then the card is unpublished); the no-exam path (PATCH the catalog item wound-care-dressing to requiresPracticalExam false as the owner, approve its requested access directly: 200, then PATCH it back to true); the dashboard services counters; the audit lines (no link, no location, no notes). In the descriptions tell Khaled which collections to look at in Compass: services (the new card), providerserviceaccesses, notifications.

DONE WHEN (what Khaled will check)
- Khaled runs seed:access and the Step 14 folder passes in order; Steps 5 to 13 still pass.
- GET /provider-applications/:id shows serviceAccesses and serviceAccessCounts, and no code still contains the stub text "Step 14 replaces this".

Then STOP and write the report (A7).
`````


---

## ستيب 15: الرصيد والعمولة

الزق البلوك ده للـ agent بعد ما يخلّص اللي قبله وتراجع تقريره.

`````text
STEP 15: balance and commission

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; targeted edits on shared files; do this step, write the report, STOP.

PREREQUISITE: Step 14 is done and Khaled ran seed:access (its four fake providers are used here). If not, STOP. Read SCHEMA.md sections 4.5, 4.15, 4.16, 4.17, 4.18, 5.6, 6 and 7 first. This is the money step: be strict, and keep every rule of section 6 exactly.

GOAL
Providers pay the platform by bank transfer outside the app, then enter the amount and the transfer reference in the Client app (a pending top-up). The admin matches it with the bank statement and records it (or rejects it), or records a transfer directly. The admin can also make a manual adjustment and reads the ledger. The admin changes the commission rate. The admin NEVER takes a commission (the Client API does that when a booking completes) and never edits a ledger entry. Money lives only in the ledger: a provider balance changes ONLY together with a ledger entry, in one transaction.

----------------------------------------------------------------------
15A. MODELS, HELPERS, CONSTANTS
----------------------------------------------------------------------
1. models/ledgerEntryModel.js (model LedgerEntry, collection ledgerentries) exactly SCHEMA.md 4.16: timestamps with createdAt only; amount and balanceAfter are integers (Number.isInteger), amount is never zero; reason required (5 to 300 characters) when type is adjustment; idempotencyKey required; its three indexes. It is APPEND-ONLY: copy the technique of auditLogModel.js to block save() on an existing document and every update and delete operation (updateOne, updateMany, findOneAndUpdate, findOneAndReplace, replaceOne, deleteOne, deleteMany, findOneAndDelete), with a clear error. The Client API model does the same.
2. models/bankTopupModel.js (model BankTopup, collection banktopups) exactly SCHEMA.md 4.17: amount is an integer of at least 20000 piastres; transferReference is trimmed and matches ^[A-Za-z0-9 _/-]{3,64}$; rejectionReason required when rejected and forbidden otherwise; recordedBy and recordedAt only when recorded; its three indexes.
3. models/platformSettingModel.js (model PlatformSetting, collection platformsettings) exactly SCHEMA.md 4.18: key is one of SETTING_KEYS; for commission_rate the value is from 0 to 0.5 with at most 4 decimals (check the decimals with a tolerance, never with ===).
4. utils/postLedgerEntry.js: postLedgerEntry(session, { providerId, type, amount, reference, reason, createdBy, idempotencyKey, meta }) implements SCHEMA.md section 6 exactly: (1) providerprofiles.findOneAndUpdate({ _id: providerId }, { $inc: { balance: amount } }, { returnDocument: 'after', session }); no profile found: AppError 404 "Provider not found". (2) create the ledger entry with balanceAfter taken from that result. (3) a duplicate idempotencyKey (E11000) throws AppError 409 "This entry was already posted" and the transaction is undone. It must only be called inside utils/inTransaction. It is the ONLY code in the Admin API that changes providerprofiles.balance: add one comment line on the balance field of providerProfileModel saying so, and search the whole apps/admin/api/src for any other write to balance (save() or update of it) and fix it.
5. constants.js, small edits: AUDIT_TARGET_MODELS gets 'BankTopup', 'PlatformSetting' and 'ProviderProfile' (only what is missing). AUDIT_ACTIONS gets 'bank_topup.recorded', 'bank_topup.recorded_direct', 'bank_topup.rejected', 'balance.adjusted', 'commission.rate_changed'. The audit meta whitelist gets amount, previousAmount, balanceAfter, previousRate, newRate (only what is missing). Never put the transfer reference, a password or a phone number in meta.
6. Amounts in answers and in error messages are PIASTRES. Say so in messages (example: "amount is in piastres: 20000 means 200 EGP"). Amounts in request bodies must be JSON integers (a string or a decimal is 400).
7. Notifications get the amount the way utils/notify.js expects it (read the file: it formats {amountEgp} from piastres).

----------------------------------------------------------------------
15B. ENDPOINTS: BALANCE (balanceRoutes.js, controller; mounted at /api/v1/balance; router.use(protect, requirePermission('balance')))
----------------------------------------------------------------------
| Method and path | Who | What it does |
|---|---|---|
| GET /providers | permission balance | Query: state = all (default), zero_or_negative (balance <= 0) or positive; q (provider name prefix, escaped, max 50); page; limit. Sorted by balance ascending, then _id. Item: provider { id, fullName, isApproved, profession { code, nameAr } }, balance (piastres) |
| GET /providers/:providerId | permission balance | provider (same fields), balance, pendingTopups (count), lastEntries (the 10 newest ledger entries, same shape as the ledger list) |
| GET /ledger | permission balance | Query: providerId, type (a LEDGER_TYPES value), from (inclusive) and to (exclusive) as ISO strings with a timezone (from must be before to), page, limit. Newest first (createdAt, then _id). Item: id, provider { id, fullName }, type, amount, balanceAfter, reference, reason, createdBy (populateReviewer shape, null for system entries), meta, createdAt. Never return idempotencyKey |
| GET /top-ups | permission balance | Query: status = pending (default), recorded, rejected or all; providerId; page; limit. Pending ones oldest first (createdAt, then _id); the others newest first. Item: id, status, amount, transferReference, createdAt, recordedAt, recordedBy (populateReviewer), rejectionReason, provider { id, fullName, balance } |
| GET /top-ups/:id | permission balance | The same item for one top-up |
| POST /top-ups | permission balance, reauthLimiter, reauthenticate | Record a transfer directly (no provider request). Body { providerId, amount, transferReference, currentPassword } |
| PATCH /top-ups/:id/record | permission balance, reauthLimiter, reauthenticate | pending to recorded. Body { currentPassword } and optional { amount } |
| PATCH /top-ups/:id/reject | permission balance | pending to rejected. Body { rejectionReason } 5 to 500 characters (the provider reads it) |
| POST /providers/:providerId/adjustments | restrictTo('owner', 'super-admin'), reauthLimiter, reauthenticate | A manual correction. Body { amount, reason, requestId, currentPassword } |
| GET /reconciliation | restrictTo('owner', 'super-admin') | Integrity check, read only (see 15D) |

RULES
- Every status change is conditional ({ _id, status: 'pending' } in the filter). No match: 409 "Someone else changed this just now. Reload it and try again." and nothing changes. A top-up that is not pending answers 400 "This top-up is already <status>".
- Anything that moves money runs in ONE transaction (utils/inTransaction) and posts through postLedgerEntry. Audit and notification are written after the commit and never break the request.
- The password is asked for record, direct record and adjustment (they move money). Reject does not move money, so it does not ask. (Decision taken by this prompt: say it in the report.)
- Ids from the URL and the body are checked with isId. Query values are checked against their allowed lists.

POST /top-ups (direct record)
- Body: providerId (an existing provider profile, else 404 "Provider not found"), amount (integer piastres, at least 20000, at most 100000000), transferReference (the pattern above). A reference that exists already answers 409 "This transfer reference is already used".
- In one transaction: create the top-up already recorded (recordedBy the staff, recordedAt now), then postLedgerEntry { type top_up, amount, reference the top-up id as a string, createdBy the staff, idempotencyKey topup:<top-up id> }. Answer 201 with the top-up and balanceAfter. After commit: audit bank_topup.recorded_direct (meta amount, balanceAfter); notify the provider user (providerprofiles.userId): top_up_recorded (entityType bank_topup, entityId the top-up id, eventKey from recordedAt).

PATCH /top-ups/:id/record
- Optional amount: when the admin sends it and it differs from the amount the provider typed, the top-up amount is replaced by it (same limits) in the same transaction, and the audit meta gets previousAmount. This is how a wrong typed amount is fixed after matching the bank statement.
- In one transaction: the top-up becomes recorded (conditional on pending) with recordedBy and recordedAt, then postLedgerEntry for the final amount (idempotencyKey topup:<top-up id>). After commit: audit bank_topup.recorded (meta amount, balanceAfter, and previousAmount when it changed); notify top_up_recorded.

PATCH /top-ups/:id/reject
- Conditional update: status rejected, rejectionReason. Audit bank_topup.rejected (meta reason); notify top_up_rejected (vars reason, entityType bank_topup, eventKey from the stored update time). Write in the field description: reject only a transfer that does not exist or does not match. For a wrong amount, record it with the corrected amount: the reference of a rejected top-up cannot be used again (it is unique).

POST /providers/:providerId/adjustments
- Body: amount (non-zero integer piastres; positive adds money, negative takes money; its absolute value at most 1000000), reason (5 to 300 characters; the provider reads it), requestId (string of 8 to 64 characters from A-Z a-z 0-9 _ -; the caller makes a new one for every adjustment, Postman uses {{$guid}}), currentPassword.
- In one transaction: postLedgerEntry { type adjustment, amount, reason, createdBy the staff, idempotencyKey adjustment:<requestId>, reference empty }. The balance may become negative: that is allowed. The same requestId twice answers 409 "This adjustment was already posted". Answer 201 with the ledger entry and balanceAfter.
- After commit: audit balance.adjusted (target the provider profile, targetModel ProviderProfile, meta amount, balanceAfter, reason); notify the provider user: balance_adjusted, variant credit when amount is positive and debit when negative, vars amount (absolute value) and reason, no entityType, eventKey balance_adjusted:<ledger entry id>:<its createdAt in ms>.

----------------------------------------------------------------------
15C. ENDPOINTS: COMMISSION (commissionRoutes.js, controller; mounted at /api/v1/commission; router.use(protect, requirePermission('commission')))
----------------------------------------------------------------------
| Method and path | Who | What it does |
|---|---|---|
| GET / | permission commission | { rate, percent, source, updatedAt, updatedBy }. source is setting when the row exists, default when it does not (then rate is 0.10, updatedAt and updatedBy are null). percent is rate times 100 without float noise |
| PATCH / | restrictTo('owner', 'super-admin'), reauthLimiter, reauthenticate | Body { rate, currentPassword }. rate is a number from 0 to 0.5 with at most 4 decimals (0.10 means 10%). The same rate as now answers 400 "The rate is already <rate>". Upsert the platformsettings row (key commission_rate, value, updatedBy). Answer { rate, previousRate } |

- The new rate applies only to bookings that complete AFTER the change (the Client API reads it at completion). Write this in the controller comment and in the Postman description.
- Audit commission.rate_changed (target the setting, targetModel PlatformSetting, meta previousRate, newRate).
- Per-profession or per-service rates are in BACKLOG.md. Do not build them.

----------------------------------------------------------------------
15D. RECONCILIATION (read only, GET /api/v1/balance/reconciliation)
----------------------------------------------------------------------
Proves that money and ledger agree. One aggregation over ledgerentries (sum of amount per providerId) and one query over provider profiles in batches; compare the two. Answer, inside data like every answer, { checkedProviders, ok, mismatches: [{ providerId, fullName, balance, ledgerSum, difference }] } with at most 100 mismatches. A provider with no ledger entries and balance 0 matches. Make no write.

----------------------------------------------------------------------
15E. DASHBOARD
----------------------------------------------------------------------
Add to dashboardSections.js: a balance section (permission balance): pendingTopups, oldestPendingTopupAt, pendingTopupsAmount (piastres), providersZeroOrNegative (count of provider profiles with balance <= 0). No index on balance exists on purpose (SCHEMA.md allows no private index); at this size a count is fine, and if it ever gets slow, propose an index in SCHEMA.md. A commission section (permission commission): { rate, percent }.

----------------------------------------------------------------------
15F. SEED (you write it, Khaled runs it)
----------------------------------------------------------------------
1. dev-data/seedBalance.js, npm script seed:balance (and -- --reset). It needs the four fake providers of seed:access: if they are missing it stops with "Run npm run seed:access first". Safe to run twice. It posts everything through utils/postLedgerEntry inside inTransaction, so balance and ledger always agree. It creates:
   - for each of the four providers a welcome_credit entry of 5000 piastres (idempotencyKey welcome:<providerId>);
   - P3: a recorded top-up of 30000 (reference SEED-TRF-100) with its top_up entry, 6 days ago; and a commission entry of -1500 (reference a made-up booking id, meta { bookingPrice: 150, rate: 0.1 });
   - P4: a commission entry of -8000 so the balance is negative (-3000);
   - three pending top-ups: P1 20000 (SEED-TRF-001, 3 days ago), P2 50000 (SEED-TRF-002, 2 days ago), P3 100000 (SEED-TRF-003, 1 day ago).
   A comment at the top says it creates fake money data for tests only.
2. --reset: ledger entries cannot be deleted through the model (append-only). The reset may use the native collection (LedgerEntry.collection.deleteMany) ONLY with a filter on the four fake provider ids, and it also deletes their top-ups and sets their balance back to 0 with a native updateMany filtered the same way. Put a loud comment above that line explaining why it is allowed in a seed and nowhere else.
3. Update dev-data/seedServiceAccess.js: its --reset must also delete the top-ups and ledger entries of its fake providers the same way (otherwise they stay behind when the providers are deleted).

----------------------------------------------------------------------
15G. POSTMAN: folder "Step 15 - Balance and commission"
----------------------------------------------------------------------
Say in the first request that Khaled must run npm run seed:access and then npm run seed:balance. Cover: 401; 403 for staff without the balance permission and without the commission permission; 403 for a plain admin on adjustments, reconciliation and the commission PATCH; the providers list (sorted by balance, state filter zero_or_negative shows the negative provider); one provider with its last entries; the ledger (filters providerId, type, from and to, a bad date 400, from after to 400); the top-ups list (pending oldest first); record without a password (400 or 401 as the existing reauth behaves), with a wrong password, with the right one (200), then the provider balance went up by exactly the amount and the ledger shows the entry with the right balanceAfter; record again (400); record another one with a corrected amount (previousAmount in the audit line); reject with a short reason (400) and a good one (200); reject again (400); direct record with an amount below 20000 (400), a string amount (400), a duplicate reference (409), a unknown provider id (404), a valid one (201); adjustments: a positive one and a negative one (201), amount 0 (400), more than 1000000 (400), no reason (400), the same requestId twice (409), one that makes the balance negative (then state=zero_or_negative lists it); the reconciliation answers ok true; the commission GET, PATCH with 0.6 (400), with 5 decimals (400), with a string (400), the same rate (400), a good one as the owner (200), then back to 0.1; the dashboard balance and commission sections; the audit lines (no password, no transfer reference). In the descriptions tell Khaled to look at ledgerentries, banktopups, platformsettings and notifications in Compass.

DONE WHEN (what Khaled will check)
- Khaled runs seed:balance and the Step 15 folder passes in order; the reconciliation says ok true after the whole folder ran; Steps 5 to 14 still pass.
- No code outside utils/postLedgerEntry.js writes providerprofiles.balance.

Then STOP and write the report (A7). In the report, list every endpoint that moves money and show that each one runs in a transaction and posts through postLedgerEntry.
`````


---

## ستيب 16: الحجوزات (متابعة) والتقارير

الزق البلوك ده للـ agent بعد ما يخلّص اللي قبله وتراجع تقريره.

`````text
STEP 16: bookings monitor (16A) and reports (16B)

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; targeted edits on shared files; do this step, write the report, STOP.

PREREQUISITE: Step 15 is done. Khaled must have run seed:patients (Step 12), seed:access (Step 14) and seed:balance (Step 15). If not, STOP. Read SCHEMA.md sections 4.14, 4.16, 5.7 and 6 first.

GOAL
16A: the admin can SEE bookings (list, filters, details) and sees counters on the dashboard. It is read only: payment is cash, and the cancellation and refund rules are still undecided (decision 9), so there is no admin cancel or refund (BACKLOG.md says so). 16B: a few report endpoints for the admin web and for the defense: an overview, bookings by period, money by period, top services and top providers. Reports are read only too. If time is short, Khaled may tell you to cut 16B: then do 16A only and say so in the report.

----------------------------------------------------------------------
16A. BOOKINGS MONITOR
----------------------------------------------------------------------
1. models/bookingModel.js (model Booking, collection bookings) exactly SCHEMA.md 4.14 with its four indexes. The Admin API never writes it: add a header comment saying "read only in the Admin API".
2. Routes: bookingRoutes.js, bookingController.js, mounted at /api/v1/bookings; router.use(protect, requirePermission('bookings')).

| Method and path | What it does |
|---|---|
| GET / | Query: status (a BOOKING_STATUSES value, or all, default all); source (service or request); paymentStatus; providerId, patientId, catalogId (checked with isId); from and to (a date YYYY-MM-DD in Cairo time, on scheduledAt; from inclusive, to inclusive of the whole day; from must not be after to); sort = created_desc (default, newest created first), scheduled_asc or scheduled_desc (always with _id as the second key); page; limit. Item: id, status, source, scheduledAt, durationMinutes, price (EGP), paymentStatus, createdAt, completedAt, cancelledBy, patient { id, fullName }, provider { id, fullName }, catalog { id, code, nameAr }. Batched lookups, no query inside a loop |
| GET /:id | Everything the admin needs to follow a booking: the item fields above plus deliveryMode, paymentMethod, cancelReason, rejectionReason, proposedScheduledAt, proposalExpiresAt, reminderOneSentAt, reminderTwoSentAt, serviceId, requestId, offerId, service { id, titleAr } when serviceId is set, patient { id, fullName, phoneMasked }, provider { id, fullName, phoneMasked }, and commissionEntry { amount, balanceAfter, rate, bookingPrice, createdAt } (the ledger entry whose idempotencyKey is commission:<booking id>) or null. phoneMasked: keep the first 5 and the last 3 characters, replace the rest with * (same helper as Step 12; make it a shared util if it is not one yet) |

3. PRIVACY: the booking address is NOT returned, neither in the list nor in the detail (the admin does not need it in the MVP; add one line to BACKLOG.md: "support view of the booking address, only if disputes appear"). Never return health information (the admin does not read it anyway).
4. Bad id: 400. Unknown id: 404. Bad query value: 400 with the allowed values in the message.
5. Dashboard: add a bookings section (permission bookings) to dashboardSections.js: open { pending_provider, confirmed, upcoming, in_progress } (current counts), completedLast7Days (status completed or rated and completedAt in the last 7 days), cancelledLast7Days (status cancelled or provider_rejected and updatedAt in the last 7 days; there is no cancelledAt, so updatedAt is the proxy: say it in a comment), staleOpen (status confirmed, upcoming or in_progress and scheduledAt more than 24 hours in the past: bookings that look stuck). Use countDocuments on indexed fields.

----------------------------------------------------------------------
16B. REPORTS (permission reports; reportRoutes.js, reportController.js; mounted at /api/v1/reports; router.use(protect, requirePermission('reports')))
----------------------------------------------------------------------
SHARED HELPERS (utils/reportRange.js)
- Query from and to are dates YYYY-MM-DD read as EGYPT dates (Africa/Cairo). Default: the last 30 days ending today (Cairo). from is inclusive; to is inclusive of that whole day (so the range ends at the start of the next day, exclusive). from after to: 400. More than 366 days: 400 "The range is at most 366 days".
- Convert a Cairo date to the UTC instant of its midnight with Intl (no new package) and the ICU rules, never with a fixed +2 hours (Egypt uses summer time in some years). Example for checking: 2026-11-24 00:00 in Cairo is 2026-11-23T22:00:00.000Z.
- groupBy = day (default) or month. groupBy=day with a range longer than 92 days: 400 "Use groupBy=month for ranges longer than 92 days".
- Aggregations group with $dateToString and timezone 'Africa/Cairo' (format %Y-%m-%d for day, %Y-%m for month). Series are filled with zeros for periods that have no data, so charts have no gaps.
- Every report answers { status: 'success', data: { from, to, groupBy (when it applies), ...the report } }, where from and to echo the range used as YYYY-MM-DD (Cairo).
- Money in reports: ledger sums are PIASTRES, booking prices are EGP. Every field name says which one (examples: commissionPiastres, valueEgp).
- No endpoint here returns a name, phone, address or any personal data except the provider fullName and the catalog names in the top lists.

ENDPOINTS
| Method and path | What it does |
|---|---|
| GET /overview?from=&to= | One page of totals for the range. bookings: the cohort of bookings CREATED in the range { created, byStatus (all eight statuses, zeros included), completedValueEgp (sum of price of the cohort with status completed or rated) }. money (ledger entries created in the range): commissionPiastres (sum of -amount of type commission), topUps { count, amountPiastres }, adjustmentsNetPiastres. people: newPatients (patientprofiles created in the range), newProviders (providerprofiles created in the range), applicationsApproved (providerapplications with status approved and reviewedAt in the range). catalog (now, not ranged): activeCatalogItems, publishedCards |
| GET /bookings?from=&to=&groupBy= | Series of the cohort created in each period: [{ period, total, byStatus }] with all eight statuses in byStatus |
| GET /revenue?from=&to=&groupBy= | Series from the ledger by period: [{ period, commissionPiastres, topUpsPiastres, adjustmentsNetPiastres, commissionCount }], plus totals for the whole range. Uses the index { type, createdAt } |
| GET /top-services?from=&to=&limit= | Bookings with status completed or rated and completedAt in the range, grouped by catalogId: [{ catalog { id, code, nameAr, nameEn }, bookings, valueEgp }], sorted by bookings then valueEgp, descending. limit default 10, at most 20 (more is 400) |
| GET /top-providers?from=&to=&limit= | The same, grouped by providerId: [{ provider { id, fullName }, bookings, valueEgp }] |

CHECKS THAT MUST HOLD (Khaled will compare them in Postman)
- overview.money.commissionPiastres equals the sum of the revenue series for the same range.
- overview.bookings.byStatus adds up to overview.bookings.created.
- Every report answers 200 with zeros, not an error, when the range has no data.

----------------------------------------------------------------------
16C. SEED (you write it, Khaled runs it)
----------------------------------------------------------------------
dev-data/seedBookings.js, npm script seed:bookings (and -- --reset). Fake bookings so the monitor and the reports have data.
- It needs the fake providers of seed:access and the fake patients of seed:patients. If either is missing it stops with "Run npm run seed:patients and npm run seed:access first". Safe to run twice (does nothing if its bookings exist).
- It creates 24 bookings spread over the last 40 days between the fake patients and the four fake providers: pending_provider 2 and confirmed 2 and upcoming 2 (scheduled in the future), in_progress 1, completed 8, rated 4, provider_rejected 2, cancelled 3 (cancelledBy patient, provider and system, each with a cancelReason). Prices 120 to 600 EGP with at most 2 decimals; durations from the catalog durationOptions; paymentMethod cash; paymentStatus paid_cash for completed and rated, unpaid for the rest; address a clearly fake text; completedAt spread over different days, always after createdAt. Use source service with the published card of seed:access (P3, home-injections-sampling) where it fits and source request (a made-up requestId and offerId) for every other provider and catalog item. Two of the completed ones are older than 31 days so a monthly report has two months.
- For every completed or rated booking it also posts the commission ledger entry through utils/postLedgerEntry inside inTransaction: amount = -Math.round(price in piastres * 0.10), reference the booking id as a string, meta { bookingPrice, rate: 0.1 }, idempotencyKey commission:<booking id>, createdAt equal to the booking completedAt (set it explicitly when creating the entry). The balances change accordingly.
- --reset: find the fake bookings (patientId in the fake patients AND providerId in the fake providers), find the ledger entries with idempotencyKey commission:<one of those booking ids>, give each provider back the amounts of its deleted entries with a native updateOne $inc (the sign reversed), delete those ledger entries with the native collection (same loud comment as in Step 15), then delete the fake bookings. Nothing else is touched.
- Update seedPatients.js and seedServiceAccess.js --reset so that they also delete the fake bookings that point to their fake patients or providers (and, for the providers, undo the commission entries the same way), otherwise bookings stay behind.

----------------------------------------------------------------------
16D. POSTMAN: folder "Step 16 - Bookings and reports"
----------------------------------------------------------------------
Say in the first request which seeds to run (seed:patients, seed:access, seed:balance, seed:bookings, in this order). Cover bookings: 401; 403 without the bookings permission; the list (default, every status filter, source, paymentStatus, providerId, patientId, catalogId, a from and to range, the three sorts, bad values 400); detail of a completed booking (commissionEntry present, masked phones, NO address anywhere in the JSON) and of a cancelled one (commissionEntry null); bad id 400; unknown id 404; the dashboard bookings section. Cover reports: 401; 403 without the reports permission (and an admin with only bookings gets 403 on reports); overview with the default range and with a custom one; the three checks above (write them in the descriptions as what to compare); from after to (400); a range over 366 days (400); groupBy=day over 92 days (400); groupBy=month working over a long range; a bad date (400); an empty range answering zeros (200); top services and top providers with limit 3, with 21 (400). In the descriptions tell Khaled that every report is read only and nothing is written to the audit log.

DONE WHEN (what Khaled will check)
- Khaled runs seed:bookings and the Step 16 folder passes in order; Steps 5 to 15 still pass.
- The three CHECKS hold, and the reconciliation of Step 15 still answers ok true after seed:bookings.

Then STOP and write the report (A7).
`````


---

## ستيب 17: التسليم

الزق البلوك ده للـ agent بعد ما يخلّص اللي قبله وتراجع تقريره.

`````text
STEP 17: handover (API guide, security and schema review, deployment notes, Atlas hardening, Client API obligations, smoke test)

RECAP of PART A: never touch config.env or .env; no new packages; no git; do not run seeds, dev or start; no test code; touch only apps/admin/api, postman and docs; targeted edits on shared files; do this step, write the report, STOP.

PREREQUISITE: Steps 9 to 16 are done (or the cut ones are listed in BACKLOG.md). If not, STOP.

COMMANDS ALLOWED IN THIS STEP: node --check, node -v, npm audit --omit=dev. Nothing else (A2 still applies: no seeds, no dev, no start, no git).

GOAL
Leave the Admin API in a state where (1) the Admin web and the Client API can be built from documents, not from guesses, (2) it can be deployed on Atlas, Render and Vercel, and (3) every known weakness is written down. Almost everything in this step is a document, plus a few small fixes the review finds. Write each document from the CODE and from SCHEMA.md, never from memory: open the files.

----------------------------------------------------------------------
17A. docs/api/ADMIN-API.md (the contract for the Admin web)
----------------------------------------------------------------------
1. Read every router under src/routes and every controller. Write the guide in this order:
   - Overview: base URL, version prefix /api/v1, JSON only, the answer envelope for one item, for a list (results, total, page, data.<plural>) and for errors (status, message, code, details), the status codes in use, pagination (page, limit, default 20, max 100), all dates in UTC ISO.
   - Authentication: login, two-factor, refresh cookie (name, flags, how it renews), logout, sessions, idle expiry, how the web sends the access token. Re-authentication: which routes ask for currentPassword.
   - Roles and permissions: owner, super-admin, admin; the seven permission areas and what each one opens; a matrix of role by area.
   - Money and time rules: piastres for balance, ledger, top-ups and adjustments; EGP for prices; Cairo dates in reports.
   - Limits of the review: documents are checked with the issuing bodies (Ministry of Health, syndicates) and previous workplaces are called BY HAND by the admin (Step 10); the system only records the approve or reject decision and the call result in the staff-only interview notes.
   - One section per area, in the order of the steps: staff, audit log, provider review (applications, documents, interviews, exams), professions, dashboard, patient verifications (and patients), service catalog, service accesses and service cards, balance (providers, ledger, top-ups, adjustments, reconciliation), commission, bookings, reports. For every endpoint: method and path, who may call it (role, permission, password asked or not), query and body fields with their limits, the success answer (a short real example built from the code), and the errors that rule can raise (400, 403, 404, 409 with their messages and codes).
   - Enums: the values of every enum the web needs for filters and badges, taken from constants.js.
   - Notifications the Admin API creates: the list of types with the event that creates each.
   - Dashboard: the sections, the permission of each, and the shape of each.
2. Add an index table at the end: every route of the Admin API, one line each (method, path, middlewares in order). This table is also the input of the security review (17B).
3. Keep the guide plain: tables and short examples, no marketing. It is the file Khaled gives to the AI that builds the Admin web.

----------------------------------------------------------------------
17B. docs/SECURITY-REVIEW-ADMIN.md (review the code, fix small things, write down the rest)
----------------------------------------------------------------------
Check each item below by reading the code. For each: pass, fixed (say what), or open (say why and what Khaled should decide). Fix only small, safe problems inside the allowed folders. Anything bigger or anything that needs a new package goes to the report and to BACKLOG.md.
1. Every route except health, login, the two-factor completion step and the refresh route is behind protect. Every route has the permission or role the guide says. Money, revoke, commission and staff-security routes ask for the password.
2. Rate limiters: login, re-authentication and the global limiter are active; the 429 answers do not leak details. A note on the limiter store: it lives in memory, so it is per instance (Redis is in BACKLOG.md).
3. helmet is on; CORS accepts only the origins in CORS_ORIGINS with credentials; the refresh cookie is HttpOnly, Secure in production, SameSite=Strict, with the narrowest path that works; trust proxy is read from TRUST_PROXY.
4. The error handler never sends a stack or an internal message in production and answers 500 with a generic message. Logging: morgan does not log bodies; search every console.log and logger call for tokens, passwords, hashes, two-factor secrets, file URLs, full phone numbers and transfer references: none.
5. Injection and mass assignment: sanitizeFilter is on; search for req.body or req.query passed straight into find, update, create or aggregate: none (every body goes through pick and validation); every id from a URL, query or body goes through isId; every search text is escaped and length limited; every operator inside a filter uses mongoose.trusted; aggregations are built from validated values only.
6. express.json has a body size limit; no route accepts files (the Admin API does not store files).
7. Privacy: nothing in the Admin API reads patient healthInfo (search for it: only the models mention it, with select false); the booking address is never returned; phones are masked wherever a phone is shown; file URLs are returned only in the document review and patient verification detail answers and never logged or put in audit meta; staff-only notes of interviews and exams never go to notifications or audit.
8. Money integrity: only utils/postLedgerEntry writes providerprofiles.balance; every money route runs in a transaction; the ledger model blocks updates and deletes; idempotency keys are used as SCHEMA.md says; the reconciliation answers ok on the seeded data.
9. Races: every state change in the Admin API is a conditional update and answers 409 when it loses. List any state change that is not.
10. Dependencies: run npm audit --omit=dev if the network allows and copy the summary. Never run npm audit fix and never change a version. Note any high or critical finding in BACKLOG.md for Khaled.
11. Repository hygiene: .gitignore ignores config.env, .env and node_modules (read .gitignore, never open config.env); config.env.example lists every variable name the code reads and nothing with a real value; search the tracked files for strings that look like a MongoDB connection string with a password or a long random secret and report ONLY file names and line numbers, never the matched text. Exclude config.env and .env from every search.
12. Performance by reading: for every list endpoint write which index it uses (from SCHEMA.md). Name every query that has no matching index (for example a name-prefix search on providerprofiles.fullName) and say that the size of the MVP data makes it acceptable; do NOT add a private index (SCHEMA.md rule 4): propose it in the report if you think it is needed.
13. A table of residual risks at the end, ranked, each with one line on what would fix it.

----------------------------------------------------------------------
17C. SCHEMA DRIFT CHECK
----------------------------------------------------------------------
1. For every model under src/models, compare it with docs/database/SCHEMA.md: collection name, fields and types, required flags, enums (exactly the values of section 3), defaults, validators of shape, and indexes (same keys and options). Write the result in docs/database/DRIFT-REPORT-FINAL.md as a table: model, matches (yes or no), what differs.
2. Fix the code when the code is wrong. When you believe the schema is wrong, do not edit it: list the change as a proposal in the report.
3. SCHEMA_VERSION in constants.js equals the schemaVersion at the top of SCHEMA.md. SCHEMA.md section 4.1 (the admin-only collections) matches the models staffModel, sessionModel, mfaCredentialModel and auditLogModel as they are now: fix section 4.1 if it does not. Add a changelog line to SCHEMA.md only if you changed it (and then raise schemaVersion and tell Khaled).

----------------------------------------------------------------------
17D. docs/DEPLOY-ADMIN.md (deployment notes: you write the file, Khaled does the clicking)
----------------------------------------------------------------------
Write for someone who has never deployed this, in short numbered steps:
1. MongoDB Atlas: one cluster and ONE database for both APIs; database users (see 17E); the network access list (the Render outbound addresses, or 0.0.0.0/0 only while testing, with a reminder to tighten it); where to find the connection string; which variable NAME holds it (read config.env.example for the real names). Transactions work on Atlas (a replica set): say so, and say what error appears on a standalone MongoDB.
2. Render (Web Service, Node): root directory apps/admin/api, build command npm install (or npm ci if package-lock.json is tracked), start command from package.json (check the real script and add "start" only if it is missing), health check path /api/v1/health, the list of environment variable NAMES to create (from config.env.example, with one line on what each is for and which ones are secrets), TRUST_PROXY=1, CORS_ORIGINS set to the Vercel web origin(s). Free plan note: the service sleeps after inactivity, so wake it before the demo (open /api/v1/health) or ping it with an external uptime service. Check package.json has an engines field with the Node major version used locally (run node -v); add it with a targeted edit if it is missing.
3. Vercel (Admin web, built later): the web calls /api/... on its own origin and vercel.json rewrites it to the Render API, so the SameSite=Strict refresh cookie is first party. Give the vercel.json snippet to copy into apps/admin/web later (do NOT create anything inside apps/admin/web): a rewrite of /api/:path* to https://<admin-api-host>/api/:path* placed BEFORE the single-page-app fallback that sends everything else to /index.html. Explain in two lines why a different domain for the API would break the cookie.
4. First start: how the first owner account is created, exactly as the code does it today (find the script or route; do not invent one). If the only way is a development seed with a fixed password, STOP that part and propose a safe way in the report: a script that asks for the email and password in the terminal when Khaled runs it, and stores nothing in git.
5. Which seeds to run where: production (the real reference data only): seed:professions, seed:catalog. Development and the defense demo: the other seeds, in the order of docs/SEEDS.md. A reminder that the catalog content was proposed by an AI and a licensed physiotherapist and a nurse must review the checklists before real use.
6. Before the defense: take a manual backup of the database (mongodump, or an Atlas snapshot if the plan has it), wake the services, run the smoke test of 17H against the deployed URL, keep the Postman collection and docs/api/ADMIN-API.md at hand.
7. Rollback: how to redeploy the previous commit on Render, and that a schema change needs both APIs deployed together.

----------------------------------------------------------------------
17E. docs/database/ATLAS-HARDENING.md
----------------------------------------------------------------------
Goal: let the database itself enforce the ownership table of SCHEMA.md section 1. Write the document, do not run anything.
1. Two Atlas database users, one per API (names such as tabibi_admin_api and tabibi_client_api), each with a CUSTOM ROLE that grants only the actions it needs on only the collections it needs. Build a table: collection by user, listing the actions (find, insert, update, remove). For the Admin API derive the real operations from the code (search every model call: create, insertMany, updateOne, findOneAndUpdate, deleteOne and so on), do not guess. For the Client API derive them from the ownership table, because that code is not written yet.
2. Rules that must appear in the table: ledgerentries is find and insert ONLY for both users (the database refuses updates and deletes: append-only is enforced twice); auditlogs is find and insert only for the Admin user and nothing for the Client user; staffs, sessions and mfacredentials are Admin only; users is read only for the Admin user; bookings is read only for the Admin user; platformsettings, professions and servicecatalogs are read only for the Client user.
3. Index creation: Mongoose creates indexes at start-up and needs the createIndex action. Explain the two options: (a) give the createIndex action on the collections each API declares, or (b) switch autoIndex off in production and create the indexes once with the owner user (point to the optional script of 17G). Recommend (b) when the optional script exists, otherwise (a).
4. Also write: keep IP access restricted; use separate passwords; never reuse the Atlas owner login in an app; rotate a password by creating the new user first; how to test a role from Compass (connect as that user and try a forbidden action).
5. A final warning: if a custom role is too narrow the app fails with "not authorized"; list the symptom and the fix (add the missing action to the table, not a wider role).

----------------------------------------------------------------------
17F. docs/database/CLIENT-API-OBLIGATIONS.md (what the Client API must do so the Admin API works)
----------------------------------------------------------------------
One page of checklists written from SCHEMA.md and from what the Admin API relies on. Khaled gives it to the AI that builds the Client API together with SCHEMA.md. Cover at least:
1. Accounts: users and profiles are created by the Client API; creating a provider account also posts the welcome_credit entry of 5000 piastres through the posting algorithm (idempotencyKey welcome:<providerId>).
2. Patient identity: a submission creates a pending patientverifications row and sets identityStatus to pending in the same transaction; one pending per patient; fullName and dateOfBirth locked after verified; the Client API never sets identityStatus to verified or rejected.
3. Provider application: the professionId snapshot is copied when the application is submitted; it can be submitted only when every document type of the profession requiredDocumentTypes has a non-rejected document; a rejected application goes back to draft when the provider re-applies; a rejected document is replaced by a NEW document row; the Client API never changes status of documents, interviews or exams.
4. Interviews and practical exams: read only; the Client API never returns the notes field of either.
5. Service access: a request only when the provider is approved, the catalog item is active, the profession matches and the eligibility rule is met (ratingAvg >= minRating and ratingAvg < maxRating; a provider with no ratings only sees items without a rule); one row per provider and catalog item; re-request only 30 days after the rejection or revocation, clearing the fields listed in SCHEMA.md 4.12.
6. Service cards: published only while the access is approved and only with a valid description, a price inside the catalog priceReference and a duration from durationOptions; the Admin API sets a card to unpublished on revoke, so the Client API must not publish a card whose access is not approved.
7. Bookings: the Client API writes every booking field; on completion it sets completedAt and, in ONE transaction, posts the commission entry (amount = -Math.round(price in piastres * rate), rate from platformsettings commission_rate or 0.10, idempotencyKey commission:<booking id>, meta { bookingPrice, rate }). A zero or negative balance pauses new accepts and offers.
8. Top-ups: the Client API only creates a pending banktopups row (amount at least 20000 piastres, unique transferReference); it never touches the ledger or the balance for a top-up: the Admin API records it.
9. Notifications: the Client API inserts its own with an eventKey, shows the user's own rows and sets readAt only. It never shows staff names or internal notes.
10. Never: read or write the admin-only collections; populate or return reviewedBy, revokedBy, recordedBy, createdBy or updatedBy; update or delete a ledger entry; write providerprofiles.balance outside a transaction that also inserts the ledger entry; add a private index to a shared collection.

----------------------------------------------------------------------
17G. docs/SEEDS.md, and an optional index script
----------------------------------------------------------------------
1. docs/SEEDS.md: the seed order and the reset order. Order: seed:professions, seed:catalog, seed:providers, seed:patients, seed:access, seed:balance, seed:bookings. Reset in the reverse order. For each seed: what it creates, what it needs, what its reset deletes, and the fake email and phone patterns. Check that this order really works by reading the dependency checks of each script, and fix the document if a script disagrees.
2. OPTIONAL (only if everything else is done): apps/admin/api/scripts/dbIndexes.js and the npm script db:indexes. For every Admin API model it creates the missing indexes (Model.createIndexes) and NEVER drops one; with the flag --check it only prints, per model, the indexes the code declares that are missing in the database and the indexes in the database that the code does not declare. It reads the connection like the server does and prints no secret. Khaled runs it against Atlas. If you skip it, say so in the report.

----------------------------------------------------------------------
17H. POSTMAN: folder "Step 17 - Smoke test"
----------------------------------------------------------------------
A short folder that can be run against any base URL (use the collection variable the other folders already use for it): health (shows schemaVersion), owner login (with the existing two-factor step if the owner uses it), dashboard, and one GET list for each area: provider applications, professions, patient verifications, service catalog, service accesses, balance providers, ledger, top-ups, commission, bookings, reports overview. Every request expects 200 and has a short Arabic description line starting with "المتوقع:". The folder description says: run it after every deploy.

----------------------------------------------------------------------
17I. FINAL CLEAN-UP
----------------------------------------------------------------------
1. BACKLOG.md: one tidy list of everything postponed or cut with its reason (including what the earlier steps added), grouped as: for the Admin API, for the Client API, for the web, for operations.
2. apps/admin/api/README.md (if it exists, targeted edits; if not, create a short one): what the API is, how to run it locally (install, copy config.env.example to config.env and fill it, npm run dev), the seed order (link to docs/SEEDS.md), the Postman collection, and links to docs/api/ADMIN-API.md, docs/database/SCHEMA.md and docs/DEPLOY-ADMIN.md. Never put a value of a secret in it.
3. Run node --check on EVERY .js file under apps/admin/api (not only the files you touched) and list the result.
4. OPTIONAL: docs/DEMO-ADMIN.md, a 10-minute demo order for the defense (what to show first, which seeded records to use, which Postman requests prove each rule), written for Khaled.

DONE WHEN (what Khaled will check)
- The documents above exist and read well; ADMIN-API.md lists every route (compare its index table with the routers).
- SECURITY-REVIEW-ADMIN.md has a result for every item and a ranked list of residual risks.
- DRIFT-REPORT-FINAL.md says "matches: yes" for every model, or lists the proposals.
- The Step 17 smoke folder passes.

Then STOP and write the report (A7). In the report add: the total number of routes, the list of everything cut from Steps 9 to 16, and the three things Khaled should worry about most.
`````
