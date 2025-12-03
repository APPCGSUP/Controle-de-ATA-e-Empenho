import React, { useState, useEffect } from 'react';
import { DataService } from '../services/dataService';
import { Empenho, Ata, EmpenhoItem } from '../types';
import { Wallet, Plus, X, Save, Search } from 'lucide-react';

export const EmpenhoManager: React.FC = () => {
  const [empenhos, setEmpenhos] = useState<Empenho[]>([]);
  const [atas, setAtas] = useState<Ata[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Creation State
  const [selectedAtaId, setSelectedAtaId] = useState('');
  const [newEmpenhoNumber, setNewEmpenhoNumber] = useState('');
  const [newEmpenhoDate, setNewEmpenhoDate] = useState(new Date().toISOString().split('T')[0]);
  const [itemsToEmpenhar, setItemsToEmpenhar] = useState<{code: number, quantity: number, max: number, name: string, price: number}[]>([]);

  useEffect(() => {
    const update = () => {
      setEmpenhos(DataService.getEmpenhos());
      setAtas(DataService.getAtas());
    };
    update();
    return DataService.subscribe(update);
  }, []);

  const handleAtaSelection = (ataId: string) => {
    setSelectedAtaId(ataId);
    const ata = atas.find(a => a.id === ataId);
    if (ata) {
      const items = ata.items.map(item => {
        const committed = DataService.getCommittedQuantity(ata.id, item.code);
        const balance = item.totalQuantity - committed;
        return {
          code: item.code,
          name: item.description,
          price: item.unitPrice,
          max: balance,
          quantity: 0
        };
      });
      setItemsToEmpenhar(items);
    }
  };

  const handleSaveEmpenho = () => {
     if (!selectedAtaId || !newEmpenhoNumber) return;
     
     const itemsPayload: EmpenhoItem[] = itemsToEmpenhar
        .filter(i => i.quantity > 0)
        .map(i => ({
           productCode: i.code,
           quantity: i.quantity,
           unitPrice: i.price
        }));
      
     if (itemsPayload.length === 0) return;

     const newEmpenho: Empenho = {
       id: Math.random().toString(36).substr(2, 9),
       ataId: selectedAtaId,
       number: newEmpenhoNumber,
       date: newEmpenhoDate,
       items: itemsPayload
     };

     DataService.addEmpenho(newEmpenho);
     setIsModalOpen(false);
     setNewEmpenhoNumber('');
     setSelectedAtaId('');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Empenhos</h1>
          <p className="text-slate-500 text-sm">Histórico de empenhos vinculados às Atas</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
        >
          <Plus size={18} /> Novo Empenho
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 text-slate-600 uppercase text-xs font-bold tracking-wider">
            <tr>
              <th className="px-6 py-4">Número</th>
              <th className="px-6 py-4">Ata Vinculada</th>
              <th className="px-6 py-4">Data</th>
              <th className="px-6 py-4 text-right">Valor Total</th>
              <th className="px-6 py-4 text-center">Itens</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {empenhos.map(empenho => {
              const relatedAta = atas.find(a => a.id === empenho.ataId);
              const totalValue = empenho.items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);

              return (
                <tr key={empenho.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-blue-700 flex items-center gap-2">
                    <Wallet size={16} />
                    {empenho.number}
                  </td>
                  <td className="px-6 py-4 text-gray-600 font-medium">{relatedAta?.number || 'N/A'}</td>
                  <td className="px-6 py-4 text-gray-500">{new Date(empenho.date).toLocaleDateString('pt-BR')}</td>
                  <td className="px-6 py-4 text-right font-bold text-slate-800">
                    {totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </td>
                  <td className="px-6 py-4">
                     <div className="space-y-1">
                        {empenho.items.map((item, idx) => {
                           const prod = relatedAta?.items.find(p => p.code === item.productCode);
                           return (
                             <div key={idx} className="text-xs text-gray-500 flex justify-between border-b border-dashed border-gray-200 pb-1">
                               <span>{prod?.description}</span>
                               <span className="font-semibold text-gray-700">{item.quantity} {prod?.unit}</span>
                             </div>
                           )
                        })}
                     </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Novo Empenho */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
             <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white sticky top-0">
               <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <Wallet className="text-blue-600" /> Gerar Novo Empenho
               </h2>
               <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
               </button>
             </div>

             <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                   <div className="col-span-2">
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Selecione a Ata</label>
                      <select 
                        className="w-full border border-gray-300 rounded-lg p-3 bg-white"
                        value={selectedAtaId}
                        onChange={(e) => handleAtaSelection(e.target.value)}
                      >
                         <option value="">-- Selecione uma Ata vigente --</option>
                         {atas.filter(a => a.active).map(a => (
                            <option key={a.id} value={a.id}>{a.number} - {a.supplier}</option>
                         ))}
                      </select>
                   </div>
                   <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Número Empenho</label>
                      <input 
                        type="text" 
                        className="w-full border border-gray-300 rounded-lg p-2.5"
                        placeholder="Ex: 2025NE..."
                        value={newEmpenhoNumber}
                        onChange={e => setNewEmpenhoNumber(e.target.value)}
                      />
                   </div>
                   <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Data Emissão</label>
                      <input 
                        type="date" 
                        className="w-full border border-gray-300 rounded-lg p-2.5"
                        value={newEmpenhoDate}
                        onChange={e => setNewEmpenhoDate(e.target.value)}
                      />
                   </div>
                </div>

                {selectedAtaId && (
                   <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <h3 className="font-bold text-gray-700 mb-3 text-sm uppercase">Itens Disponíveis para Empenho</h3>
                      <div className="space-y-3">
                         {itemsToEmpenhar.map(item => (
                            <div key={item.code} className="bg-white p-3 rounded shadow-sm border border-gray-100 flex items-center justify-between">
                               <div className="flex-1">
                                  <p className="font-medium text-sm text-gray-800">{item.name}</p>
                                  <p className="text-xs text-gray-500">Saldo Disp: <span className="font-bold text-green-600">{item.max}</span></p>
                               </div>
                               <div className="w-32">
                                  <input 
                                    type="number" 
                                    min="0"
                                    max={item.max}
                                    className="w-full border border-gray-300 rounded p-1 text-right"
                                    placeholder="Qtd"
                                    value={item.quantity || ''}
                                    onChange={(e) => {
                                       const val = parseInt(e.target.value);
                                       const newItems = itemsToEmpenhar.map(it => 
                                          it.code === item.code ? {...it, quantity: val > it.max ? it.max : val} : it
                                       );
                                       setItemsToEmpenhar(newItems);
                                    }}
                                  />
                               </div>
                            </div>
                         ))}
                      </div>
                   </div>
                )}
             </div>

             <div className="p-6 border-t bg-gray-50 flex justify-end gap-3 sticky bottom-0">
               <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded">Cancelar</button>
               <button 
                  onClick={handleSaveEmpenho}
                  disabled={!selectedAtaId || itemsToEmpenhar.every(i => !i.quantity)}
                  className="px-6 py-2 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 shadow-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
               >
                 <Save size={18} /> Confirmar Empenho
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
