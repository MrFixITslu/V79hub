import { QRCodeSVG } from "qrcode.react";

// Render locally; never submit the enrolment URI to a remote QR service.
export function MfaSetupQr({ uri, setupKey }: { uri: string; setupKey: string }) {
  if (!uri || !setupKey) return null;
  let scanUri: string;
  try {
    const url = new URL(uri);
    if (url.protocol !== "otpauth:" || url.hostname !== "totp" ||
        url.searchParams.getAll("secret").length !== 1 ||
        url.searchParams.get("secret") !== setupKey) return null;
    const issuer = url.searchParams.get("issuer");
    const label = decodeURIComponent(url.pathname.slice(1));
    if (!issuer || !label.startsWith(issuer + ":") ||
        !/^[A-Z2-7]+$/.test(setupKey) ||
        (url.searchParams.get("algorithm") || "SHA1") !== "SHA1" ||
        (url.searchParams.get("digits") || "6") !== "6" ||
        (url.searchParams.get("period") || "30") !== "30") return null;
    const account = label.slice(issuer.length + 1);
    if (!account) return null;
    // Standard key URI, literal label separator and percent-encoded spaces.
    scanUri = "otpauth://totp/" + encodeURIComponent(issuer) + ":" +
      encodeURIComponent(account) + "?secret=" + encodeURIComponent(setupKey) +
      "&issuer=" + encodeURIComponent(issuer) + "&algorithm=SHA1&digits=6&period=30";
  } catch { return null; }
  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <p className="text-xs font-semibold text-slate-200">Open your authenticator app, then tap Add account → Scan QR code</p>
      <div className="rounded-xl" style={{ background: "#fff", padding: 8, width: "100%", maxWidth: 336, boxSizing: "border-box" }}>
        <QRCodeSVG value={scanUri} size={320} level="M" boostLevel={false} marginSize={4}
          bgColor="#ffffff" fgColor="#000000" title="Authenticator enrolment QR code"
          style={{ display: "block", width: "100%", height: "auto", aspectRatio: "1 / 1" }} />
      </div>
      <p className="text-center text-[11px] leading-5 text-slate-400">Use the scanner inside Google Authenticator, Microsoft Authenticator (Other account), or another TOTP app, not the ordinary phone camera. Keep the QR private. Enter the six-digit code below after scanning, or use the manual key.</p>
    </div>
  );
}
