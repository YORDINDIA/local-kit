import { useEffect, useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { Camera, Check, Copy, Download, QrCode, ScanLine, Sparkles, Square, Upload, X } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { renderQr, vcardPayload, wifiPayload } from "./helpers/qr";
import { t as coreT } from "../../core/i18n";

type ContentTab = "link" | "text" | "wifi" | "email" | "phone" | "sms" | "vcard" | "location" | "url";

const TABS: Array<{ id: ContentTab; label: string }> = [
  { id: "link", label: "Link" },
  { id: "text", label: "Text" },
  { id: "wifi", label: "Wi-Fi" },
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "sms", label: "SMS" },
  { id: "vcard", label: "vCard" },
  { id: "location", label: "Location" },
  { id: "url", label: "URL" },
];

function initialTab(specId: string, kind?: unknown): ContentTab {
  if (specId === "wifi-qr" || kind === "wifi-qr") return "wifi";
  if (specId === "vcard-qr" || kind === "vcard-qr") return "vcard";
  return "link";
}

function saveText(text: string, name: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
}

function QrGeneratorSurface({ spec, input, result, status, error, setInput, run, cancel, copy, t: translate }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const isScanner = spec.id === "qr-scanner" || spec.preset?.kind === "qr-scanner";
  const scannedCodes = ((result?.json as { codes?: string[] } | undefined)?.codes) ?? [];
  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<ContentTab>(() => initialTab(spec.id, spec.preset?.kind));
  const [linkVal, setLinkVal] = useState("https://toolkit.love");
  const [textVal, setTextVal] = useState("Hello from local.kit");
  const [ssid, setSsid] = useState("Studio-WiFi");
  const [wifiPass, setWifiPass] = useState("");
  const [encryption, setEncryption] = useState("WPA");
  const [hiddenWifi, setHiddenWifi] = useState(false);

  const [emailTo, setEmailTo] = useState("hello@example.com");
  const [emailSubject, setEmailSubject] = useState("Quick hello");
  const [emailBody, setEmailBody] = useState("");
  const [phone, setPhone] = useState("+15551234567");
  const [smsBody, setSmsBody] = useState("On my way!");
  const [lat, setLat] = useState("37.7749");
  const [lng, setLng] = useState("-122.4194");

  const [vName, setVName] = useState("Alex Rivera");
  const [vOrg, setVOrg] = useState("Studio Local");
  const [vTitle, setVTitle] = useState("Designer");
  const [vPhone, setVPhone] = useState("+1 555 0142");
  const [vEmail, setVEmail] = useState("alex@example.com");
  const [vUrl, setVUrl] = useState("https://example.com");
  const [vAddress, setVAddress] = useState("100 Market St");

  const [ec, setEc] = useState<"L" | "M" | "Q" | "H">("M");
  const [size, setSize] = useState(512);
  const [darkColor, setDarkColor] = useState("#1d1c1a");
  const [lightColor, setLightColor] = useState("#ffffff");
  const [liveSvg, setLiveSvg] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTab(initialTab(spec.id, spec.preset?.kind));
  }, [spec.id, spec.preset?.kind]);

  const payload = useMemo(() => {
    switch (tab) {
      case "link":
      case "url":
        return linkVal.trim();
      case "text":
        return textVal;
      case "wifi":
        return wifiPayload(ssid, wifiPass, encryption, hiddenWifi);
      case "email": {
        const params = new URLSearchParams();
        if (emailSubject) params.set("subject", emailSubject);
        if (emailBody) params.set("body", emailBody);
        const q = params.toString();
        return `mailto:${emailTo.trim()}${q ? `?${q}` : ""}`;
      }
      case "phone":
        return `tel:${phone.trim()}`;
      case "sms":
        return `smsto:${phone.trim()}:${smsBody}`;
      case "vcard":
        return vcardPayload({
          name: vName,
          organization: vOrg,
          title: vTitle,
          phone: vPhone,
          email: vEmail,
          url: vUrl,
          address: vAddress,
        });
      case "location":
        return `geo:${lat.trim()},${lng.trim()}`;
    }
  }, [tab, linkVal, textVal, ssid, wifiPass, encryption, hiddenWifi, emailTo, emailSubject, emailBody, phone, smsBody, vName, vOrg, vTitle, vPhone, vEmail, vUrl, vAddress, lat, lng]);

  // Keep ToolWorkspace input synchronized for keyboard Cmd+Enter / Generate button.
  useEffect(() => {
    if (isScanner) return;
    setInput({
      text: payload,
      options: {
        ...(input.options ?? {}),
        kind: spec.preset?.kind,
        mode: tab === "wifi" ? "wifi" : tab === "vcard" ? "vcard" : "text",
        text: payload,
        ssid,
        password: wifiPass,
        encryption,
        hidden: hiddenWifi,
        name: vName,
        organization: vOrg,
        title: vTitle,
        phone: vPhone,
        email: vEmail,
        url: vUrl,
        address: vAddress,
        size,
        errorCorrection: ec,
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, ec, size, tab, isScanner]);

  // Live instant SVG preview
  useEffect(() => {
    if (isScanner) return;
    let active = true;
    if (!payload) {
      setLiveSvg("");
      return;
    }
    void renderQr({ text: payload, format: "svg", errorCorrection: ec, margin: 2, dark: darkColor, light: lightColor }).then((out) => {
      if (active) setLiveSvg(DOMPurify.sanitize(out.text ?? "", { USE_PROFILES: { svg: true } }));
    }).catch(() => {
      if (active) setLiveSvg("");
    });
    return () => { active = false; };
  }, [isScanner, payload, ec, darkColor, lightColor]);

  const triggerDownload = async (fmt: "svg" | "png") => {
    if (!payload) return;
    const out = await renderQr({ text: payload, format: fmt, size, errorCorrection: ec, dark: darkColor, light: lightColor });
    const url = URL.createObjectURL(out.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spec.id}.${fmt}`;
    document.body.append(a);
    a.click();
    window.setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  };

  const handleCopy = (val: string) => {
    if (!val) return;
    copy(val);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const scanFile = input.files?.[0];
  const scanUrl = useMemo(() => (scanFile ? URL.createObjectURL(scanFile) : ""), [scanFile]);
  useEffect(() => () => { if (scanUrl) URL.revokeObjectURL(scanUrl); }, [scanUrl]);

  const loadSampleQrForScan = async () => {
    const out = await renderQr({ text: "https://toolkit.love — private browser tools", format: "png", size: 420, errorCorrection: "M" });
    const sample = new File([out.blob], "sample-qr.png", { type: "image/png" });
    setInput({ files: [sample] });
  };

  if (isScanner) {
    return (
      <section className="feature-surface qr-scanner" aria-label="QR code scanner">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Choose QR image"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setInput({ files: [f] });
            e.target.value = "";
          }}
        />
        <div className="generic-surface">
          <div className="pane pane--input">
            <div className="pane__head">
              <div>
                <span className="micro">Scanner</span>
                <strong>Read QR from image or camera</strong>
              </div>
              <span className="chip">{scanFile ? "Image ready" : "Camera / File"}</span>
            </div>

            <div
              className="dropzone card"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files[0];
                if (f) setInput({ files: [f] });
              }}
            >
              {scanUrl ? (
                <img src={scanUrl} alt="QR image to scan" style={{ maxHeight: 200, borderRadius: 8 }} />
              ) : (
                <ScanLine size={24} />
              )}
              <strong>{scanFile ? scanFile.name : t("tool.qr.dropScanImage")}</strong>
              <span className="muted">Or leave empty and scan directly with your device camera.</span>
              <div className="dropzone__actions">
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => fileRef.current?.click()}>
                  <Upload size={14} /> Choose image
                </button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => void loadSampleQrForScan()}>
                  <Sparkles size={14} /> Sample QR
                </button>
                {scanFile && (
                  <button type="button" className="btn btn--quiet btn--sm" onClick={() => setInput({ files: [] })}>
                    <X size={14} /> Clear
                  </button>
                )}
              </div>
            </div>

            <div className="pane__actions">
              {status === "running" ? (
                <button type="button" className="btn btn--quiet" onClick={cancel}>
                  <Square size={14} /> Cancel
                </button>
              ) : (
                <button type="button" className="btn btn--primary" onClick={run}>
                  {scanFile ? <ScanLine size={15} /> : <Camera size={15} />} {scanFile ? t("tool.qr.scanNow") : t("tool.qr.scanCamera")}
                </button>
              )}
            </div>
          </div>

          <div className="pane pane--output" aria-live="polite">
            <div className="pane__head">
              <div>
                <span className="micro">Decoded output</span>
                <strong>{result?.text ? t("tool.qr.payload") : t("tool.qr.waitingScan")}</strong>
              </div>
            </div>

            {error ? (
              <div className="output-error card">
                <strong>Scan error</strong>
                <p className="muted">{error}</p>
              </div>
            ) : result ? (
              <>
                <div className="output-actions">
                  <button type="button" className="btn btn--quiet btn--sm" onClick={() => handleCopy(result.text ?? "")}>
                    {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t("tool.copied") : t("tool.qr.copyPayload")}
                  </button>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={!scannedCodes.length}
                    onClick={() => saveText(scannedCodes.join("\n") + "\n", "qr-scanner.txt")}
                  >
                    <Download size={14} /> Download text
                  </button>
                </div>
                {result.notice && <p className="output-notice">{result.notice}</p>}
                <pre className="preview preview--text">{result.text}</pre>
              </>
            ) : (
              <div className="pane__placeholder">
                <span className="empty-glyph"><QrCode size={20} /></span>
                <strong>Ready to decode</strong>
                <p className="muted">Upload a QR image or click Scan with camera to decode locally.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="feature-surface qr-generator" data-qa="feature-qr" aria-label="QR code generator studio">
      <div className="generic-surface">
        <div className="pane pane--input">
          <div className="pane__head">
            <div>
              <span className="micro">Content</span>
              <strong>{spec.name}</strong>
            </div>
            <span className="chip tnum">{payload.length} chars</span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }} role="tablist" aria-label="QR content type">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`chip${tab === item.id ? " is-active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            {(tab === "link" || tab === "url") && (
              <label className="option-field">
                <span className="option-label">URL / Link</span>
                <input type="url" className="field" value={linkVal} placeholder="https://example.com" onChange={(e) => setLinkVal(e.target.value)} />
              </label>
            )}

            {tab === "text" && (
              <label className="option-field">
                <span className="option-label">Plain text</span>
                <textarea className="field" rows={4} value={textVal} onChange={(e) => setTextVal(e.target.value)} />
              </label>
            )}

            {tab === "wifi" && (
              <div style={{ display: "grid", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">Network name (SSID)</span>
                  <input type="text" className="field" value={ssid} onChange={(e) => setSsid(e.target.value)} />
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 130px", gap: 10 }}>
                  <label className="option-field">
                    <span className="option-label">Password</span>
                    <input type="password" className="field" value={wifiPass} placeholder="Optional if open" autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={(e) => setWifiPass(e.target.value)} />
                  </label>
                  <label className="option-field">
                    <span className="option-label">Security</span>
                    <select className="field" value={encryption} onChange={(e) => setEncryption(e.target.value)}>
                      <option value="WPA">WPA/WPA2</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">Open</option>
                    </select>
                  </label>
                </div>
                <label className="check">
                  <input type="checkbox" checked={hiddenWifi} onChange={(e) => setHiddenWifi(e.target.checked)} />
                  <span>Hidden SSID</span>
                </label>
              </div>
            )}

            {tab === "email" && (
              <div style={{ display: "grid", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">Recipient email</span>
                  <input type="email" className="field" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Subject</span>
                  <input type="text" className="field" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Body</span>
                  <textarea className="field" rows={2} style={{ minHeight: 72 }} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} />
                </label>
              </div>
            )}

            {tab === "phone" && (
              <label className="option-field">
                <span className="option-label">Phone number</span>
                <input type="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </label>
            )}

            {tab === "sms" && (
              <div style={{ display: "grid", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">Phone number</span>
                  <input type="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Message</span>
                  <input type="text" className="field" value={smsBody} onChange={(e) => setSmsBody(e.target.value)} />
                </label>
              </div>
            )}

            {tab === "vcard" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">Full name</span>
                  <input type="text" className="field" value={vName} onChange={(e) => setVName(e.target.value)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Organization</span>
                  <input type="text" className="field" value={vOrg} onChange={(e) => setVOrg(e.target.value)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Title</span>
                  <input type="text" className="field" value={vTitle} onChange={(e) => setVTitle(e.target.value)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Phone</span>
                  <input type="tel" className="field" value={vPhone} onChange={(e) => setVPhone(e.target.value)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Email</span>
                  <input type="email" className="field" value={vEmail} onChange={(e) => setVEmail(e.target.value)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Website</span>
                  <input type="url" className="field" value={vUrl} onChange={(e) => setVUrl(e.target.value)} />
                </label>
                <label className="option-field" style={{ gridColumn: "1 / -1" }}>
                  <span className="option-label">Address</span>
                  <input type="text" className="field" value={vAddress} onChange={(e) => setVAddress(e.target.value)} />
                </label>
              </div>
            )}

            {tab === "location" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label className="option-field">
                  <span className="option-label">Latitude</span>
                  <input type="text" className="field tnum" value={lat} onChange={(e) => setLat(e.target.value)} />
                </label>
                <label className="option-field">
                  <span className="option-label">Longitude</span>
                  <input type="text" className="field tnum" value={lng} onChange={(e) => setLng(e.target.value)} />
                </label>
              </div>
            )}

            {/* Style & Error Correction */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, paddingTop: 6, borderTop: "1px solid var(--rule)" }}>
              <label className="option-field">
                <span className="option-label">Error correction</span>
                <select className="field" value={ec} onChange={(e) => setEc(e.target.value as "L" | "M" | "Q" | "H")}>
                  <option value="L">L (7%)</option>
                  <option value="M">M (15%)</option>
                  <option value="Q">Q (25%)</option>
                  <option value="H">H (30%)</option>
                </select>
              </label>

              <label className="option-field">
                <span className="option-label" style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>PNG size</span>
                  <span className="micro tnum">{size} px</span>
                </span>
                <input type="range" min={128} max={1024} step={32} value={size} onChange={(e) => setSize(Number(e.target.value))} />
              </label>

              <label className="option-field">
                <span className="option-label">Foreground</span>
                <div className="option-color">
                  <input type="color" value={darkColor} onChange={(e) => setDarkColor(e.target.value)} />
                  <span className="micro">{darkColor}</span>
                </div>
              </label>

              <label className="option-field">
                <span className="option-label">Background</span>
                <div className="option-color">
                  <input type="color" value={lightColor} onChange={(e) => setLightColor(e.target.value)} />
                  <span className="micro">{lightColor}</span>
                </div>
              </label>
            </div>
          </div>

          <div className="pane__actions">
            <button type="button" className="btn btn--primary" disabled={!payload || status === "running"} onClick={run}>
              <QrCode size={15} /> Generate
            </button>
          </div>
        </div>

        <div className="pane pane--output" aria-live="polite">
          <div className="pane__head">
            <div>
              <span className="micro">Live QR preview</span>
              <strong>{payload ? t("tool.qr.scannableVector") : t("tool.qr.enterContent")}</strong>
            </div>
            <span className="micro">EC: {ec}</span>
          </div>

          {error && (
            <div className="output-error card">
              <strong>QR error</strong>
              <p className="muted">{error}</p>
            </div>
          )}

          <div className="output-actions">
            <button type="button" className="btn btn--quiet btn--sm" disabled={!payload} onClick={() => handleCopy(payload)}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t("tool.copied") : t("tool.qr.copyPayload")}
            </button>
            <button type="button" className="btn btn--quiet btn--sm" disabled={!payload} onClick={() => void triggerDownload("svg")}>
              <Download size={14} /> SVG
            </button>
            <button type="button" className="btn btn--primary btn--sm" disabled={!payload} onClick={() => void triggerDownload("png")}>
              <Download size={14} /> PNG ({size}px)
            </button>
          </div>

          <div className="feature-surface__stage" style={{ minHeight: 280, padding: 24 }}>
            {liveSvg ? (
              <div
                style={{ width: 240, height: 240, background: lightColor, padding: 10, borderRadius: 12, boxShadow: "var(--shadow-2)" }}
                dangerouslySetInnerHTML={{ __html: liveSvg }}
              />
            ) : (
              <p className="muted">Enter content to preview the QR code.</p>
            )}
          </div>

          <pre className="preview preview--text" style={{ maxHeight: 110, marginTop: 12 }}>
            {payload || "No payload"}
          </pre>
        </div>
      </div>
    </section>
  );
}

(QrGeneratorSurface as FeatureSurface).managesOptions = true;
export default QrGeneratorSurface;
