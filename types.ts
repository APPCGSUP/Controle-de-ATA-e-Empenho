export enum UnitType {
  PCT = 'PCT',
  CX = 'CX',
  UND = 'UND',
  KG = 'KG',
  L = 'L',
  M = 'M',
  UN = 'UN'
}

export interface ProductItem {
  id: string;
  code: number;
  description: string;
  category?: string; // New field for filtering
  unit: UnitType;
  unitPrice: number;
  totalQuantity: number; // Quantidade total na Ata
}

export interface Ata {
  id: string;
  number: string; // e.g., "ARP Nº24-2025"
  processNumber: string;
  supplier: string; // e.g., "PH&B COMERCIO..."
  signedDate: string;
  validityDate: string; // TÉRMINO DA VIGÊNCIA
  items: ProductItem[];
  active: boolean;
}

// Item dentro de um empenho (refere-se a um item da Ata)
export interface EmpenhoItem {
  productCode: number;
  quantity: number;
  unitPrice: number; // Copied from Ata for historical accuracy
}

export interface Empenho {
  id: string;
  ataId: string;
  number: string; // e.g., "2025NE0001"
  date: string;
  items: EmpenhoItem[];
}

// Item na Nota Fiscal (abate do Empenho)
export interface NotaFiscalItem {
  productCode: number;
  quantity: number;
  value: number; // Valor Unitário na NF
}

export interface NotaFiscal {
  id: string;
  empenhoId: string;
  number: string; // e.g., "11"
  accessKey?: string; // Chave de acesso da NFe
  issueDate: string;
  items: NotaFiscalItem[];
  totalValue: number;
}

export interface DashboardStats {
  totalContracts: number;
  expiringIn30: number;
  expiring30to60: number;
  expiring60to90: number;
  expiring90to180: number;
  expiringAfter180: number;
}

// New Types for Product Control View
export interface ProductHistory {
  product: ProductItem;
  ataNumber: string;
  totalAtaQty: number;
  totalEmpenhado: number;
  saldoAta: number;
  totalExecutado: number;
  movements: {
    empenhoId: string;
    empenhoNumber: string;
    date: string;
    quantity: number;
    unitPrice: number;
    executedQty: number;
    balance: number;
    nfs: {
      id: string;
      number: string;
      date: string;
      quantity: number;
      value: number;
    }[];
  }[];
}