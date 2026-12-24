import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { rememberReservation, type RankingPosition } from "@/hooks/use-ranking";
import { aulas, type RankingPhase } from "@/lib/ranking";

interface MyPositionProps {
  position: RankingPosition | null | undefined;
  phase: RankingPhase;
  onFound: (reservationId: string) => void;
  onForget: () => void;
  onScheduleClick: () => void;
}

/** Quem é a pessoa: reaproveita a consulta de reservas por e-mail ou telefone. */
const FindMe = ({ onFound }: Pick<MyPositionProps, "onFound">) => {
  const [identifier, setIdentifier] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("consult-reservations", {
      body: { identifier: identifier.trim() },
    });
    setLoading(false);
    const id = data?.reservations?.[0]?.id as string | undefined;
    if (error) return void toast.error("Não consegui buscar agora. Tente de novo.");
    if (!id) return void toast.error("Nenhuma reserva encontrada com esse e-mail ou telefone.");
    rememberReservation(id);
    onFound(id);
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <h2 className="text-2xl font-black uppercase italic tracking-tight">Qual é a sua <span className="text-primary">posição?</span></h2>
      <Label htmlFor="ranking-id" className="block text-muted-foreground">Use o e-mail ou telefone da reserva</Label>
      <Input id="ranking-id" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="E-mail ou telefone" className="h-12 border-border bg-secondary" required minLength={3} />
      <Button type="submit" disabled={loading} className="h-12 w-full rounded-full bg-gradient-primary font-bold text-primary-foreground">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ver minha posição"}
      </Button>
    </form>
  );
};

const MyPosition = ({ position, phase, onFound, onForget, onScheduleClick }: MyPositionProps) => (
  <div className="rounded-2xl border-2 border-primary bg-card p-6">
    {!position ? (
      <FindMe onFound={onFound} />
    ) : (
      <div className="space-y-4">
        <p className="text-sm font-extrabold uppercase text-primary">
          {position.pos ? `Você está em ${position.pos}º com ${aulas(position.points)}` : "Você ainda não pontuou"}
        </p>
        {phase !== "ended" && (position.pos === 1 ? (
          <p className="text-4xl font-black uppercase italic leading-none tracking-tighter">Você está <span className="text-primary">na frente.</span></p>
        ) : position.missing && position.ahead_name ? (
          <div>
            <p className="text-4xl font-black uppercase italic leading-none tracking-tighter">
              {position.missing === 1 ? "Falta" : "Faltam"} <span className="text-primary">{aulas(position.missing)}</span>
            </p>
            <p className="mt-2 text-muted-foreground">para passar <strong className="text-foreground">{position.ahead_name}</strong></p>
          </div>
        ) : (
          <p className="text-muted-foreground">Sua primeira aula paga já coloca você no ranking.</p>
        ))}
        {position.pending > 0 && (
          <p className="rounded-xl bg-secondary p-3 text-sm text-muted-foreground">
            {aulas(position.pending)} aguardando pagamento. {position.pending === 1 ? "Entra" : "Entram"} no ranking assim que o pagamento for confirmado.
          </p>
        )}
        {phase !== "ended" && (
          <Button onClick={onScheduleClick} className="h-14 w-full rounded-full bg-gradient-primary text-base font-black uppercase text-primary-foreground">
            {position.pos === 1 ? "Abrir vantagem" : "Buscar agora"}
          </Button>
        )}
        <button onClick={onForget} className="min-h-11 w-full text-sm text-muted-foreground underline-offset-4 hover:underline">Não é você? Trocar</button>
      </div>
    )}
  </div>
);

export default MyPosition;
