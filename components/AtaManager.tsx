import React, { useState, useEffect } from 'react';
import { DataService } from '../services/dataService';
import { Ata, UnitType, ProductItem, ProductHistory } from '../types';
import { ChevronDown, ChevronUp, Package, Plus, X, Search, Save, Activity, ArrowRight, Wallet, Receipt } from 'lucide-react';

export const AtaManager: React.FC = () => {
  const [atas, setAtas] = useState<Ata[]>([]);
  const [expandedAta, setExpandedAta] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<ProductHistory | null>(null);
  
  // Form State
  const [newAta, setNewAta] = useState<Partial<Ata>>({
    number: '',
    processNumber: '',
    supplier: '',
    signedDate: '',
    validityDate: '',
    active: true,
    items: []
  });
  const [newItem, setNewItem] = useState<Partial<ProductItem>>({
    code: 0,
    description: '',
    unit: UnitType.PCT,
    unitPrice: 0,
    totalQuantity: 0
  });

  useEffect(() => {
     const update = () => setAtas(DataService.getAtas());
     update();
     return DataService.subscribe(update);
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedAta(expandedAta === id ? null : id);
  };

  const handleAddItem = () => {
    if (!newItem.description || !newItem.unitPrice) return;
    
    const item: ProductItem = {
      id: Math.random().toString(36).substr(2, 9),
      code: newItem.code || 0,
      description: newItem.description || '',
      unit: newItem.unit || UnitType.PCT,
      unitPrice: Number(newItem.unitPrice),
      totalQuantity: Number(newItem.totalQuantity)
    };

    setNewAta(prev => ({ ...prev, items: [...(prev.items || []), item] }));
    setNewItem({ code: 0, description: '', unit: UnitType.PCT, unitPrice: 0, totalQuantity: 0 });
  };

  const handleSaveAta = () => {
    if (!newAta.number || !newAta.supplier || !newAta.validityDate) return;

    const ataToSave: Ata = {
      id: Math.random().toString(36).substr(2, 9),
      number: newAta.number,
      processNumber: newAta.processNumber || '',
      supplier: newAta.supplier,
      signedDate: newAta.signedDate || new Date().toISOString().split('T')[0],
      validityDate: newAta.validityDate,
      active: true,
      items: newAta.items || []
    };

    DataService.addAta(ataToSave);
    setIsModalOpen(false);
    setNewAta({ items: [], number: '', supplier: '', validityDate: '' });
  };

  const openHistory = (ataId: string, productCode: number) => {
    const history = DataService.getProductHistory(ataId, productCode);
    if (history) {
      setSelectedHistory(history);
      setHistoryModalOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Gestão de Atas (ARP)</h1>
          <p className="text-slate-500 text-sm">Controle de saldos quantitativos e financeiros</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-sm"
        >
          <Plus size={18} /> Nova Ata
        </button>
      </div>

      <div className="space-y-4">
        {atas.map((ata) => (
          <div key={ata.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden transition-all hover:shadow-md">
            <div 
              className="p-5 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
              onClick={() => toggleExpand(ata.id)}
            >
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-full ${ata.active ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                   <Package size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">{ata.number}</h3>
                  <p className="text-xs text-slate-500 uppercase tracking-wide">{ata.supplier}</p>
                </div>
              </div>
              <div className="flex items-center gap-8 text-sm text-slate-600">
                <div className="hidden lg:block text-right">
                  <span className="block text-[10px] uppercase text-slate-400 font-semibold">Processo</span>
                  {ata.processNumber}
                </div>
                <div className="hidden md:block text-right">
                  <span className="block text-[10px] uppercase text-slate-400 font-semibold">Vigência</span>
                  {new Date(ata.validityDate).toLocaleDateString('pt-BR')}
                </div>
                {expandedAta === ata.id ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
              </div>
            </div>

            {expandedAta === ata.id && (
              <div className="border-t border-gray-100 bg-slate-50/50 p-6 animate-fade-in">
                <div className="flex justify-between items-center mb-4">
                   <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                     <Search size={16} /> Itens e Saldos
                   </h4>
                   <span className="text-xs text-slate-500 bg-white px-2 py-1 rounded border">Total Itens: {ata.items.length}</span>
                </div>
                
                <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
                  <table className="w-full text-sm bg-white">
                    <thead className="bg-gray-100 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                      <tr>
                        <th className="px-4 py-3 text-left">Cód</th>
                        <th className="px-4 py-3 text-left">Material</th>
                        <th className="px-4 py-3 text-center">Unid</th>
                        <th className="px-4 py-3 text-right">Qtd. Total</th>
                        <th className="px-4 py-3 text-right text-blue-600 bg-blue-50/50">Empenhado</th>
                        <th className="px-4 py-3 text-right text-emerald-600 bg-emerald-50/50">Saldo Disp.</th>
                        <th className="px-4 py-3 text-right">Valor Total</th>
                        <th className="px-4 py-3 text-center">Controle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {ata.items.map((item) => {
                        const committed = DataService.getCommittedQuantity(ata.id, item.code);
                        const balance = item.totalQuantity - committed;
                        const totalValue = item.totalQuantity * item.unitPrice;
                        
                        return (
                          <tr key={item.id} className="hover:bg-blue-50/10 transition-colors">
                            <td className="px-4 py-3 text-slate-500">{item.code}</td>
                            <td className="px-4 py-3 font-medium text-slate-800">{item.description}</td>
                            <td className="px-4 py-3 text-center text-slate-500 text-xs">{item.unit}</td>
                            <td className="px-4 py-3 text-right font-bold text-slate-700">{item.totalQuantity.toLocaleString()}</td>
                            <td className="px-4 py-3 text-right text-blue-600 font-medium bg-blue-50/30">
                              {committed.toLocaleString()}
                              <div className="w-full bg-blue-200 h-0.5 mt-1 rounded-full">
                                <div className="bg-blue-600 h-0.5 rounded-full" style={{ width: `${(committed/item.totalQuantity)*100}%`}}></div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right text-emerald-600 font-bold bg-emerald-50/30">
                              {balance.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-600">
                              {totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button 
                                onClick={(e) => { e.stopPropagation(); openHistory(ata.id, item.code); }}
                                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1 rounded flex items-center gap-1 mx-auto transition-colors"
                              >
                                <Activity size={12} /> Fluxo
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal Nova Ata */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h2 className="text-xl font-bold text-slate-800">Nova Ata de Registro de Preço</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Header Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Número Ata</label>
                  <input 
                    type="text" 
                    value={newAta.number} 
                    onChange={e => setNewAta({...newAta, number: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" 
                    placeholder="ex: ARP 2025"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Processo</label>
                  <input 
                    type="text" 
                    value={newAta.processNumber}
                    onChange={e => setNewAta({...newAta, processNumber: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" 
                  />
                </div>
                <div className="col-span-1 md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Fornecedor</label>
                  <input 
                    type="text" 
                    value={newAta.supplier}
                    onChange={e => setNewAta({...newAta, supplier: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" 
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Assinatura</label>
                  <input 
                    type="date" 
                    value={newAta.signedDate}
                    onChange={e => setNewAta({...newAta, signedDate: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg p-2.5 outline-none" 
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Vigência (Fim)</label>
                  <input 
                    type="date" 
                    value={newAta.validityDate}
                    onChange={e => setNewAta({...newAta, validityDate: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg p-2.5 outline-none" 
                  />
                </div>
              </div>

              <hr className="border-gray-100" />

              {/* Items Section */}
              <div>
                <h3 className="font-bold text-gray-700 mb-3">Adicionar Itens</h3>
                <div className="grid grid-cols-12 gap-3 bg-gray-50 p-4 rounded-lg border border-gray-200 items-end">
                   <div className="col-span-2">
                      <label className="text-xs text-gray-500 block">Cód.</label>
                      <input 
                        type="number" 
                        value={newItem.code || ''}
                        onChange={e => setNewItem({...newItem, code: parseInt(e.target.value)})}
                        className="w-full p-2 border rounded" placeholder="0"
                      />
                   </div>
                   <div className="col-span-4">
                      <label className="text-xs text-gray-500 block">Descrição</label>
                      <input 
                        type="text" 
                        value={newItem.description}
                        onChange={e => setNewItem({...newItem, description: e.target.value})}
                        className="w-full p-2 border rounded" placeholder="Nome do item"
                      />
                   </div>
                   <div className="col-span-2">
                      <label className="text-xs text-gray-500 block">Unid.</label>
                      <select 
                        value={newItem.unit} 
                        onChange={e => setNewItem({...newItem, unit: e.target.value as UnitType})}
                        className="w-full p-2 border rounded"
                      >
                         {Object.values(UnitType).map(u => <option key={u} value={u}>{u}</option>)}
                      </select>
                   </div>
                   <div className="col-span-2">
                      <label className="text-xs text-gray-500 block">Qtd.</label>
                      <input 
                        type="number" 
                        value={newItem.totalQuantity || ''}
                        onChange={e => setNewItem({...newItem, totalQuantity: parseInt(e.target.value)})}
                        className="w-full p-2 border rounded"
                      />
                   </div>
                   <div className="col-span-2">
                      <label className="text-xs text-gray-500 block">Valor Unit.</label>
                      <input 
                        type="number" 
                        value={newItem.unitPrice || ''}
                        onChange={e => setNewItem({...newItem, unitPrice: parseFloat(e.target.value)})}
                        className="w-full p-2 border rounded"
                      />
                   </div>
                   <div className="col-span-12 mt-2">
                      <button 
                        onClick={handleAddItem}
                        className="w-full bg-slate-800 text-white py-2 rounded hover:bg-slate-900 transition flex justify-center items-center gap-2"
                      >
                         <Plus size={16} /> Adicionar Item na Lista
                      </button>
                   </div>
                </div>

                {/* Items Preview List */}
                {newAta.items && newAta.items.length > 0 && (
                  <div className="mt-4 border rounded overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left">Item</th>
                          <th className="px-3 py-2 text-right">Qtd</th>
                          <th className="px-3 py-2 text-right">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {newAta.items.map((it, idx) => (
                           <tr key={idx} className="border-t">
                              <td className="px-3 py-2">{it.description}</td>
                              <td className="px-3 py-2 text-right">{it.totalQuantity} {it.unit}</td>
                              <td className="px-3 py-2 text-right">R$ {it.unitPrice}</td>
                           </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t bg-gray-50 flex justify-end gap-3 sticky bottom-0">
               <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded">Cancelar</button>
               <button 
                onClick={handleSaveAta}
                className="px-6 py-2 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 shadow-sm flex items-center gap-2"
               >
                 <Save size={18} /> Salvar Ata
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Historico do Produto */}
      {historyModalOpen && selectedHistory && (
         <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
               <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-slate-50 sticky top-0">
                  <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                       <Activity className="text-blue-600" /> Fluxo do Produto
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">Ata: {selectedHistory.ataNumber}</p>
                  </div>
                  <button onClick={() => setHistoryModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                     <X size={24} />
                  </button>
               </div>

               <div className="p-8">
                  {/* Summary Header */}
                  <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8 shadow-sm flex flex-col md:flex-row gap-8 items-center justify-between">
                     <div className="flex-1">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">Produto</span>
                        <h3 className="text-2xl font-bold text-slate-800">{selectedHistory.product.description}</h3>
                        <p className="text-slate-500">Cod: {selectedHistory.product.code} | Unid: {selectedHistory.product.unit}</p>
                     </div>
                     
                     <div className="flex gap-4">
                        <div className="text-center px-4 border-r border-gray-100">
                           <span className="block text-xs font-semibold text-gray-500 uppercase">Qtd. Ata</span>
                           <span className="block text-xl font-bold text-slate-800">{selectedHistory.totalAtaQty}</span>
                        </div>
                        <div className="text-center px-4 border-r border-gray-100">
                           <span className="block text-xs font-semibold text-blue-600 uppercase">Empenhado</span>
                           <span className="block text-xl font-bold text-blue-600">{selectedHistory.totalEmpenhado}</span>
                        </div>
                         <div className="text-center px-4 border-r border-gray-100">
                           <span className="block text-xs font-semibold text-red-600 uppercase">Executado (NF)</span>
                           <span className="block text-xl font-bold text-red-600">{selectedHistory.totalExecutado}</span>
                        </div>
                        <div className="text-center px-4">
                           <span className="block text-xs font-semibold text-emerald-600 uppercase">Saldo Ata</span>
                           <span className="block text-xl font-bold text-emerald-600">{selectedHistory.saldoAta}</span>
                        </div>
                     </div>
                  </div>

                  {/* Timeline Flow */}
                  <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-4">Detalhamento de Movimentação</h4>
                  <div className="space-y-6 relative before:absolute before:left-4 before:top-2 before:bottom-0 before:w-0.5 before:bg-gray-200">
                     {selectedHistory.movements.length === 0 && (
                        <p className="text-gray-500 italic pl-8">Nenhuma movimentação registrada para este item.</p>
                     )}
                     
                     {selectedHistory.movements.map((mov, idx) => (
                        <div key={idx} className="relative pl-12 animate-fade-in">
                           <div className="absolute left-1.5 top-0 w-6 h-6 bg-blue-100 rounded-full border-4 border-white flex items-center justify-center text-blue-600 z-10 shadow-sm">
                              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                           </div>
                           
                           <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                              {/* Empenho Header */}
                              <div className="bg-slate-50 p-4 border-b border-gray-100 flex justify-between items-center">
                                 <div className="flex items-center gap-3">
                                    <div className="bg-blue-600 text-white p-1.5 rounded">
                                       <Wallet size={16} />
                                    </div>
                                    <div>
                                       <span className="text-xs font-bold text-slate-500 uppercase">Empenho</span>
                                       <p className="font-bold text-slate-800 text-lg">{mov.empenhoNumber}</p>
                                    </div>
                                 </div>
                                 <div className="flex items-center gap-6">
                                     <div className="text-right">
                                       <span className="text-[10px] text-gray-500 uppercase block">Data</span>
                                       <span className="font-medium text-slate-700">{new Date(mov.date).toLocaleDateString('pt-BR')}</span>
                                     </div>
                                     <div className="text-right bg-white px-3 py-1 rounded border border-gray-200">
                                       <span className="text-[10px] text-gray-500 uppercase block">Qtd. Empenhada</span>
                                       <span className="font-bold text-blue-600 text-lg">{mov.quantity}</span>
                                     </div>
                                 </div>
                              </div>

                              {/* Invoices List linked to this Empenho */}
                              <div className="p-4 bg-white">
                                 {mov.nfs.length > 0 ? (
                                    <div className="space-y-3">
                                       <p className="text-xs font-semibold text-gray-400 uppercase flex items-center gap-2">
                                          <ArrowRight size={12} /> Notas Fiscais Vinculadas (Baixas)
                                       </p>
                                       {mov.nfs.map(nf => (
                                          <div key={nf.id} className="flex justify-between items-center bg-gray-50 p-3 rounded border border-gray-100 ml-4">
                                             <div className="flex items-center gap-3">
                                                <Receipt size={16} className="text-gray-400" />
                                                <span className="font-medium text-slate-700">NF {nf.number}</span>
                                                <span className="text-xs text-gray-500">{new Date(nf.date).toLocaleDateString('pt-BR')}</span>
                                             </div>
                                             <div className="flex gap-4">
                                                <span className="text-sm font-bold text-red-500">-{nf.quantity} un</span>
                                                <span className="text-sm font-medium text-gray-600">
                                                   {(nf.quantity * nf.value).toLocaleString('pt-BR', {style:'currency', currency:'BRL'})}
                                                </span>
                                             </div>
                                          </div>
                                       ))}
                                       <div className="flex justify-end pt-2 border-t border-gray-100 mt-2">
                                          <div className="text-right">
                                             <span className="text-xs text-gray-500 mr-2">Saldo do Empenho:</span>
                                             <span className={`font-bold ${mov.balance > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                                                {mov.balance}
                                             </span>
                                          </div>
                                       </div>
                                    </div>
                                 ) : (
                                    <div className="text-center py-4 text-gray-400 text-sm bg-gray-50 rounded border border-dashed">
                                       Nenhuma nota fiscal lançada para este empenho ainda.
                                    </div>
                                 )}
                              </div>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};