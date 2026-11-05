export type MaskName = "cnpj" | "cpf" | "phone" | "matricula" | "imei" | "iccid" | "email" | "imsi";

type Mask = {
  format: (raw: string) => string;
  maxLength: number;
  inputMode: "numeric" | "tel" | "email";
  pattern?: string;
  title: string;
};

const digits = (s: string, max: number) => s.replace(/\D/g, "").slice(0, max);

function phone(raw: string) {
  const d = digits(raw, 11);
  // 0800 000 0000
  if (d.startsWith("0800")) {
    return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 11)].filter(Boolean).join(" ");
  }
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const area = d.slice(0, 2);
  const rest = d.slice(2);
  if (rest.length > 8) return `(${area}) ${rest.slice(0, 5)}-${rest.slice(5)}`;
  if (rest.length > 4) return `(${area}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
  return `(${area}) ${rest}`;
}

export const masks: Record<MaskName, Mask> = {
  cnpj: {
    format: (raw) => {
      const d = digits(raw, 14);
      return d
        .replace(/^(\d{2})(\d)/, "$1.$2")
        .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
        .replace(/\.(\d{3})(\d)/, ".$1/$2")
        .replace(/(\d{4})(\d)/, "$1-$2");
    },
    maxLength: 18,
    inputMode: "numeric",
    pattern: "\\d{2}\\.\\d{3}\\.\\d{3}/\\d{4}-\\d{2}",
    title: "CNPJ no formato 00.000.000/0000-00",
  },
  cpf: {
    format: (raw) =>
      digits(raw, 11)
        .replace(/^(\d{3})(\d)/, "$1.$2")
        .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
        .replace(/\.(\d{3})(\d)/, ".$1-$2"),
    maxLength: 14,
    inputMode: "numeric",
    pattern: "\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}",
    title: "CPF no formato 000.000.000-00",
  },
  phone: {
    format: phone,
    maxLength: 15,
    inputMode: "tel",
    pattern: "\\(\\d{2}\\) \\d{4,5}-\\d{4}|0800 \\d{3} \\d{4}",
    title: "Telefone no formato (00) 0000-0000, (00) 90000-0000 ou 0800 000 0000",
  },
  matricula: {
    format: (raw) => digits(raw, 10),
    maxLength: 10,
    inputMode: "numeric",
    pattern: "\\d{1,10}",
    title: "Somente números (até 10 dígitos)",
  },
  imei: {
    format: (raw) => digits(raw, 15),
    maxLength: 15,
    inputMode: "numeric",
    pattern: "\\d{15}",
    title: "IMEI com 15 dígitos",
  },
  iccid: {
    // 19 a 20 dígitos, agrupados de 4 em 4: 8955 1010 2300 4567 8901
    format: (raw) => (digits(raw, 20).match(/\d{1,4}/g) ?? []).join(" "),
    maxLength: 24,
    inputMode: "numeric",
    pattern: "(\\d{4} ){4}\\d{3,4}",
    title: "ICCID com 19 ou 20 dígitos",
  },
  email: {
    format: (raw) => raw.replace(/\s/g, "").toLowerCase(),
    maxLength: 254,
    inputMode: "email",
    title: "Endereço de e-mail válido",
  },
  imsi: {
    format: (raw) => digits(raw, 15),
    maxLength: 15,
    inputMode: "numeric",
    pattern: "\\d{14,15}",
    title: "IMSI com 14 ou 15 dígitos",
  },
};
