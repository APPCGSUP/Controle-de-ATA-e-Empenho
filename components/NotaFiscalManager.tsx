import React, { useState, useEffect, useRef, useMemo } from 'react';
import { DataService } from '../services/dataService';
import { Empenho, Ata, NotaFiscal } from '../types';
import { Receipt, UploadCloud, FileJson, CheckCircle, Plus, Search, FileUp, ChevronDown, ChevronUp, Trash2, AlertTriangle, ArrowRight, Filter, X } from 'lucide-react';

export const NotaFiscalManager: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'list' | 'manual' | 'import'>('list');
  const [nfs, setNfs] = useState<NotaFiscal[]>([]);
  const [empenhos, setEmpenhos] = useState<Empenho[]>([]);
  const [atas, setAtas] = useState<Ata[]>([]);
  const [expandedNfId, setExpandedNfId] = useState<string | null>(null);

  // Filters State
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    nfNumber: '',
    empenhoNumber: '',
    productName: '',
    category: ''
  });

  // Manual Entry State
  const [selectedEmpenhoId, setSelectedEmpenhoId] = useState('');
  const [nfNumber, setNfNumber] = useState('');
  const [nfDate, setNfDate] = useState(new Date().toISOString().split('T')[0]);
  const [nfItems, setNfItems] = useState<{code: number, quantity: number, max: number, name: string, unitPrice: number}[]>([]);

  // Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importStatus, setImportStatus] = useState<'idle' | 'processing' | 'success'>('idle');

  useEffect(() => {
    const update = () => {
       setNfs(DataService.getNfs());
       setEmpenhos(DataService.getEmpenhos());
       setAtas(DataService.getAtas());
    };
    update();
    return DataService.subscribe(update);
  }, []);

  const clearFilters = () => {
    setFilters({
      nfNumber: '',
      empenhoNumber: '',
      productName: '',
      category: ''
    });
  };

  const filteredNfs = useMemo(() => {
    return nfs.filter(nf => {
      const emp = empenhos.find(e => e.id === nf.empenhoId);
      const ata = emp ? atas.find(a => a.id === emp.ataId) : null;
      
      // Filter by NF Number
      if (filters.nfNumber && !nf.number.toLowerCase().includes(filters.nfNumber.toLowerCase())) {
        return false;
      }
      
      // Filter by Empenho Number
      if (filters.empenhoNumber && !emp?.number.toLowerCase().includes(filters.empenhoNumber.toLowerCase())) {
        return false;
      }

      // Filter by Product Name or Category
      if (filters.productName || filters.category) {
        const hasMatchingItem = nf.items.some(item => {
          const product = ata?.items.find(p => p.code === item.productCode);
          
          if (!product) return false;
          
          const nameMatch = filters.productName 
            ? product.description.toLowerCase().includes(filters.productName.toLowerCase())
            : true;
            
          const catMatch = filters.category 
            ? product.category?.toLowerCase().includes(filters.category.toLowerCase())
            : true;
            
          return nameMatch && catMatch;
        });

        if (!hasMatchingItem) return false;
      }

      return true;
    });
  }, [nfs, filters, empenhos, atas]);

  const handleManualEmpenhoSelect = (id: string) => {
    setSelectedEmpenhoId(id);
    const emp = empenhos.find(e => e.id === id);
    const ata = atas.find(a => a.id === emp?.ataId);
    
    if (emp && ata) {
      const items = emp.items.map(item => {
         const executed = DataService.getExecutedQuantityForEmpenho(emp.id, item.productCode);
         const balance = item.quantity - executed;
         const prod = ata.items.find(p => p.code === item.productCode);
         return {
            code: item.productCode,
            max: balance,
            name: prod?.description || 'Item Desconhecido',
            unitPrice: item.unitPrice,
            quantity: 0
         };
      });
      setNfItems(items);
    }
  };

  const saveManualNf = () => {
    if (!selectedEmpenhoId || !nfNumber) return;
    
    const itemsPayload = nfItems
       .filter(i => i.quantity > 0)
       .map(i => ({ 
         productCode: i.code, 
         quantity: i.quantity, 
         value: i.unitPrice // Using the unit price from the form
       })); 

    if (itemsPayload.length === 0) return;

    const totalVal = itemsPayload.reduce((acc, curr) => acc + (curr.quantity * curr.value), 0);

    DataService.addNf({
       id: Math.random().toString(36).substr(2, 9),
       empenhoId: selectedEmpenhoId,
       number: nfNumber,
       issueDate: nfDate,
       items: itemsPayload,
       totalValue: totalVal
    });
    
    setNfNumber('');
    setSelectedEmpenhoId('');
    setNfItems([]);
    setActiveTab('list');
  };

  const deleteNf = (id: string) => {
    if (window.confirm("Tem certeza que deseja excluir esta Nota Fiscal e estornar os saldos?")) {
      DataService.removeNf(id);
    }
  };

  const deleteNfItem = (nfId: string, code: number) => {
    if (window.confirm("Deseja remover apenas este item da nota?")) {
      DataService.removeNfItem(nfId, code);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedNfId(expandedNfId === id ? null : id);
  };

  // Function to render the progress bar for an empenho (used inside NF card)
  const renderEmpenhoStatus = (empenhoId: string) => {
    const emp = empenhos.find(e => e.id === empenhoId);
    const ata = emp ? atas.find(a => a.id === emp.ataId) : null;
    if (!emp || !ata) return null;

    return (
      <div className="bg-blue-50/50 p-4 rounded-lg border border-blue-100 mb-4">
        <h4 className="text-xs font-bold text-blue-700 uppercase mb-3 flex items-center gap-2">
          <ArrowRight size={14} /> Saldo Atual do Empenho Vinculado ({emp.number})
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {emp.items.map(item => {
             const executed = DataService.getExecutedQuantityForEmpenho(emp.id, item.productCode);
             const prod = ata.items.find(p => p.code === item.productCode);
             const percentage = Math.min((executed / item.quantity) * 100, 100);
             
             return (
               <div key={item.productCode} className="bg-white p-3 rounded shadow-sm border border-blue-100">
                  <div className="flex justify-between text-xs mb-1">
                     <span className="font-semibold text-gray-700 truncate">{prod?.description}</span>
                     <span className="text-gray-500">{executed} / {item.quantity} {prod?.unit}</span>
                  </div>
                  <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                     <div 
                      className={`h-full transition-all duration-500 ${percentage >= 100 ? 'bg-red-500' : 'bg-blue-600'}`} 
                      style={{width: `${percentage}%`}}
                     />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-[10px] text-gray-400">Consumido: {percentage.toFixed(1)}%</span>
                    <span className="text-[10px] font-bold text-emerald-600">Restante: {item.quantity - executed}</span>
                  </div>
               </div>
             )
          })}
        </div>
      </div>
    );
  };

  const processFile = (file: File) => {
    if (!file) return;
    setImportStatus('processing');
    
    // Simulating Parsing logic
    console.log(`Processing file: ${file.name}`);
    
    setTimeout(() => {
       // Mock Import Logic: Find the first empenho available
       const targetEmpenho = empenhos[0];
       if (targetEmpenho) {
          DataService.addNf({
             id: Math.random().toString(36).substr(2, 9),
             empenhoId: targetEmpenho.id,
             number: `XML-${Math.floor(Math.random() * 1000)}`,
             issueDate: new Date().toISOString().split('T')[0],
             items: [{ 
               productCode: targetEmpenho.items[0].productCode, 
               quantity: 10, 
               value: targetEmpenho.items[0].unitPrice 
             }],
             totalValue: 10 * targetEmpenho.items[0].unitPrice
          });
          setImportStatus('success');
          setTimeout(() => {
             setImportStatus('idle');
             setActiveTab('list');
          }, 1500);
       } else {
         alert("Não foi possível encontrar um empenho compatível automaticamente.");
         setImportStatus('idle');
       }
    }, 2000);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Controle de Notas Fiscais</h1>
          <p className="text-slate-500 text-sm">Central unificada de liquidação, baixas e saldos</p>
        </div>
        <div className="bg-white p-1 rounded-lg border border-gray-200 flex shadow-sm self-start md:self-auto">
           <button 
             onClick={() => setActiveTab('list')}
             className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'list' ? 'bg-blue-50 text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
           >
              Listagem Geral
           </button>
           <button 
             onClick={() => setActiveTab('manual')}
             className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'manual' ? 'bg-blue-50 text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
           >
              Lançamento Manual
           </button>
           <button 
             onClick={() => setActiveTab('import')}
             className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'import' ? 'bg-blue-50 text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
           >
              Importar XML
           </button>
        </div>
      </div>

      {activeTab === 'list' && (
        <div className="space-y-4 animate-fade-in">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
             <div className="bg-white p-4 rounded-lg border border-gray-100 shadow-sm">
                <p className="text-xs text-gray-500 uppercase">Notas Lançadas</p>
                <p className="text-2xl font-bold text-slate-800">{filteredNfs.length}</p>
             </div>
             <div className="bg-white p-4 rounded-lg border border-gray-100 shadow-sm">
                <p className="text-xs text-gray-500 uppercase">Total Liquidado (Filtro)</p>
                <p className="text-2xl font-bold text-emerald-600">
                   {filteredNfs.reduce((acc, nf) => acc + nf.totalValue, 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}
                </p>
             </div>
          </div>

          {/* Filters Bar */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <button 
                     onClick={() => setShowFilters(!showFilters)}
                     className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${showFilters ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                   >
                      <Filter size={16} />
                      {showFilters ? 'Ocultar Filtros' : 'Filtrar Lançamentos'}
                   </button>
                   {(filters.nfNumber || filters.empenhoNumber || filters.productName || filters.category) && (
                      <button onClick={clearFilters} className="text-xs text-red-500 hover:underline flex items-center gap-1">
                         <X size={12} /> Limpar
                      </button>
                   )}
                </div>
             </div>

             {showFilters && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-100 animate-fade-in">
                   <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Nº Nota Fiscal</label>
                      <div className="relative">
                         <Search className="absolute left-2.5 top-2.5 text-gray-400" size={14} />
                         <input 
                           type="text" 
                           placeholder="Buscar NF..." 
                           value={filters.nfNumber}
                           onChange={e => setFilters({...filters, nfNumber: e.target.value})}
                           className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                         />
                      </div>
                   </div>
                   <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Empenho</label>
                      <input 
                        type="text" 
                        placeholder="Buscar Empenho..." 
                        value={filters.empenhoNumber}
                        onChange={e => setFilters({...filters, empenhoNumber: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                   </div>
                   <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Produto</label>
                      <input 
                        type="text" 
                        placeholder="Nome do produto..." 
                        value={filters.productName}
                        onChange={e => setFilters({...filters, productName: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                   </div>
                   <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Categoria</label>
                      <input 
                        type="text" 
                        placeholder="Categoria do item..." 
                        value={filters.category}
                        onChange={e => setFilters({...filters, category: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                   </div>
                </div>
             )}
          </div>

          {/* Unified List */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
             <div className="hidden md:grid grid-cols-12 bg-gray-50 px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <div className="col-span-1">NF Nº</div>
                <div className="col-span-2">Empenho</div>
                <div className="col-span-3">Data / Fornecedor</div>
                <div className="col-span-2 text-center">Itens</div>
                <div className="col-span-2 text-right">Valor Total</div>
                <div className="col-span-2 text-center">Ações</div>
             </div>

             <div className="divide-y divide-gray-100">
                {filteredNfs.map(nf => {
                   const empenho = empenhos.find(e => e.id === nf.empenhoId);
                   const ata = empenho ? atas.find(a => a.id === empenho.ataId) : null;
                   const isExpanded = expandedNfId === nf.id;

                   return (
                      <div key={nf.id} className={`transition-colors ${isExpanded ? 'bg-blue-50/30' : 'hover:bg-gray-50'}`}>
                         {/* Header Row */}
                         <div 
                           className="grid grid-cols-1 md:grid-cols-12 px-6 py-4 items-center gap-4 md:gap-0 cursor-pointer"
                           onClick={() => toggleExpand(nf.id)}
                         >
                            <div className="col-span-1 flex items-center gap-2">
                               <div className="bg-blue-100 text-blue-600 p-1.5 rounded">
                                  <Receipt size={18} />
                               </div>
                               <span className="font-bold text-slate-800">{nf.number}</span>
                            </div>
                            <div className="col-span-2">
                               <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-medium border border-slate-200">
                                  {empenho?.number || 'N/A'}
                               </span>
                            </div>
                            <div className="col-span-3">
                               <p className="text-sm font-medium text-slate-700 truncate">{ata?.supplier || 'Fornecedor Desconhecido'}</p>
                               <p className="text-xs text-gray-400">{new Date(nf.issueDate).toLocaleDateString('pt-BR')}</p>
                            </div>
                            <div className="col-span-2 text-center">
                               <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                                  {nf.items.length} itens
                               </span>
                            </div>
                            <div className="col-span-2 text-right font-bold text-slate-800">
                               {nf.totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </div>
                            <div className="col-span-2 flex justify-center items-center gap-3">
                               <button 
                                 onClick={(e) => { 
                                     e.stopPropagation(); 
                                     deleteNf(nf.id); 
                                 }}
                                 className="text-gray-400 hover:text-red-500 transition-colors p-1"
                                 title="Excluir Nota Fiscal inteira"
                               >
                                  <Trash2 size={16} />
                               </button>
                               {isExpanded ? <ChevronUp size={20} className="text-blue-500" /> : <ChevronDown size={20} className="text-gray-400" />}
                            </div>
                         </div>

                         {/* Expanded Details */}
                         {isExpanded && (
                            <div className="px-6 pb-6 pt-2 animate-fade-in border-t border-blue-100/50 cursor-default" onClick={e => e.stopPropagation()}>
                               
                               {/* 1. Context: Empenho Status */}
                               {renderEmpenhoStatus(nf.empenhoId)}

                               {/* 2. Items List */}
                               <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                                  <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex justify-between items-center">
                                     <h5 className="font-bold text-xs text-gray-600 uppercase flex items-center gap-2">
                                        <FileJson size={14} /> Itens da Nota
                                     </h5>
                                     <span className="text-[10px] text-orange-500 flex items-center gap-1">
                                        <AlertTriangle size={10} /> Clique na lixeira para estornar item individual
                                     </span>
                                  </div>
                                  <table className="w-full text-sm">
                                     <thead className="bg-white text-gray-400 text-[10px] uppercase font-semibold">
                                        <tr>
                                           <th className="px-4 py-2 text-left">Código</th>
                                           <th className="px-4 py-2 text-left">Descrição / Categoria</th>
                                           <th className="px-4 py-2 text-right">Qtd. Baixa</th>
                                           <th className="px-4 py-2 text-right">Valor Unit.</th>
                                           <th className="px-4 py-2 text-right">Total Item</th>
                                           <th className="px-4 py-2 text-center">Ação</th>
                                        </tr>
                                     </thead>
                                     <tbody className="divide-y divide-gray-50">
                                        {nf.items.map((item, idx) => {
                                           const prod = ata?.items.find(p => p.code === item.productCode);
                                           return (
                                              <tr key={idx} className="hover:bg-slate-50">
                                                 <td className="px-4 py-3 text-gray-500">{item.productCode}</td>
                                                 <td className="px-4 py-3">
                                                    <p className="font-medium text-slate-800">{prod?.description}</p>
                                                    <div className="flex gap-2 mt-1">
                                                      <span className="text-[10px] text-white bg-slate-400 px-1.5 py-0.5 rounded">
                                                        {prod?.unit}
                                                      </span>
                                                      {prod?.category && (
                                                        <span className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded uppercase font-semibold border border-blue-100">
                                                           {prod.category}
                                                        </span>
                                                      )}
                                                    </div>
                                                 </td>
                                                 <td className="px-4 py-3 text-right font-bold text-red-600">
                                                    -{item.quantity}
                                                 </td>
                                                 <td className="px-4 py-3 text-right text-gray-600">
                                                    {item.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                 </td>
                                                 <td className="px-4 py-3 text-right font-medium text-slate-800">
                                                    {(item.quantity * item.value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                 </td>
                                                 <td className="px-4 py-3 text-center">
                                                    <button 
                                                      onClick={() => deleteNfItem(nf.id, item.productCode)}
                                                      className="text-red-300 hover:text-red-600 hover:bg-red-50 p-1.5 rounded transition-colors"
                                                      title="Remover Item"
                                                    >
                                                       <Trash2 size={14} />
                                                    </button>
                                                 </td>
                                              </tr>
                                           )
                                        })}
                                     </tbody>
                                  </table>
                               </div>
                            </div>
                         )}
                      </div>
                   )
                })}
             </div>
             
             {filteredNfs.length === 0 && (
                <div className="p-12 text-center">
                   <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                      <Receipt size={32} />
                   </div>
                   <h3 className="text-lg font-medium text-slate-700">Nenhuma Nota Fiscal Encontrada</h3>
                   <p className="text-slate-500 mb-6">Tente ajustar os filtros ou fazer um novo lançamento.</p>
                   {nfs.length === 0 && (
                      <button onClick={() => setActiveTab('manual')} className="text-blue-600 hover:underline">Ir para Lançamento Manual</button>
                   )}
                </div>
             )}
          </div>
        </div>
      )}

      {activeTab === 'manual' && (
         <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 max-w-3xl mx-auto animate-fade-in">
            <h2 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
               <Plus className="text-blue-600"/> Novo Lançamento Manual
            </h2>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
               <div className="col-span-2">
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Empenho de Referência</label>
                  <select 
                     value={selectedEmpenhoId}
                     onChange={(e) => handleManualEmpenhoSelect(e.target.value)}
                     className="w-full border border-gray-300 rounded-lg p-3 bg-white"
                  >
                     <option value="">Selecione...</option>
                     {empenhos.map(e => <option key={e.id} value={e.id}>{e.number}</option>)}
                  </select>
               </div>
               <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Número NF</label>
                  <input type="text" value={nfNumber} onChange={e => setNfNumber(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3" />
               </div>
               <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Data Emissão</label>
                  <input type="date" value={nfDate} onChange={e => setNfDate(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3" />
               </div>
            </div>

            {selectedEmpenhoId && (
               <div className="bg-gray-50 p-4 rounded-lg mb-6 border border-gray-200">
                  <h3 className="font-bold text-gray-700 mb-3 text-sm flex items-center gap-2">
                    <FileJson size={16} /> Itens do Empenho (Abater Saldo)
                  </h3>
                  {nfItems.map(item => (
                     <div key={item.code} className="flex items-center justify-between mb-2 bg-white p-3 rounded border border-gray-200 shadow-sm">
                        <div className="flex-1">
                           <p className="text-sm font-medium text-slate-800">{item.name}</p>
                           <div className="flex gap-3 text-xs text-gray-500 mt-1">
                              <span>Máx: <strong className="text-gray-700">{item.max}</strong></span>
                           </div>
                        </div>
                        <div className="flex items-center gap-2">
                           <div className="text-right">
                              <label className="block text-[10px] text-gray-400">Valor Unit.</label>
                              <input 
                                 type="number"
                                 step="0.01"
                                 value={item.unitPrice}
                                 onChange={(e) => {
                                    const val = parseFloat(e.target.value);
                                    const newItems = nfItems.map(it => it.code === item.code ? {...it, unitPrice: val} : it);
                                    setNfItems(newItems);
                                 }}
                                 className="w-24 border rounded p-1 text-right text-sm"
                              />
                           </div>
                           <div className="text-right">
                              <label className="block text-[10px] text-gray-400">Qtd. Baixa</label>
                              <input 
                                 type="number" 
                                 max={item.max}
                                 value={item.quantity || ''}
                                 onChange={(e) => {
                                    const val = parseInt(e.target.value);
                                    const newItems = nfItems.map(it => it.code === item.code ? {...it, quantity: val} : it);
                                    setNfItems(newItems);
                                 }}
                                 placeholder="0"
                                 className="w-20 border rounded p-1 text-right font-bold text-sm"
                              />
                           </div>
                        </div>
                     </div>
                  ))}
               </div>
            )}

            <div className="flex justify-end gap-3">
               <button onClick={() => setActiveTab('list')} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded transition">Cancelar</button>
               <button 
                  onClick={saveManualNf} 
                  disabled={!selectedEmpenhoId || !nfNumber}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition"
               >
                  Registrar Nota
               </button>
            </div>
         </div>
      )}

      {activeTab === 'import' && (
         <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-3xl mx-auto text-center animate-fade-in">
            {/* Hidden Input for File Selection */}
            <input 
               type="file" 
               ref={fileInputRef}
               className="hidden"
               accept=".xml"
               onChange={handleFileSelect}
            />

            {importStatus === 'idle' && (
               <div 
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleFileDrop}
                  className={`border-2 border-dashed rounded-xl p-12 transition-all cursor-pointer group ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'}`}
               >
                  <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                     <UploadCloud size={32} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 mb-2">Arraste seu XML aqui</h3>
                  <p className="text-gray-500 mb-6">Suporta arquivos .xml (NFe v4.0)</p>
                  <button 
                     onClick={() => fileInputRef.current?.click()}
                     className="bg-slate-800 text-white px-6 py-2 rounded-lg font-medium hover:bg-slate-900 flex items-center gap-2 mx-auto"
                  >
                     <FileUp size={18} />
                     Selecionar Arquivo
                  </button>
               </div>
            )}

            {importStatus === 'processing' && (
               <div className="py-12">
                  <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                  <h3 className="text-lg font-bold text-gray-800">Processando NFe...</h3>
                  <p className="text-gray-500">Lendo itens e vinculando ao empenho...</p>
               </div>
            )}

            {importStatus === 'success' && (
               <div className="py-12">
                  <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                     <CheckCircle size={32} />
                  </div>
                  <h3 className="text-lg font-bold text-green-700">Importação Concluída!</h3>
                  <p className="text-gray-500">Nota Fiscal registrada com sucesso.</p>
               </div>
            )}
         </div>
      )}
    </div>
  );
};