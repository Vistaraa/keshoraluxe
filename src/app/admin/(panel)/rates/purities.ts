import type { Metal, Purity } from "@prisma/client";

export const PURITIES: { purity: Purity; metal: Metal; label: string }[] = [
  { purity: "K24", metal: "GOLD", label: "Gold 24K (999)" },
  { purity: "K22", metal: "GOLD", label: "Gold 22K (916)" },
  { purity: "K18", metal: "GOLD", label: "Gold 18K (750)" },
  { purity: "K14", metal: "GOLD", label: "Gold 14K (585)" },
  { purity: "SILVER_999", metal: "SILVER", label: "Silver 999" },
  { purity: "SILVER_925", metal: "SILVER", label: "Silver 925" },
  { purity: "PT_950", metal: "PLATINUM", label: "Platinum 950" },
];
