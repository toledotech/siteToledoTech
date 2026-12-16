// Sem imports: também é executado pelo `node --test`.
export const whatsappNumber = "5562982678004";
export const whatsappDisplay = "(62) 98267-8004";

export const interests = ["ai", "automation", "systems", "consulting", "guidance"] as const;
export type Interest = (typeof interests)[number];

export const limits = { name: 80, company: 100, challenge: 800 } as const;

export type DiagnosisInput = {
  name: string;
  company: string;
  interest: string;
  challenge: string;
};

export type DiagnosisField = keyof DiagnosisInput;
export type DiagnosisError = "required" | "tooLong";

export type DiagnosisResult =
  | { ok: true; data: DiagnosisInput }
  | { ok: false; errors: Partial<Record<DiagnosisField, DiagnosisError>> };

const singleLine = (value: string) => value.replace(/[\p{Cc}\s]+/gu, " ").trim();

const multiLine = (value: string) =>
  value
    .replace(/\r\n?/g, "\n")
    .replace(/(?!\n)\p{Cc}/gu, "")
    .trim();

export function isInterest(value: string): value is Interest {
  return interests.some((interest) => interest === value);
}

export function validateDiagnosis(input: DiagnosisInput): DiagnosisResult {
  const data = {
    name: singleLine(input.name),
    company: singleLine(input.company),
    interest: input.interest,
    challenge: multiLine(input.challenge),
  };
  const errors: Partial<Record<DiagnosisField, DiagnosisError>> = {};

  for (const field of ["name", "company", "interest", "challenge"] as const) {
    if (field === "interest") {
      if (!isInterest(data.interest)) errors.interest = "required";
    } else if (!data[field]) {
      errors[field] = "required";
    } else if (data[field].length > limits[field]) {
      errors[field] = "tooLong";
    }
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, data };
}

export function buildDiagnosisMessage(data: DiagnosisInput, interestLabel: string, project?: string) {
  return [
    "Olá, ToledoTech! Quero solicitar um diagnóstico.",
    "",
    `Nome: ${data.name}`,
    `Empresa: ${data.company}`,
    `Interesse: ${interestLabel}`,
    ...(project ? [`Projeto: ${project}`] : []),
    `Desafio: ${data.challenge}`,
  ].join("\n");
}

export function buildWhatsAppUrl(message?: string) {
  const base = `https://wa.me/${whatsappNumber}`;

  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
