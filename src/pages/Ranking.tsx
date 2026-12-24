import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import ScheduleModal from "@/components/ScheduleModal";
import ConsultationModal from "@/components/ConsultationModal";
import DeveloperCredit from "@/components/DeveloperCredit";
import MyPosition from "@/components/ranking/MyPosition";
import trackImg from "@/assets/ranking-pista.webp";
import { forgetReservation, getRememberedReservation, useRanking, useRankingPosition } from "@/hooks/use-ranking";
import { rankingDaysLeft, rankingPeriod, rankingPhase } from "@/lib/ranking";

const Row = ({ pos, name, points, max, me }: { pos: number; name: string; points: number; max: number; me: boolean }) => (
  <li
    aria-current={me || undefined}
    className={`relative flex items-center overflow-hidden rounded-xl px-4 ${pos <= 3 ? "min-h-16 text-lg" : "min-h-12"} ${me ? "bg-primary/10 ring-2 ring-primary" : "bg-card"}`}
  >
    <span
      aria-hidden
      className={`absolute inset-y-0 left-0 bg-gradient-to-r from-primary/10 to-primary/40 ${points / max >= 0.6 ? "border-r-4 border-primary" : ""}`}
      style={{ width: `${Math.max(4, (points / max) * 82)}%` }}
    />
    <span className={`relative w-12 shrink-0 font-black italic ${pos <= 3 ? "text-2xl text-primary" : ""}`}>{pos}º</span>
    <span className="relative min-w-0 flex-1 truncate font-bold">{me && pos <= 10 ? `${name} (você)` : name}</span>
    <span className="relative pl-3 font-black tabular-nums">{points}<span className="sr-only"> aulas</span></span>
  </li>
);

const RankingPage = () => {
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [consultOpen, setConsultOpen] = useState(false);
  const [reservationId, setReservationId] = useState(getRememberedReservation);
  const { data: ranking, isPending, isError, refetch } = useRanking();
  const { data: position, refetch: refetchPosition } = useRankingPosition(reservationId, !!ranking);

  if (!ranking) {
    return (
      <main className="flex min-h-[100svh] flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        {isPending ? (
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Carregando" />
        ) : (
          <>
            <h1 className="text-2xl font-bold">{isError ? "Não consegui carregar o ranking." : "Nenhuma disputa acontecendo agora."}</h1>
            {isError && <button onClick={() => refetch()} className="min-h-11 font-semibold text-primary">Tentar de novo</button>}
            <Link to="/" className="min-h-11 text-muted-foreground underline">Voltar ao início</Link>
          </>
        )}
      </main>
    );
  }

  const phase = rankingPhase(ranking);
  const days = rankingDaysLeft(ranking);
  const max = ranking.leaders[0]?.points || 1;
  const outsideTop = position?.pos && position.pos > ranking.leaders.length;

  return (
    <div className="min-h-screen bg-background">
      <Navbar onScheduleClick={() => setScheduleOpen(true)} onConsultClick={() => setConsultOpen(true)} />

      <header className="relative mt-16 overflow-hidden">
        <img src={trackImg} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_0%]" />
        <div className="absolute inset-0 bg-[linear-gradient(#0d0d0d99,#0d0d0d33_35%,#0d0d0d_96%)]" />
        <div className="container relative mx-auto flex min-h-[max(50svh,20rem)] flex-col justify-end gap-4 px-5 pb-6 lg:min-h-[56svh] lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <h1 className="text-[clamp(2.6rem,min(12vw,15svh),5.5rem)] font-black uppercase italic leading-[1.02] tracking-tighter [text-shadow:0_2px_18px_#000]">
            {phase === "ended" ? <>Resultado<br /><span className="text-primary">final.</span></> : <>Quem está<br /><span className="text-primary">na frente.</span></>}
          </h1>
          {phase !== "ended" && (
            <p className="[text-shadow:0_2px_12px_#000] lg:text-right">
              <strong className="block text-3xl font-black uppercase italic tracking-tighter text-primary lg:text-6xl">{days} {days === 1 ? "dia" : "dias"}</strong>
              <span>{phase === "before" ? "para começar" : "para você virar o jogo"}</span>
            </p>
          )}
        </div>
      </header>

      <main className="container mx-auto grid gap-8 px-4 py-6 lg:grid-cols-[1.5fr_1fr] lg:items-start lg:px-8 lg:py-12">
        <div className="lg:order-2">
          <MyPosition
            position={reservationId ? position : null}
            phase={phase}
            onFound={setReservationId}
            onForget={() => {
              forgetReservation();
              setReservationId(null);
            }}
            onScheduleClick={() => setScheduleOpen(true)}
          />
        </div>

        <div>
          {ranking.leaders.length === 0 ? (
            <p className="rounded-2xl border border-border bg-card p-8 text-center text-lg">
              A pista está livre. <strong className="text-primary">A primeira aula paga larga na frente.</strong>
            </p>
          ) : (
            <ol className="space-y-2">
              {ranking.leaders.map((l) => <Row key={l.pos} {...l} max={max} me={position?.pos === l.pos} />)}
              {outsideTop && <Row pos={position.pos!} name="Sua posição atual" points={position.points} max={max} me />}
            </ol>
          )}

          <section className="mt-8 space-y-2 text-sm leading-relaxed text-muted-foreground">
            <h2 className="text-base font-bold text-foreground">Como funciona</h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>Cada aula de bike paga vale 1 ponto. O pacote de 10 vale 10.</li>
              <li>Os pontos entram quando o pagamento é confirmado. Reserva pendente não conta.</li>
              <li>Aula cancelada ou estornada sai do ranking.</li>
              <li>Empatou? Fica na frente quem chegou primeiro àquele número de aulas.</li>
              <li>Valem os pagamentos de {rankingPeriod(ranking)}. Use sempre o mesmo e-mail para somar tudo.</li>
            </ul>
          </section>
        </div>
      </main>

      <ScheduleModal open={scheduleOpen} onOpenChange={(v) => { setScheduleOpen(v); if (!v) { setReservationId(getRememberedReservation()); refetchPosition(); } }} />
      <ConsultationModal open={consultOpen} onOpenChange={setConsultOpen} />
      <DeveloperCredit inline />
    </div>
  );
};

export default RankingPage;
