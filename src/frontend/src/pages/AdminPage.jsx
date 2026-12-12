import { useState } from 'react';
import { ShieldCheck, Users, BookOpen } from 'lucide-react';

import AdminUsuarios from '../components/AdminUsuarios';
import AdminRegras from '../components/AdminRegras';

const ABAS = [
    { id: 'usuarios', rotulo: 'Usuários', Icone: Users },
    { id: 'regras', rotulo: 'Regras e avisos', Icone: BookOpen }
];

export default function AdminPage() {
    const [aba, setAba] = useState('usuarios');

    return (
        <div className="space-y-5">

            <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
                <h1 className="text-xl font-extrabold flex items-center gap-2">
                    <ShieldCheck size={22} />
                    Painel administrativo
                </h1>

                <p className="text-sm text-emerald-100 mt-1">
                    Gerencie o acesso das contas e publique as regras
                    e orientações da Cantina.
                </p>
            </div>

            <div
                role="tablist"
                aria-label="Seções do painel administrativo"
                className="grid grid-cols-2 gap-2"
            >
                {ABAS.map(({ id, rotulo, Icone }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={aba === id}
                        onClick={() => setAba(id)}
                        className={`py-2.5 px-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition ${aba === id
                            ? 'bg-[#1B6B38] text-white'
                            : 'bg-white text-[#4A5550] border border-[#D5DDD8] hover:bg-[#F4F6F5]'
                            }`}
                    >
                        <Icone size={16} />
                        {rotulo}
                    </button>
                ))}
            </div>

            <div role="tabpanel">
                {aba === 'usuarios' ? <AdminUsuarios /> : <AdminRegras />}
            </div>
        </div>
    );
}
