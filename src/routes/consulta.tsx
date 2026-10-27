import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, Phone, MapPin, Landmark } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/consulta")({
  head: () => ({
    meta: [
      { title: "Catálogo Público de Telefones e Ramais — Prefeitura Municipal" },
      { name: "description", content: "Encontre telefones e ramais dos setores e serviços da Prefeitura Municipal." },
      { property: "og:title", content: "Catálogo Público de Telefones e Ramais" },
      { property: "og:description", content: "Encontre telefones e ramais dos setores e serviços da Prefeitura Municipal." },
    ],
  }),
  component: Consulta,
});

const secretarias = ["Todas", "Saúde", "Educação", "Administração", "Fazenda", "Obras", "Assistência Social"];
const contatos = [
  { setor: "UBS Centro · Recepção", sec: "Saúde", tel: "(11) 3456-2041", end: "Rua XV de Novembro, 210 · Centro" },
  { setor: "Vigilância Sanitária", sec: "Saúde", tel: "(11) 3456-2210", end: "Av. Brasil, 1500 · Vila Nova" },
  { setor: "Matrículas Escolares", sec: "Educação", tel: "(11) 3456-3100", end: "Praça da Matriz, 45 · Centro" },
  { setor: "Protocolo Geral", sec: "Administração", tel: "(11) 3456-4201", end: "Paço Municipal · Térreo" },
  { setor: "Recursos Humanos", sec: "Administração", tel: "(11) 3456-4200", end: "Paço Municipal · 2º andar" },
  { setor: "IPTU e Tributação", sec: "Fazenda", tel: "(11) 3456-1502", end: "Paço Municipal · 1º andar" },
  { setor: "Tapa-buraco e Manutenção", sec: "Obras", tel: "(11) 3456-5000", end: "Rua das Indústrias, 900" },
  { setor: "CRAS Jardim", sec: "Assistência Social", tel: "(11) 3456-6120", end: "Rua das Flores, 77 · Jd. Primavera" },
];

function Consulta() {
  const [q, setQ] = useState("");
  const [sec, setSec] = useState("Todas");
  const list = useMemo(
    () => contatos.filter((c) => (sec === "Todas" || c.sec === sec) && `${c.setor} ${c.sec} ${c.tel}`.toLowerCase().includes(q.toLowerCase())),
    [q, sec],
  );
  return (
    <div className="min-h-screen">
      <header className="bg-navy text-primary-foreground">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4">
          <Landmark className="h-7 w-7" />
          <div className="text-sm font-semibold uppercase tracking-wider">Prefeitura Municipal</div>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-6">
          <h1 className="text-3xl font-semibold sm:text-4xl">Catálogo Público de Telefones e Ramais</h1>
          <p className="mt-2 opacity-80">Encontre rapidamente o contato do setor ou serviço que você procura.</p>
        </div>
      </header>
      <main className="mx-auto -mt-8 max-w-5xl px-4 pb-16">
        <div className="card-surface p-4 sm:p-6">
          <label htmlFor="busca" className="sr-only">Buscar</label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input id="busca" value={q} onChange={(e) => setQ(e.target.value)} className="field h-14 pl-12 text-base" placeholder="Digite o nome do setor, serviço ou número do ramal..." />
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar por secretaria">
            {secretarias.map((s) => (
              <button key={s} onClick={() => setSec(s)} aria-pressed={sec === s}
                className={cn("rounded-full border px-4 py-1.5 text-sm font-medium transition-colors", sec === s ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {list.map((c) => (
            <article key={c.setor} className="card-surface p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-primary">{c.sec}</div>
              <h2 className="mt-1 text-lg font-semibold text-navy">{c.setor}</h2>
              <a href={`tel:${c.tel.replace(/\D/g, "")}`} className="mt-3 flex items-center gap-2 font-mono text-lg font-medium text-foreground hover:text-primary">
                <Phone className="h-4 w-4" /> {c.tel}
              </a>
              <div className="mt-2 flex items-start gap-2 text-sm text-muted-foreground"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {c.end}</div>
            </article>
          ))}
          {list.length === 0 && <p className="col-span-full py-10 text-center text-muted-foreground">Nenhum contato encontrado.</p>}
        </div>
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">Prefeitura Municipal · Transparência Pública</footer>
    </div>
  );
}
