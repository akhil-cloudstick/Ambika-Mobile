export type KycKind = "PAN" | "Aadhaar";

export type KycOutcome = { text: string; tone: "green" | "red" } | null;
