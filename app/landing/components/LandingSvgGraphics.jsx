"use client";

export function FlowPipelineSvg({ className = "" }) {
  return (
    <svg
      viewBox="0 0 920 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`h-auto w-full ${className}`}
      role="img"
      aria-label="Flow from bank statements and UPI exports through auto-categorization and deduplication into clear cashflow"
    >
      {/* Subtle baseline connectors */}
      <path
        d="M220 58 H292 C310 58 316 90 336 90 H352"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1.2"
      />
      <path
        d="M220 122 H292 C310 122 316 90 336 90 H352"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1.2"
      />
      <path
        d="M568 90 H664"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      {/* Directional nodes */}
      <circle cx="352" cy="90" r="3" fill="#A1A1AA" />
      <circle cx="664" cy="90" r="3" fill="#4ADE80" fillOpacity="0.85" />

      {/* Left Node 1: Bank Statements */}
      <rect
        x="16"
        y="30"
        width="204"
        height="56"
        rx="12"
        fill="#111113"
        stroke="rgba(255,255,255,0.09)"
      />
      <rect x="30" y="47" width="22" height="22" rx="6" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.08)" />
      <path d="M36 54 H46 M36 58 H44 M36 62 H42" stroke="#D4D4D8" strokeWidth="1.2" strokeLinecap="round" />
      <text x="62" y="55" fill="#F4F4F5" fontSize="12.5" fontWeight="500">Bank Statements</text>
      <text x="62" y="71" fill="#A1A1AA" fontSize="10.5">CSV · XLS · Protected PDF</text>

      {/* Left Node 2: Google Pay / UPI */}
      <rect
        x="16"
        y="94"
        width="204"
        height="56"
        rx="12"
        fill="#111113"
        stroke="rgba(255,255,255,0.09)"
      />
      <rect x="30" y="111" width="22" height="22" rx="6" fill="rgba(125,148,180,0.12)" stroke="rgba(125,148,180,0.22)" />
      <path d="M37 122 L41 126 L46 118" stroke="#93C5FD" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <text x="62" y="119" fill="#F4F4F5" fontSize="12.5" fontWeight="500">UPI &amp; Google Pay</text>
      <text x="62" y="135" fill="#A1A1AA" fontSize="10.5">Activity HTML export</text>

      {/* Center Node: Reconcile Engine */}
      <rect
        x="352"
        y="36"
        width="216"
        height="108"
        rx="16"
        fill="#141417"
        stroke="rgba(255,255,255,0.14)"
      />
      <text x="460" y="64" textAnchor="middle" fill="#F4F4F5" fontSize="13.5" fontWeight="500">
        FinTrack Reconcile Engine
      </text>
      <g transform="translate(376, 80)">
        <rect width="78" height="24" rx="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" />
        <text x="39" y="15.5" textAnchor="middle" fill="#D4D4D8" fontSize="10.5">Deduplicate</text>
      </g>
      <g transform="translate(464, 80)">
        <rect width="80" height="24" rx="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" />
        <text x="40" y="15.5" textAnchor="middle" fill="#D4D4D8" fontSize="10.5">Categorize</text>
      </g>
      <g transform="translate(402, 110)">
        <rect width="116" height="22" rx="11" fill="rgba(74,222,128,0.08)" stroke="rgba(74,222,128,0.18)" />
        <text x="58" y="14.5" textAnchor="middle" fill="#86EFAC" fontSize="10">Filter self-transfers</text>
      </g>

      {/* Right Node: Clear Cashflow */}
      <rect
        x="664"
        y="36"
        width="232"
        height="108"
        rx="16"
        fill="#111113"
        stroke="rgba(255,255,255,0.09)"
      />
      <text x="688" y="64" fill="#A1A1AA" fontSize="11">Clear monthly cashflow</text>
      <text x="688" y="92" fill="#F4F4F5" fontSize="22" fontWeight="500" style={{ fontVariantNumeric: "tabular-nums" }}>
        ₹91,770
      </text>
      <rect x="786" y="76" width="54" height="20" rx="10" fill="rgba(74,222,128,0.12)" />
      <text x="813" y="89.5" textAnchor="middle" fill="#4ADE80" fontSize="10.5" fontWeight="500">
        +56%
      </text>
      {/* Minimal sparkline bars */}
      {[12, 18, 14, 24, 20, 30, 26, 36].map((h, i) => (
        <rect
          key={i}
          x={688 + i * 22}
          y={130 - h * 0.65}
          width="14"
          height={h * 0.65}
          rx="3"
          fill={i === 7 ? "rgba(74,222,128,0.55)" : "rgba(255,255,255,0.08)"}
        />
      ))}
    </svg>
  );
}

