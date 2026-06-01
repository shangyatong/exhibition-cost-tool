import { mockSupplierSearchAdapter } from "./mock-supplier-api";
import { SupplierSearchAdapter } from "./types";

export function createSupplierSearchAdapter(): SupplierSearchAdapter {
  return mockSupplierSearchAdapter;
}

