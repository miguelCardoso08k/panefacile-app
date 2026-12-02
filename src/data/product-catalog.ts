import type { Product } from "./mock-store";

export const productCategories = [
  "Pães",
  "Salgados",
  "Doces",
  "Bolos",
  "Outros",
] as const;
export const productUnits = ["Unidade", "KG", "Pacote", "Caixa"];
export const productCategory = (product: Product) =>
  product.category ??
  (/pão|bisnaga|baguete/i.test(product.name) ? "Pães" : "Outros");
export const productCode = (product: Product) =>
  product.code ?? product.id.toUpperCase();
export const searchText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
