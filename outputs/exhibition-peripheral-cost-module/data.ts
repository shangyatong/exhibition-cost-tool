import { MaterialDefinition } from "./types";

export const MATERIALS: MaterialDefinition[] = [
  { id: "pen", label: "定制圆珠笔", aliases: ["custom logo pen"], baseWeightKg: 0.018, baseVolumeCbm: 0.00003, bulky: false, fragile: false, preferredTransport: ["air", "express", "sea"], moqHint: 500 },
  { id: "scent-card", label: "香片 / 香薰卡", aliases: ["custom scented card"], baseWeightKg: 0.01, baseVolumeCbm: 0.00002, bulky: false, fragile: false, preferredTransport: ["air", "express", "sea"], moqHint: 500 },
  { id: "baseball-cap", label: "棒球帽", aliases: ["custom baseball cap"], baseWeightKg: 0.11, baseVolumeCbm: 0.0018, bulky: true, fragile: false, preferredTransport: ["sea", "air", "express"], moqHint: 300 },
  { id: "dad-cap", label: "鸭舌帽", aliases: ["custom dad cap"], baseWeightKg: 0.1, baseVolumeCbm: 0.0016, bulky: true, fragile: false, preferredTransport: ["sea", "air", "express"], moqHint: 300 },
  { id: "canvas-bag", label: "帆布袋", aliases: ["custom canvas bag"], baseWeightKg: 0.17, baseVolumeCbm: 0.0022, bulky: true, fragile: false, preferredTransport: ["sea", "air"], moqHint: 300 },
  { id: "woven-bag", label: "编织袋", aliases: ["custom woven bag"], baseWeightKg: 0.09, baseVolumeCbm: 0.0019, bulky: true, fragile: false, preferredTransport: ["sea", "air"], moqHint: 500 },
  { id: "keychain", label: "钥匙扣", aliases: ["custom keychain"], baseWeightKg: 0.028, baseVolumeCbm: 0.00005, bulky: false, fragile: false, preferredTransport: ["air", "express"], moqHint: 500 },
  { id: "tape-measure", label: "卷尺", aliases: ["custom tape measure"], baseWeightKg: 0.075, baseVolumeCbm: 0.00018, bulky: false, fragile: false, preferredTransport: ["air", "sea"], moqHint: 300 },
  { id: "mug", label: "马克杯", aliases: ["custom mug"], baseWeightKg: 0.42, baseVolumeCbm: 0.0012, bulky: true, fragile: true, preferredTransport: ["sea", "air"], moqHint: 200 },
  { id: "shell-jacket", label: "冲锋衣", aliases: ["custom shell jacket"], baseWeightKg: 0.78, baseVolumeCbm: 0.0038, bulky: true, fragile: false, preferredTransport: ["sea", "air"], moqHint: 100 },
  { id: "vest", label: "马甲", aliases: ["custom vest"], baseWeightKg: 0.32, baseVolumeCbm: 0.0026, bulky: true, fragile: false, preferredTransport: ["sea", "air"], moqHint: 100 },
  { id: "tshirt", label: "T恤", aliases: ["custom t-shirt"], baseWeightKg: 0.24, baseVolumeCbm: 0.0017, bulky: true, fragile: false, preferredTransport: ["sea", "air", "express"], moqHint: 100 },
  { id: "feather-flag", label: "刀旗", aliases: ["custom feather flag"], baseWeightKg: 1.9, baseVolumeCbm: 0.014, bulky: true, fragile: false, preferredTransport: ["sea", "air"], moqHint: 20 },
];

export function getMaterial(materialId: MaterialDefinition["id"]): MaterialDefinition {
  return MATERIALS.find((item) => item.id === materialId) ?? MATERIALS[0];
}

