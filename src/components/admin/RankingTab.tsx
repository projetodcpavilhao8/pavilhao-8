import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatDateTimeBR, todayInBrasilia } from "@/lib/date";
import { adminCall } from "./api";
import { errorMessage } from "./types";

interface Standing {
  pos: number;
  person: string;
  name: string;
  phone: string | null;
  points: number;
  manual_points: number;
  last_point_at: string;
}
interface RankingData {
  campaign: { id: string; prize: string; starts_at: string; ends_at: string; active: boolean };
  standings: Standing[];
}

const startOfDay = (d: string) => Date.parse(`${d}T00:00:00-03:00`);

const RankingTab = ({ active }: { active: boolean }) => {
  const [data, setData] = useState<RankingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [on, setOn] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminCall<{ data: RankingData | null }>("get_ranking");
      setData(data);
      if (data) {
        setOn(data.campaign.active);
        setFrom(todayInBrasilia(new Date(data.campaign.starts_at)));
        // ends_at é exclusivo: o último dia válido é o anterior.
        setTo(todayInBrasilia(new Date(Date.parse(data.campaign.ends_at) - 1)));
      }
    } catch (e) {
      toast.error(`Erro ao carregar ranking: ${errorMessage(e)}`);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (active) load();
  }, [active, load]);

  const save = async () => {
    if (!data || !from || !to) return;
    try {
      await adminCall("update_ranking", {
        id: data.campaign.id,
        active: on,
        starts_at: new Date(startOfDay(from)).toISOString(),
        ends_at: new Date(startOfDay(to) + 86_400_000).toISOString(),
      });
      toast.success(on ? "Ranking ligado no site" : "Ranking desligado");
      load();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (!data) return loading ? <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-primary" /> : <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma campanha cadastrada.</p>;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl border border-border bg-secondary/40 p-4 sm:grid-cols-[auto_1fr_1fr_auto] sm:items-end">
        <div className="flex min-h-10 items-center gap-2">
          <Switch id="rk-on" checked={on} onCheckedChange={setOn} />
          <Label htmlFor="rk-on">{on ? "Aparecendo no site" : "Desligado no site"}</Label>
        </div>
        <div><Label htmlFor="rk-from">Primeiro dia</Label><Input id="rk-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1" /></div>
        <div><Label htmlFor="rk-to">Último dia</Label><Input id="rk-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1" /></div>
        <Button onClick={save}>Salvar</Button>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{data.standings.length} participantes. Só aulas com pagamento confirmado.</p>
        <Button variant="ghost" size="sm" onClick={load} disabled={loading}><RefreshCw className={`mr-1 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Atualizar</Button>
      </div>

      <ul className="space-y-2">
        {data.standings.map((s) => (
          <li key={s.person} className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
            <span className="w-9 shrink-0 text-lg font-black italic text-primary">{s.pos}º</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{s.name}</p>
              <p className="truncate text-xs text-muted-foreground">{s.phone || "sem telefone"} · {s.person}</p>
              <p className="text-xs text-muted-foreground">
                Último ponto: {formatDateTimeBR(s.last_point_at)}{s.manual_points > 0 && ` · ${s.manual_points} lançada(s) no painel`}
              </p>
            </div>
            <span className="text-xl font-black tabular-nums">{s.points}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RankingTab;
