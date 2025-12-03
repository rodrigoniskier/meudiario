import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Save, Search, Download, Upload, Plus, PenLine, Heart, CheckCircle, X, BookHeart } from 'lucide-react';
import { saveAs } from 'file-saver';

// --- COMPONENTES AUXILIARES ---

const Button = ({ onClick, children, variant = 'primary', className = '' }) => {
  const baseStyle = "flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 font-sans text-sm font-bold tracking-wide active:scale-95 cursor-pointer";
  
  const variants = {
    primary: "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.6)] hover:brightness-110 border border-cyan-500/30",
    secondary: "bg-slate-800 text-slate-300 border border-slate-600 hover:bg-slate-700 hover:text-white hover:border-slate-500",
    outline: "border border-slate-600 text-cyan-400 hover:bg-cyan-950/30 hover:border-cyan-500 hover:shadow-[0_0_10px_rgba(6,182,212,0.2)]",
    ghost: "text-slate-400 hover:text-white hover:bg-white/5"
  };
  return (
    <button onClick={onClick} className={`${baseStyle} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

const EntryCard = ({ entry, onEdit }) => {
  const toggleAnswered = () => {
    db.entries.update(entry.id, { answered: !entry.answered });
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-xl border border-slate-700/50 mb-4 relative group hover:border-cyan-500/30 transition-all duration-300 hover:shadow-[0_0_20px_rgba(0,0,0,0.5)]">
      <div className="flex justify-between items-start mb-4 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.8)]"></div>
          <span className="text-slate-400 text-xs font-mono uppercase tracking-widest">
            {format(parseISO(entry.date), "dd/MM/yyyy", { locale: ptBR })}
          </span>
        </div>
        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onEdit(entry)} title="Editar" className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer">
            <PenLine size={16} />
          </button>
        </div>
      </div>

      {entry.textBencaos && (
        <div className="mb-5">
          <h4 className="flex items-center gap-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 font-bold text-sm mb-2">
            <Heart size={14} className="text-pink-500" /> GRAÇAS_RECEBIDAS
          </h4>
          <p className="text-slate-300 leading-relaxed font-light">{entry.textBencaos}</p>
        </div>
      )}

      {entry.textPedidos && (
        <div className={`p-4 rounded-lg border ${entry.answered ? 'bg-emerald-950/20 border-emerald-500/30' : 'bg-slate-950/50 border-slate-800'}`}>
          <div className="flex justify-between items-start mb-2">
            <h4 className="text-slate-500 font-mono text-xs font-bold uppercase">SÚPLICAS</h4>
            <button 
              onClick={toggleAnswered}
              className={`cursor-pointer text-xs flex items-center gap-2 px-3 py-1 rounded-full border transition-all ${entry.answered ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'bg-slate-800 border-slate-600 text-slate-500 hover:border-slate-400 hover:text-slate-300'}`}
            >
              {entry.answered ? <CheckCircle size={12}/> : <div className="w-3 h-3 rounded-full border border-slate-500"></div>}
              {entry.answered ? 'ALCANÇADA' : 'EM ORAÇÃO'}
            </button>
          </div>
          <p className="text-slate-400 whitespace-pre-wrap text-sm">{entry.textPedidos}</p>
        </div>
      )}
    </div>
  );
};

// --- APLICAÇÃO PRINCIPAL ---

export default function App() {
  const [view, setView] = useState('list');
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({ date: new Date().toISOString().split('T')[0], bencaos: '', pedidos: '' });

  const entries = useLiveQuery(
    () => db.entries.orderBy('date').reverse().toArray()
  );

  const filteredEntries = entries?.filter(entry => {
    const term = searchTerm.toLowerCase();
    return (
      entry.textBencaos?.toLowerCase().includes(term) ||
      entry.textPedidos?.toLowerCase().includes(term)
    );
  });

  const handleSave = async () => {
    if (!formData.bencaos && !formData.pedidos) return alert("Erro: O diário não pode estar vazio.");
    
    try {
      const payload = {
        date: formData.date,
        textBencaos: formData.bencaos,
        textPedidos: formData.pedidos
      };

      if (editingId) {
        await db.entries.update(editingId, payload);
      } else {
        await db.entries.add({ ...payload, answered: false, createdAt: new Date() });
      }
      setView('list');
      setEditingId(null);
      setFormData({ date: new Date().toISOString().split('T')[0], bencaos: '', pedidos: '' });
    } catch (error) {
      console.error("System Error:", error);
    }
  };

  const startEdit = (entry) => {
    setEditingId(entry.id);
    setFormData({ date: entry.date, bencaos: entry.textBencaos, pedidos: entry.textPedidos });
    setView('form');
  };

  const exportData = async () => {
    const allData = await db.entries.toArray();
    const blob = new Blob([JSON.stringify(allData, null, 2)], { type: "application/json;charset=utf-8" });
    saveAs(blob, `diario-rodrigo-backup-${new Date().toISOString().split('T')[0]}.json`);
  };

  const importData = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result);
        await db.entries.bulkPut(data);
        alert("Sistema: Memórias importadas com sucesso.");
      } catch (err) {
        alert("Erro Crítico: Arquivo de backup inválido.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen pb-20 max-w-2xl mx-auto px-4 sm:px-6 bg-slate-950 text-slate-200">
      
      {/* Cabeçalho Personalizado */}
      <header className="py-8 flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-800 mb-8 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600 flex items-center gap-3">
            <BookHeart size={32} className="text-cyan-400 fill-cyan-400/20" />
            DIÁRIO DE GRAÇAS
          </h1>
          <p className="text-slate-500 text-xs font-mono mt-1 tracking-[0.2em] ml-1">RODRIGO NISKIER // v1.2</p>
        </div>
        <div className="flex gap-2">
          {view === 'list' && (
             <Button onClick={() => { setEditingId(null); setView('form'); }} variant="primary">
               <Plus size={18} /> <span className="hidden sm:inline">NOVA GRAÇA</span>
             </Button>
          )}
        </div>
      </header>

      {/* Visão: LISTA */}
      {view === 'list' && (
        <>
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="relative flex-grow group">
              <Search className="absolute left-3 top-2.5 text-slate-500 group-focus-within:text-cyan-400 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Pesquisar memórias..." 
                className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-slate-300 placeholder-slate-600 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex gap-2">
              <Button onClick={exportData} variant="outline" className="text-xs">
                <Download size={16} /> BACKUP
              </Button>
              <label className="cursor-pointer">
                <input type="file" onChange={importData} className="hidden" accept=".json" />
                <div className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 font-sans text-xs font-bold border border-slate-600 text-slate-400 hover:bg-slate-800 hover:text-white hover:border-slate-500 cursor-pointer">
                  <Upload size={16} /> IMPORTAR
                </div>
              </label>
            </div>
          </div>

          <div className="space-y-6">
            {!filteredEntries ? (
              <p className="text-center text-slate-600 font-mono animate-pulse">ACESSANDO BANCO DE DADOS...</p>
            ) : filteredEntries.length === 0 ? (
              <div className="text-center py-20 border border-dashed border-slate-800 rounded-xl">
                <BookHeart size={48} className="mx-auto text-slate-800 mb-4" />
                <p className="text-slate-500">Diário vazio.</p>
                <p className="text-xs text-slate-600 mt-2">Comece a registrar o que Deus tem feito.</p>
              </div>
            ) : (
              filteredEntries.map(entry => (
                <EntryCard key={entry.id} entry={entry} onEdit={startEdit} />
              ))
            )}
          </div>
        </>
      )}

      {/* Visão: FORMULÁRIO */}
      {view === 'form' && (
        <div className="bg-slate-900 p-6 sm:p-8 rounded-xl border border-slate-700 shadow-[0_0_50px_rgba(0,0,0,0.5)] mt-4">
          <div className="flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
            <h2 className="text-xl font-bold text-slate-200 tracking-tight">
              {editingId ? 'EDITAR MEMÓRIA' : 'REGISTRAR GRAÇA'}
            </h2>
            <button onClick={() => setView('list')} className="text-slate-500 hover:text-red-400 transition-colors cursor-pointer">
              <X size={24} />
            </button>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-cyan-500 uppercase mb-2 tracking-wider">Data</label>
              <input 
                type="date" 
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
                className="w-full p-3 bg-slate-950 border border-slate-700 rounded text-slate-300 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-pink-500 uppercase mb-2 flex items-center gap-2 tracking-wider">
                <Heart size={14} /> Graças e Bençãos
              </label>
              <textarea 
                rows={4}
                placeholder="Descreva a benção de hoje..."
                className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-300 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 resize-none placeholder-slate-700"
                value={formData.bencaos}
                onChange={(e) => setFormData({...formData, bencaos: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-500 uppercase mb-2 tracking-wider">Pedidos e Súplicas</label>
              <textarea 
                rows={4}
                placeholder="Seus motivos de oração..."
                className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-300 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none placeholder-slate-700"
                value={formData.pedidos}
                onChange={(e) => setFormData({...formData, pedidos: e.target.value})}
              />
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-slate-800">
              <Button onClick={() => setView('list')} variant="ghost">CANCELAR</Button>
              <Button onClick={handleSave} variant="primary">
                <Save size={18} /> SALVAR NO DIÁRIO
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}