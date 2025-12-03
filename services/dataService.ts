import { Ata, Empenho, NotaFiscal, UnitType, ProductHistory } from '../types';

// Initial Data based on the PDF provided
const initialAtas: Ata[] = [
  {
    id: '1',
    number: 'ARP Nº24-2025',
    processNumber: '8527842-25.2025.8.06.0000',
    supplier: 'PH&B COMERCIO E SERVIÇOS LTDA',
    signedDate: '2024-11-04',
    validityDate: '2025-11-04',
    active: true,
    items: [
      {
        id: 'p1',
        code: 3,
        description: 'CAFÉ',
        category: 'ALIMENTOS',
        unit: UnitType.PCT,
        unitPrice: 19.18,
        totalQuantity: 7000
      },
      {
        id: 'p2',
        code: 2,
        description: 'ADOÇANTE EM PÓ',
        category: 'ALIMENTOS',
        unit: UnitType.CX,
        unitPrice: 13.90,
        totalQuantity: 200
      }
    ]
  }
];

const initialEmpenhos: Empenho[] = [
  {
    id: 'e1',
    ataId: '1',
    number: '2025NE001', 
    date: '2024-11-04',
    items: [
      { productCode: 3, quantity: 4900, unitPrice: 19.18 }, 
      { productCode: 2, quantity: 200, unitPrice: 13.90 }
    ]
  },
  {
    id: 'e2',
    ataId: '1',
    number: '2025NE002',
    date: '2024-11-05',
    items: [
      { productCode: 3, quantity: 2100, unitPrice: 19.18 }
    ]
  }
];

const initialNfs: NotaFiscal[] = [
  {
    id: 'n1',
    empenhoId: 'e1',
    number: '11',
    issueDate: '2025-04-11',
    totalValue: 60.00, 
    items: [
      { productCode: 3, quantity: 20, value: 3.00 } 
    ]
  }
];

// Simple in-memory storage with listeners for reactivity
let atas = [...initialAtas];
let empenhos = [...initialEmpenhos];
let nfs = [...initialNfs];
const listeners: (() => void)[] = [];

const notifyListeners = () => {
  listeners.forEach(l => l());
};

export const DataService = {
  subscribe: (listener: () => void) => {
    listeners.push(listener);
    return () => {
      const index = listeners.indexOf(listener);
      if (index > -1) listeners.splice(index, 1);
    };
  },

  getAtas: () => [...atas],
  getEmpenhos: () => [...empenhos],
  getNfs: () => [...nfs],

  addAta: (ata: Ata) => { 
    atas = [...atas, ata]; 
    notifyListeners();
  },
  
  addEmpenho: (empenho: Empenho) => { 
    empenhos = [...empenhos, empenho]; 
    notifyListeners();
  },
  
  addNf: (nf: NotaFiscal) => { 
    nfs = [...nfs, nf]; 
    notifyListeners();
  },

  // NEW: Remove entire NF with safe array filtering
  removeNf: (id: string) => {
    nfs = nfs.filter(n => n.id !== id);
    notifyListeners();
  },

  // NEW: Remove specific item from NF with deep cloning
  removeNfItem: (nfId: string, productCode: number) => {
    const nfIndex = nfs.findIndex(n => n.id === nfId);
    if (nfIndex === -1) return;

    // Create a copy of the NF and its items to avoid reference issues
    const nf = { ...nfs[nfIndex] };
    const newItems = nf.items.filter(i => i.productCode !== productCode);
    
    // If no items left, remove the NF entirely
    if (newItems.length === 0) {
        nfs = nfs.filter(n => n.id !== nfId);
    } else {
        // Recalculate total value
        const newTotal = newItems.reduce((acc, curr) => acc + (curr.quantity * curr.value), 0);
        const updatedNf = { ...nf, items: newItems, totalValue: newTotal };
        
        // Update the array with the new object
        nfs = [
          ...nfs.slice(0, nfIndex),
          updatedNf,
          ...nfs.slice(nfIndex + 1)
        ];
    }
    notifyListeners();
  },

  getCommittedQuantity: (ataId: string, productCode: number) => {
    return empenhos
      .filter(e => e.ataId === ataId)
      .reduce((acc, curr) => {
        const item = curr.items.find(i => i.productCode === productCode);
        return acc + (item ? item.quantity : 0);
      }, 0);
  },

  getExecutedQuantityForEmpenho: (empenhoId: string, productCode: number) => {
     return nfs
      .filter(n => n.empenhoId === empenhoId)
      .reduce((acc, curr) => {
        const item = curr.items.find(i => i.productCode === productCode);
        return acc + (item ? item.quantity : 0);
      }, 0);
  },

  getProductHistory: (ataId: string, productCode: number): ProductHistory | null => {
    const ata = atas.find(a => a.id === ataId);
    const product = ata?.items.find(p => p.code === productCode);
    
    if (!product || !ata) return null;

    const relatedEmpenhos = empenhos.filter(e => e.ataId === ataId && e.items.some(i => i.productCode === productCode));

    const movements = relatedEmpenhos.map(emp => {
      const empItem = emp.items.find(i => i.productCode === productCode);
      const relatedNfs = nfs.filter(n => n.empenhoId === emp.id && n.items.some(i => i.productCode === productCode));
      
      const nfDetails = relatedNfs.map(nf => {
         const nfItem = nf.items.find(i => i.productCode === productCode);
         return {
           id: nf.id,
           number: nf.number,
           date: nf.issueDate,
           quantity: nfItem?.quantity || 0,
           value: nfItem?.value || 0
         };
      });

      const executedQty = nfDetails.reduce((acc, curr) => acc + curr.quantity, 0);
      
      return {
        empenhoId: emp.id,
        empenhoNumber: emp.number,
        date: emp.date,
        quantity: empItem?.quantity || 0,
        unitPrice: empItem?.unitPrice || 0,
        executedQty,
        balance: (empItem?.quantity || 0) - executedQty,
        nfs: nfDetails
      };
    });

    const totalEmpenhado = movements.reduce((acc, h) => acc + h.quantity, 0);
    const totalExecutado = movements.reduce((acc, h) => acc + h.executedQty, 0);

    return {
      product,
      ataNumber: ata.number,
      totalAtaQty: product.totalQuantity,
      totalEmpenhado,
      saldoAta: product.totalQuantity - totalEmpenhado,
      totalExecutado,
      movements: movements
    };
  },

  getTotalFinancials: () => {
    const totalAta = atas.reduce((acc, ata) => {
      return acc + ata.items.reduce((s, i) => s + (i.totalQuantity * i.unitPrice), 0);
    }, 0);

    const totalEmpenhado = empenhos.reduce((acc, emp) => {
      return acc + emp.items.reduce((s, i) => s + (i.quantity * i.unitPrice), 0);
    }, 0);

    const totalExecutado = nfs.reduce((acc, nf) => {
       const val = nf.items.reduce((s, i) => s + (i.value * i.quantity), 0);
       return acc + val;
    }, 0);

    return { totalAta, totalEmpenhado, totalExecutado };
  }
};