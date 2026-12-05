// Live TOTP codes from a secret or otpauth:// URI, with setup QR codes.

import type { ToolImplementation, ToolResult } from "../../core/types";
import {
  assertAlive, base32Decode, base32Encode, hotp, otpauthUri, parseOtpauth, qrDataUrl, qrSvg,
  secondsRemaining, totp,
} from "./helpers/totp";
import { randomValues } from "./helpers/random";
import { t } from "../../core/i18n";

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const o = (input.options ?? {}) as Record<string, unknown>;
  const raw = (input.text ?? "").trim();
  let secret = String(o.secret ?? "").trim();
  let issuer = String(o.issuer ?? "Example");
  let label = String(o.label ?? "user@example.com");
  let digits = Number(o.digits) || 6;
  let period = Number(o.period) || 30;
  let algorithm = String(o.algorithm ?? "SHA-1");
  let mode = "totp";
  let counter = Number(o.counter) || 0;

  if (raw.startsWith("otpauth://")) {
    const parsed = parseOtpauth(raw, input.locale);
    secret = parsed.secret;
    issuer = parsed.issuer;
    label = parsed.label;
    digits = parsed.digits;
    period = parsed.period;
    algorithm = parsed.algorithm;
    mode = parsed.type;
    counter = parsed.counter;
  }
  if (!secret) throw new Error(t("tool.totp.secretRequired", input.locale));
  // Validate early with a specific error.
  base32Decode(secret, input.locale);

  const code = await (mode === "hotp"
    ? hotp(secret, counter, { digits, algorithm, locale: input.locale })
    : totp(secret, { digits, period, algorithm, locale: input.locale }));
  assertAlive(ctx);
  const uri = otpauthUri({ type: mode as "totp" | "hotp", label, secret, issuer, algorithm: algorithm as "SHA-1", digits: digits as 6, period, counter });
  const qrPng = await qrDataUrl(uri);
  const qr = await qrSvg(uri);
  return {
    text: `Code: ${code}\nIssuer: ${issuer}\nAccount: ${label}\nPeriod: ${period}s\nRemaining: ${secondsRemaining(period)}s`,
    json: { code, mode, issuer, label, digits, period, algorithm, otpauth: uri, secretPreview: `${secret.slice(0, 4)}…` },
    preview: { kind: "image", mime: "image/png", data: qrPng, caption: "Setup QR" },
    files: [{ name: "totp-setup.svg", blob: new Blob([qr], { type: "image/svg+xml" }) }],
    metadata: { code, mode, digits, period, remaining: secondsRemaining(period) },
    notice: mode === "hotp" ? "HOTP is counter-based; the code changes only when the counter advances." : undefined,
  };
};

export function generateSecret(bytes = 20): string {
  return base32Encode(randomValues(bytes));
}
export default impl;
