/**
 * One-shot OTP activation check. Does not print secrets or OTP codes.
 * Uses the real Gmail SMTP config and MongoDB from .env.
 */
require("dotenv").config();

const path = require("path");
const mongoose = require("mongoose");

process.chdir(path.join(__dirname, ".."));

const User = require("../src/models/User");
const OTPCode = require("../src/models/OTPCode");
const { sendEmail } = require("../src/services/email.service");
const { buildOtpEmail } = require("../src/utils/otpEmailTemplate");
const {
  createOTP,
  verifyEmailOTP,
  sendEmailVerificationOTP
} = require("../src/services/otp.service");
const { generateAccessToken } = require("../src/services/token.service");
const { loginUser } = require("../src/services/auth.service");
const connectDB = require("../src/config/database");

const results = [];
const stamp = Date.now();
const uniquePhone = (n) => `+2010${String(stamp).slice(-7)}${n}`.slice(0, 13);

const record = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

async function main() {
  if (!process.env.OTP_SECRET) throw new Error("OTP_SECRET missing");
  if (!process.env.SMTP_EMAIL || !process.env.SMTP_APP_PASSWORD) {
    throw new Error("SMTP credentials missing");
  }

  await connectDB();

  const mailbox = process.env.SMTP_EMAIL;
  const template = buildOtpEmail({ purpose: "email_verification", code: "000000" });
  if (!template.html.includes("Tabibi Go") || !template.subject.includes("Verify")) {
    throw new Error("email template missing branding");
  }

  try {
    await sendEmail({
      to: mailbox,
      subject: "Tabibi Go — OTP delivery check",
      text: "This is a delivery check. No login code is included.",
      html: template.html.replace("000000", "******")
    });
    record("gmail smtp delivery", true, "sent branded check email to configured mailbox");
  } catch (error) {
    record("gmail smtp delivery", false, error.message);
  }

  const serviceEmail = `otp.service.${stamp}@example.com`;
  const serviceUser = await User.create({
    fullName: "Otp Service Tester One",
    email: serviceEmail,
    phone: uniquePhone(1),
    password: "Passw0rdSafe",
    role: "patient",
    emailVerified: false
  });

  const unverifiedToken = generateAccessToken(serviceUser);
  const httpBase = `http://127.0.0.1:${process.env.PORT || 5000}`;
  try {
    const me = await fetch(`${httpBase}/api/auth/me`, {
      headers: { Authorization: `Bearer ${unverifiedToken}` }
    });
    const body = await me.json();
    record(
      "protected /me rejects unverified session",
      me.status === 403 && body.code === "UNVERIFIED",
      `status ${me.status}`
    );
  } catch (error) {
    record("protected /me rejects unverified session", false, `API not reachable: ${error.message}`);
  }

  const goodCode = await createOTP(serviceEmail, "email_verification");
  try {
    await verifyEmailOTP({ email: serviceEmail, code: "000000" });
    record("incorrect otp", false, "accepted a wrong code");
  } catch (error) {
    record("incorrect otp", error.code === "OTP_INVALID", error.code);
  }

  const verified = await verifyEmailOTP({ email: serviceEmail, code: goodCode });
  record("verify valid otp", Boolean(verified?.emailVerified));

  try {
    await verifyEmailOTP({ email: serviceEmail, code: goodCode });
    record("otp reuse blocked", false, "reused a consumed code");
  } catch (error) {
    record("otp reuse blocked", error.code === "EMAIL_ALREADY_VERIFIED" || error.code === "OTP_INVALID", error.code);
  }

  const expireEmail = `otp.expire.${stamp}@example.com`;
  await User.create({
    fullName: "Otp Expire Tester One",
    email: expireEmail,
    phone: uniquePhone(2),
    password: "Passw0rdSafe",
    role: "provider",
    emailVerified: false
  });
  const expiredCode = await createOTP(expireEmail, "email_verification");
  await OTPCode.updateMany(
    { email: expireEmail, purpose: "email_verification" },
    { $set: { expiresAt: new Date(Date.now() - 1000) } }
  );
  try {
    await verifyEmailOTP({ email: expireEmail, code: expiredCode });
    record("expired otp", false, "accepted an expired code");
  } catch (error) {
    record("expired otp", error.code === "OTP_EXPIRED" || error.code === "OTP_INVALID", error.code);
  }

  const attemptEmail = `otp.attempts.${stamp}@example.com`;
  await User.create({
    fullName: "Otp Attempts Tester One",
    email: attemptEmail,
    phone: uniquePhone(3),
    password: "Passw0rdSafe",
    role: "patient",
    emailVerified: false
  });
  await createOTP(attemptEmail, "email_verification");
  let maxHit = false;
  for (let i = 0; i < 6; i += 1) {
    try {
      await verifyEmailOTP({ email: attemptEmail, code: "111111" });
    } catch (error) {
      if (error.code === "OTP_MAX_ATTEMPTS") maxHit = true;
    }
  }
  record("max verification attempts", maxHit);

  const cooldownEmail = `otp.cooldown.${stamp}@example.com`;
  await User.create({
    fullName: "Otp Cooldown Tester One",
    email: cooldownEmail,
    phone: uniquePhone(4),
    password: "Passw0rdSafe",
    role: "patient",
    emailVerified: false
  });
  await createOTP(cooldownEmail, "email_verification");
  try {
    await sendEmailVerificationOTP(cooldownEmail);
    record("resend cooldown", false, "second request was allowed immediately");
  } catch (error) {
    record("resend cooldown", error.code === "RATE_LIMITED", error.code);
  }

  const loginEmail = `otp.login.${stamp}@example.com`;
  await User.create({
    fullName: "Otp Login Tester One",
    email: loginEmail,
    phone: uniquePhone(5),
    password: "Passw0rdSafe",
    role: "patient",
    emailVerified: false
  });
  try {
    await loginUser({ identifier: loginEmail, password: "Passw0rdSafe" });
    record("unverified login blocked", false, "login succeeded");
  } catch (error) {
    record("unverified login blocked", error.code === "UNVERIFIED", error.code);
  }

  const after = generateAccessToken(await User.findOne({ email: serviceEmail }));
  try {
    const me = await fetch(`${httpBase}/api/auth/me`, {
      headers: { Authorization: `Bearer ${after}` }
    });
    record("login after verification via /me", me.status === 200, `status ${me.status}`);
  } catch (error) {
    record("login after verification via /me", false, error.message);
  }

  const httpEmails = [];
  const runHttpRole = async (role, phoneSuffix) => {
    const email = `otp.http.${role}.${stamp}@example.com`;
    httpEmails.push(email);
    const registerRes = await fetch(`${httpBase}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: `Otp Http ${role} Tester`,
        email,
        phone: uniquePhone(phoneSuffix),
        password: "Passw0rdSafe",
        role
      })
    });
    const registerJson = await registerRes.json();
    const setCookie = registerRes.headers.get("set-cookie") || "";
    record(
      `${role} HTTP register (no session cookie)`,
      registerRes.status === 201 && !/jwt=/i.test(setCookie) && registerJson?.data?.user?.emailVerified === false,
      `status ${registerRes.status}`
    );

    const blocked = await fetch(`${httpBase}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: email, password: "Passw0rdSafe" })
    });
    const blockedJson = await blocked.json();
    record(
      `${role} HTTP login blocked until verify`,
      blocked.status === 403 && blockedJson.code === "UNVERIFIED",
      `status ${blocked.status}`
    );

    if (role === "patient") {
      const first = await fetch(`${httpBase}/api/auth/otp/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const second = await fetch(`${httpBase}/api/auth/otp/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      record(
        "duplicate OTP request rejected",
        second.status === 429 || (first.status === 429 && second.status === 429),
        `${first.status}/${second.status}`
      );
    }

    const code = await createOTP(email, "email_verification");
    const verifyRes = await fetch(`${httpBase}/api/auth/otp/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code })
    });
    const verifyJson = await verifyRes.json();
    const verifyCookie = verifyRes.headers.get("set-cookie") || "";
    record(
      `${role} HTTP OTP verify issues session`,
      verifyRes.status === 200 && /jwt=/i.test(verifyCookie) && verifyJson?.data?.user?.emailVerified === true,
      `status ${verifyRes.status}`
    );

    const loginRes = await fetch(`${httpBase}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: email, password: "Passw0rdSafe" })
    });
    record(`${role} HTTP login after verify`, loginRes.status === 200, `status ${loginRes.status}`);
  };

  await runHttpRole("patient", 6);
  await runHttpRole("provider", 7);

  await User.deleteMany({
    email: { $in: [serviceEmail, expireEmail, attemptEmail, cooldownEmail, loginEmail, ...httpEmails] }
  });
  await OTPCode.deleteMany({
    email: { $in: [serviceEmail, expireEmail, attemptEmail, cooldownEmail, loginEmail, ...httpEmails] }
  });

  await mongoose.disconnect();

  const failed = results.filter((item) => !item.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exit(1);
}

main().catch(async (error) => {
  console.error("CHECK FAILED:", error.message);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore
  }
  process.exit(1);
});
