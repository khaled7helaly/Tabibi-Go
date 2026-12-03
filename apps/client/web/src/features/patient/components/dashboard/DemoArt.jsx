/** Small flat illustrations for the test service cards (a nurse and a patient). Only used for test data. */
export function DemoArt({ kind }) {
  const physio = kind === 'physio';
  return (
    <svg aria-hidden="true" viewBox="0 0 220 96" className="size-full" preserveAspectRatio="xMidYMid slice">
      <rect width="220" height="96" fill="#e9f6f3" />
      <circle cx="40" cy="30" r="26" fill="#d6efe9" />
      <rect x="0" y="78" width="220" height="18" fill="#cfe7e1" />
      {/* plant */}
      <rect x="22" y="58" width="12" height="20" rx="3" fill="#8bcfc2" />
      <path d="M28 58c-14-6-14-22-6-28 2 12 8 16 6 28zM28 58c12-6 16-20 8-28-2 12-6 16-8 28z" fill="#3fae9b" />
      {physio ? (
        <>
          {/* patient lying, therapist kneeling */}
          <rect x="70" y="62" width="110" height="16" rx="8" fill="#f4846a" opacity="0.85" />
          <circle cx="178" cy="58" r="9" fill="#f2c9a5" />
          <rect x="96" y="40" width="34" height="26" rx="13" fill="#00666b" />
          <circle cx="110" cy="30" r="9" fill="#f2c9a5" />
          <path d="M104 24c4-8 14-6 14 2-6-2-10-2-14-2z" fill="#3a2a22" />
          <rect x="124" y="52" width="40" height="8" rx="4" fill="#00666b" />
        </>
      ) : (
        <>
          {/* patient sitting, nurse standing */}
          <rect x="120" y="50" width="52" height="28" rx="12" fill="#c9d9d6" />
          <rect x="132" y="34" width="26" height="30" rx="12" fill="#f4846a" opacity="0.9" />
          <circle cx="145" cy="26" r="9" fill="#e9c9ad" />
          <path d="M136 22c2-9 18-9 18 0-6-3-12-3-18 0z" fill="#c9c9c9" />
          <rect x="78" y="34" width="30" height="46" rx="13" fill="#00858a" />
          <circle cx="93" cy="24" r="9" fill="#f2c9a5" />
          <path d="M84 21c2-10 18-10 18 0-6-3-12-3-18 0z" fill="#3a2a22" />
          <rect x="104" y="48" width="26" height="8" rx="4" fill="#00858a" />
        </>
      )}
    </svg>
  );
}
