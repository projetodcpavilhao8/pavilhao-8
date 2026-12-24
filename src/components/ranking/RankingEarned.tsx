import { useEffect } from "react";
import { Link } from "react-router-dom";
import { rememberReservation, useRanking, useRankingPosition } from "@/hooks/use-ranking";
import { aulas, rankingPhase } from "@/lib/ranking";

/** Bloco da tela de confirmação: quantas aulas entraram e a nova posição. */
const RankingEarned = ({ reservationId, count }: { reservationId: string; count: number }) => {
  const { data: ranking } = useRanking();
  const running = !!ranking && rankingPhase(ranking) === "running";
  const { data: position } = useRankingPosition(reservationId, running);
  useEffect(() => rememberReservation(reservationId), [reservationId]);

  if (!running || !position?.pos) return null;
  return (
    <div className="rounded-2xl border-2 border-primary bg-black p-5 text-center">
      <p className="text-5xl font-black italic tracking-tighter text-primary">+{count}</p>
      <p className="mt-1 font-bold uppercase">{count === 1 ? "aula no ranking" : "aulas no ranking"}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Você está em <strong className="text-foreground">{position.pos}º</strong> com {aulas(position.points)}.
        {position.missing && position.ahead_name && <> {position.missing === 1 ? "Falta" : "Faltam"} {position.missing} para passar {position.ahead_name}</>}
      </p>
      <Link to="/ranking" className="mt-4 flex min-h-12 items-center justify-center rounded-full bg-gradient-primary font-bold text-primary-foreground">Ver ranking</Link>
    </div>
  );
};

export default RankingEarned;