export function MultiAccountMotifSvg({ className = "" }) {
  return (
    <svg
      viewBox="0 0 360 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`h-auto w-full ${className}`}
      role="img"
      aria-label="Multi-account wallet cards representing Debit, Credit, and Cash accounts"
    >
      {/* Back card: Cash */}
      <g transform="translate(24, 14) rotate(-3)">
        <rect
          width="256"
          height="108"
          rx="14"
          fill="#101214"
          stroke="rgba(255,255,255,0.06)"
        />
        <text x="20" y="30" fill="#71717A" fontSize="11">Cash Wallet</text>
        <text x="20" y="54" fill="#A1A1AA" fontSize="15" fontWeight="500">₹6,850</text>
      </g>

      {/* Middle card: Credit */}
      <g transform="translate(52, 26) rotate(1.5)">
        <rect
          width="256"
          height="108"
          rx="14"
          fill="#141418"
          stroke="rgba(255,255,255,0.08)"
        />
        <rect x="206" y="18" width="30" height="20" rx="5" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.09)" />
        <text x="20" y="30" fill="#A1A1AA" fontSize="11">Credit Card · Due 8th</text>
        <text x="20" y="56" fill="#E4E4E7" fontSize="15.5" fontWeight="500">−₹18,450</text>
        <rect x="20" y="76" width="216" height="4" rx="2" fill="rgba(255,255,255,0.06)" />
        <rect x="20" y="76" width="42" height="4" rx="2" fill="rgba(217,119,119,0.75)" />
      </g>

      {/* Front card: Debit */}
      <g transform="translate(80, 42)">
        <rect
          width="256"
          height="104"
          rx="14"
          fill="#17171B"
          stroke="rgba(255,255,255,0.14)"
        />
        <rect x="20" y="18" width="26" height="18" rx="4" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.12)" />
        <path d="M26 24 H40 M26 30 H34" stroke="#A1A1AA" strokeWidth="1" strokeLinecap="round" />
        <text x="236" y="30" textAnchor="end" fill="#4ADE80" fontSize="10.5" fontWeight="500">Synced</text>
        <text x="20" y="60" fill="#A1A1AA" fontSize="11">Primary Debit Account</text>
        <text x="20" y="84" fill="#F4F4F5" fontSize="20" fontWeight="500" style={{ fontVariantNumeric: "tabular-nums" }}>
          ₹1,84,620
        </text>
      </g>
    </svg>
  );
}

export function UpiReconcileSvg({ className = "" }) {
  return (
    <svg
      viewBox="0 0 380 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`h-auto w-full ${className}`}
      role="img"
      aria-label="Illustration showing noisy UPI bank text cleaned into structured merchant records"
    >
      {/* Raw noisy bank row */}
      <rect x="12" y="18" width="356" height="54" rx="12" fill="#111113" stroke="rgba(255,255,255,0.06)" />
      <text x="28" y="40" fill="#71717A" fontSize="10.5" fontFamily="monospace">
        UPI/43298102/BLUTOKAI@okhdfc/P2M
      </text>
      <text x="28" y="57" fill="#52525B" fontSize="10.5">Raw bank statement description</text>
      <text x="352" y="46" textAnchor="end" fill="#71717A" fontSize="12">−₹420</text>

      {/* Connector arrow */}
      <path d="M190 74 V102" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" strokeDasharray="3 3" />
      <path d="M185 98 L190 103 L195 98" stroke="#A1A1AA" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Clean reconciled row */}
      <rect x="12" y="106" width="356" height="60" rx="12" fill="#151518" stroke="rgba(255,255,255,0.14)" />
      <circle cx="38" cy="136" r="14" fill="rgba(74,222,128,0.1)" stroke="rgba(74,222,128,0.22)" />
      <path d="M33 136 L36.5 139.5 L43.5 132.5" stroke="#4ADE80" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="64" y="131" fill="#F4F4F5" fontSize="13" fontWeight="500">Blue Tokai Coffee</text>
      <text x="64" y="149" fill="#A1A1AA" fontSize="11">Food &amp; Dining · Coffee &amp; Cafes</text>
      <rect x="242" y="126" width="46" height="20" rx="10" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.08)" />
      <text x="265" y="139.5" textAnchor="middle" fill="#D4D4D8" fontSize="10">Rule</text>
      <text x="352" y="140" textAnchor="end" fill="#F4F4F5" fontSize="13" fontWeight="500">−₹420</text>
    </svg>
  );
}

export function StepIconSvg({ step }) {
  if (step === 1) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className="h-9 w-9" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.09)" />
        <path d="M20 26 V14 M15 19 L20 14 L25 19" stroke="#E4E4E7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13 27 H27" stroke="#71717A" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (step === 2) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className="h-9 w-9" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.09)" />
        <path d="M13 15 H27 M13 20 H22 M13 25 H18" stroke="#E4E4E7" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="25.5" cy="24.5" r="3" fill="rgba(74,222,128,0.18)" stroke="#4ADE80" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" fill="none" className="h-9 w-9" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.09)" />
      <path d="M12 25 L17 20 L21.5 23 L28 15" stroke="#E4E4E7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="28" cy="15" r="2" fill="#4ADE80" />
    </svg>
  );
}
