import type { ReactNode } from "react";

function Status() {
  return (
    <div className="status" aria-hidden="true">
      <span>10:42</span>
      <svg viewBox="0 0 62 14">
        <rect x="0" y="9" width="3" height="5" rx="1" />
        <rect x="4.6" y="6.4" width="3" height="7.6" rx="1" />
        <rect x="9.2" y="3.4" width="3" height="10.6" rx="1" />
        <rect x="13.8" y="0" width="3" height="14" rx="1" />
        <path d="M28.5 2.2c2.9 0 5.5 1.1 7.4 3l1.3-1.4A12.4 12.4 0 0 0 28.5 .2c-3.4 0-6.5 1.4-8.7 3.6l1.3 1.4a10.5 10.5 0 0 1 7.4-3zm0 4.5c1.7 0 3.2.7 4.3 1.8l1.3-1.4a8 8 0 0 0-11.2 0l1.3 1.4a6 6 0 0 1 4.3-1.8zm0 4.4c-.9 0-1.6.3-2.2.9l2.2 2.2 2.2-2.2c-.6-.6-1.3-.9-2.2-.9z" />
        <rect
          x="40.6"
          y=".6"
          width="18"
          height="12.8"
          rx="3.6"
          fill="none"
          stroke="currentColor"
          strokeOpacity=".45"
          strokeWidth="1.2"
        />
        <rect x="42.5" y="2.5" width="12" height="9" rx="2" />
        <path
          d="M60 4.7v4.6c1-.3 1.7-1.2 1.7-2.3S61 5 60 4.7z"
          fillOpacity=".5"
        />
      </svg>
    </div>
  );
}

type PhoneFrameProps = {
  readonly variant: "phone" | "chat-phone";
  readonly children: ReactNode;
};

export function PhoneFrame({ variant, children }: PhoneFrameProps) {
  return (
    <div className={`device-frame ${variant}`}>
      <i />
      <i />
      <i />
      <i />
      <div className="glass">
        <div className="island" />
        <Status />
        {children}
      </div>
    </div>
  );
}
