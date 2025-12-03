import React, { useMemo, useEffect, useState } from 'react';
import { DataService } from '../services/dataService';
import { FileText, AlertCircle, Clock, CheckCircle, TrendingUp, DollarSign, Activity } from 'lucide-react';
import { Ata } from '../types';

interface StatusCardProps {
  color: string;
  icon: React.ReactNode;
  label: string;
  count: number;
  percentage: number;
  subText: string;
}

const StatusCard: React.FC<StatusCardProps> = ({ color, icon, label, count, percentage, subText }) => (
  <div className={`relative overflow-hidden rounded-lg shadow-md h-32 ${color} text-white transition-transform hover:-translate-y-1`}>
    <div className="flex h-full">
      <div className="w-20 flex items-center justify-center bg-black/10 backdrop-blur-sm">
        {icon}
      </div>
      <div className="flex-1 p-4 flex flex-col justify-between">
        <div>
          <h3 className="text-[10px] md:text-xs font-bold uppercase tracking-widest opacity-90">{label}</h3>
          <span className="text-3xl font-bold block mt-1">{count}</span>
        </div>
        <div className="relative pt-2">
          <div className="w-full bg-black/20 h-1.5 rounded-full absolute bottom-0 left-0 overflow-hidden">
             <div className="bg-white/90 h-full rounded-full" style={{ width: `${Math.min(percentage, 100)}%` }}></div>
          </div>
        </div>
      </div>
    </div>
    <div className="bg-black/20 px-4 py-1.5 text-[10px] md:text-xs font-medium flex justify-between items-center backdrop-blur-sm">
      <span>{percentage.toFixed(0)}% {subText}</span>
    </div>
  </div>
);

const FinancialCard: React.FC<{ title: string; value: number; color: string; icon: React.ReactNode }> = ({ title, value, color, icon }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
    <div className={`p-3 rounded-full ${color} text-white shadow-sm`}>
      {icon}
    </div>
    <div>
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{title}</p>
      <p className="text-2xl font-bold text-gray-800">
        {value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
      </p>
    </div>
  </div>
);

export const Dashboard: React.FC = () => {
  const [atas, setAtas] = useState<Ata[]>([]);
  const [financials, setFinancials] = useState({ totalAta: 0, totalEmpenhado: 0, totalExecutado: 0 });

  useEffect(() => {
    const updateData = () => {
      setAtas(DataService.getAtas());
      setFinancials(DataService.getTotalFinancials());
    };

    updateData();
    const unsubscribe = DataService.subscribe(updateData);
    return unsubscribe;
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const s = {
      total: atas.length,
      exp30: 0,
      exp30to60: 0,
      exp60to90: 0,
      exp90to180: 0,
      exp180plus: 0
    };

    atas.forEach(ata => {
      if (!ata.active) return;
      const validDate = new Date(ata.validityDate);
      const diffTime = validDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays <= 30) s.exp30++;
      else if (diffDays <= 60) s.exp30to60++;
      else if (diffDays <= 90) s.exp60to90++;
      else if (diffDays <= 180) s.exp90to180++;
      else s.exp180plus++;
    });

    return s;
  }, [atas]);

  const getPct = (val: number) => stats.total > 0 ? (val / stats.total) * 100 : 0;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Painel de Controle</h1>
          <p className="text-slate-500 text-sm">Monitoramento em tempo real de contratos e execuções</p>
        </div>
        <div className="flex gap-2">
            <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                Sistema Operacional
            </span>
        </div>
      </div>

      {/* Financial Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FinancialCard 
          title="Valor Total em Atas" 
          value={financials.totalAta} 
          color="bg-slate-700" 
          icon={<DollarSign size={24} />} 
        />
        <FinancialCard 
          title="Total Empenhado" 
          value={financials.totalEmpenhado} 
          color="bg-blue-600" 
          icon={<TrendingUp size={24} />} 
        />
         <FinancialCard 
          title="Executado (Liquidado)" 
          value={financials.totalExecutado} 
          color="bg-emerald-500" 
          icon={<Activity size={24} />} 
        />
      </div>

      {/* Validity Cards Grid */}
      <div>
        <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-4 border-l-4 border-blue-600 pl-2">Status de Vigência</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
          <StatusCard 
            color="bg-emerald-500"
            icon={<FileText size={28} />}
            label="TOTAL CONTRATOS"
            count={stats.total}
            percentage={100}
            subText="Ativos"
          />
          <StatusCard 
            color="bg-red-500"
            icon={<AlertCircle size={28} />}
            label="VENCEM (- 30 DIAS)"
            count={stats.exp30}
            percentage={getPct(stats.exp30)}
            subText="Crítico"
          />
          <StatusCard 
            color="bg-orange-500"
            icon={<Clock size={28} />}
            label="VENCEM (30 A 60 DIAS)"
            count={stats.exp30to60}
            percentage={getPct(stats.exp30to60)}
            subText="Atenção"
          />
           <StatusCard 
            color="bg-amber-400"
            icon={<Clock size={28} />}
            label="VENCEM (60 A 90 DIAS)"
            count={stats.exp60to90}
            percentage={getPct(stats.exp60to90)}
            subText="Alerta"
          />
          <StatusCard 
            color="bg-cyan-500"
            icon={<CheckCircle size={28} />}
            label="VENCEM (90 A 180 DIAS)"
            count={stats.exp90to180}
            percentage={getPct(stats.exp90to180)}
            subText="Moderado"
          />
          <StatusCard 
            color="bg-blue-600"
            icon={<CheckCircle size={28} />}
            label="VENCEM (+ 180 DIAS)"
            count={stats.exp180plus}
            percentage={getPct(stats.exp180plus)}
            subText="Seguro"
          />
        </div>
      </div>

      {/* Detailed Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50">
           <h2 className="font-semibold text-slate-800 flex items-center gap-2">
             <Clock size={18} className="text-slate-400"/>
             Próximos Vencimentos
           </h2>
           <button className="text-xs text-blue-600 font-medium hover:underline">Ver todos</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-white text-slate-500 uppercase text-xs tracking-wider border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 font-semibold">Nº Ata</th>
                <th className="px-6 py-4 font-semibold">Fornecedor</th>
                <th className="px-6 py-4 font-semibold">Vencimento</th>
                <th className="px-6 py-4 font-semibold text-center">Prazo</th>
                <th className="px-6 py-4 font-semibold text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {atas
                .filter(a => a.active)
                .sort((a, b) => new Date(a.validityDate).getTime() - new Date(b.validityDate).getTime())
                .slice(0, 5)
                .map(ata => {
                  const days = Math.ceil((new Date(ata.validityDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                  return (
                    <tr key={ata.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-900">{ata.number}</td>
                      <td className="px-6 py-4 text-slate-600 max-w-xs truncate" title={ata.supplier}>{ata.supplier}</td>
                      <td className="px-6 py-4 text-slate-600">
                        {new Date(ata.validityDate).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          days < 30 ? 'bg-red-100 text-red-800' :
                          days < 60 ? 'bg-orange-100 text-orange-800' :
                          'bg-emerald-100 text-emerald-800'
                        }`}>
                          {days} dias
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                         <button className="text-slate-400 hover:text-blue-600">Detalhes</button>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
