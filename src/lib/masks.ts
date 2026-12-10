export type MaskName =
  | "cnpj"
  | "cpf"
  | "phone"
  | "phoneSuporte"
  | "matricula"
  | "imei"
  | "iccid"
  | "email"
  | "imsi"
  | "ban"
  | "ramal";

type Mask = {
  format: (raw: string) => string;
  maxLength: number;
  inputMode: "numeric" | "tel" | "email" | "text";
  pattern?: string;
  title: string;
};

export const stripDigits = (s: string) => s.replace(/\D/g, "");
export const stripAlnumUpper = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, "");

const digits = (s: string, max: number) => stripDigits(s).slice(0, max);

/** CNPJ alfanumérico (12 caracteres [0-9A-Z] + 2 dígitos verificadores). */
export function formatCnpj(raw: string): string {
  const clean = stripAlnumUpper(raw);
  const head = clean.slice(0, 12);
  const tail = clean.slice(12).replace(/\D/g, "").slice(0, 2);
  const v = head + tail;
  let out = v.slice(0, 2);
  if (v.length > 2) out += "." + v.slice(2, 5);
  if (v.length > 5) out += "." + v.slice(5, 8);
  if (v.length > 8) out += "/" + v.slice(8, 12);
  if (v.length > 12) out += "-" + v.slice(12, 14);
  return out;
}

export function normalizeCnpj(raw: string): string {
  const clean = stripAlnumUpper(raw);
  return clean.slice(0, 12) + clean.slice(12).replace(/\D/g, "").slice(0, 2);
}

export function formatCpf(raw: string): string {
  return digits(raw, 11)
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

export function formatPhone(raw: string, allowEightDigits = false): string {
  const d = digits(raw, 11);
  if (d.length === 0) return "";
  if (d.startsWith("0800") || d.startsWith("0300")) {
    return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 11)].filter(Boolean).join(" ");
  }
  // 4003-0000 / 3003-0000 (8 dígitos sem DDD) para telefone de suporte
  if (allowEightDigits && (d.startsWith("400") || d.startsWith("300")) && d.length <= 8) {
    if (d.length > 4) return `${d.slice(0, 4)}-${d.slice(4)}`;
    return d;
  }
  if (d.length <= 2) return `(${d}`;
  const area = d.slice(0, 2);
  const rest = d.slice(2);
  if (rest.length > 8) return `(${area}) ${rest.slice(0, 5)}-${rest.slice(5)}`;
  if (rest.length > 4) return `(${area}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
  return `(${area}) ${rest}`;
}

export function formatIccid(raw: string): string {
  return (digits(raw, 22).match(/\d{1,4}/g) ?? []).join(" ");
}

export const masks: Record<MaskName, Mask> = {
  cnpj: {
    format: formatCnpj,
    maxLength: 18,
    inputMode: "text",
    pattern: "[A-Z0-9]{2}\\.[A-Z0-9]{3}\\.[A-Z0-9]{3}/[A-Z0-9]{4}-\\d{2}",
    title: "CNPJ alfanumérico (12 letras maiúsculas/dígitos + 2 dígitos verificadores)",
  },
  cpf: {
    format: formatCpf,
    maxLength: 14,
    inputMode: "numeric",
    pattern: "\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}",
    title: "CPF no formato 000.000.000-00",
  },
  phone: {
    format: (raw) => formatPhone(raw, false),
    maxLength: 15,
    inputMode: "tel",
    pattern: "\\(\\d{2}\\) \\d{4,5}-\\d{4}|0[38]00 \\d{3} \\d{4}",
    title: "Telefone com DDD: (00) 0000-0000 ou (00) 90000-0000",
  },
  phoneSuporte: {
    format: (raw) => formatPhone(raw, true),
    maxLength: 15,
    inputMode: "tel",
    pattern: "\\(\\d{2}\\) \\d{4,5}-\\d{4}|0[38]00 \\d{3} \\d{4}|\\d{4}-\\d{4}",
    title: "Telefone de suporte: 8 dígitos (4003-0000), 0800 ou 10-11 dígitos com DDD",
  },
  matricula: {
    format: (raw) => raw.replace(/[^A-Za-z0-9./_-]/g, "").slice(0, 20),
    maxLength: 20,
    inputMode: "text",
    pattern: "[A-Za-z0-9./_-]{1,20}",
    title: "Matrícula alfanumérica (até 20 caracteres; aceita '.', '_', '-' e '/')",
  },
  imei: {
    format: (raw) => digits(raw, 15),
    maxLength: 15,
    inputMode: "numeric",
    pattern: "\\d{15}",
    title: "IMEI com exatamente 15 dígitos numéricos",
  },
  iccid: {
    // 18 a 22 dígitos agrupados de 4 em 4
    format: formatIccid,
    maxLength: 27,
    inputMode: "numeric",
    pattern: "(\\d{4} ){4}\\d{2,4}( \\d{1,2})?",
    title: "ICCID entre 18 e 22 dígitos numéricos",
  },
  email: {
    format: (raw) => raw.replace(/\s/g, "").toLowerCase(),
    maxLength: 100,
    inputMode: "email",
    title: "Endereço de e-mail válido",
  },
  imsi: {
    format: (raw) => digits(raw, 15),
    maxLength: 15,
    inputMode: "numeric",
    pattern: "\\d{14,15}",
    title: "IMSI com 14 ou 15 dígitos numéricos",
  },
  ban: {
    format: (raw) => raw.replace(/[^A-Za-z0-9./-]/g, "").slice(0, 30),
    maxLength: 30,
    inputMode: "text",
    pattern: "[A-Za-z0-9./-]{1,30}",
    title: "BAN com letras, números e '.', '/' ou '-' (até 30 caracteres)",
  },
  ramal: {
    format: (raw) => digits(raw, 11),
    maxLength: 11,
    inputMode: "numeric",
    pattern: "\\d{3,11}",
    title: "Número do ramal entre 3 e 11 dígitos numéricos",
  },
};
