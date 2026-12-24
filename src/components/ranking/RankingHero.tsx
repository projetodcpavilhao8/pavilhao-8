import { Link } from "react-router-dom";
import desktopImg from "@/assets/ranking-relogio-desktop.webp";
import mobileImg from "@/assets/ranking-relogio-mobile.webp";
import type { Ranking } from "@/hooks/use-ranking";
import { aulas, rankingDaysLeft, rankingPeriod, rankingPhase } from "@/lib/ranking";

interface RankingHeroProps {
  ranking: Ranking;
  onScheduleClick: () => void;
}

/** Texto dentro do visor. As medidas são relativas à imagem, então acompanham qualquer tela. */
const WatchFace = ({ value, label, className }: { value: string; label: string; className: string }) => (
  <div className={`absolute -translate-x-1/2 text-center leading-none ${className}`}>
    <p className="text-[1em] font-black tracking-tighter text-white">{value}</p>
    <p className="mt-[0.6em] text-[0.21em] font-extrabold uppercase text-primary whitespace-nowrap">{label}</p>
  </div>
);

const RankingHero = ({ ranking, onScheduleClick }: RankingHeroProps) => {
  const phase = rankingPhase(ranking);
  const days = rankingDaysLeft(ranking);
  const value = phase === "ended" ? "FIM" : phase === "before" ? `${days}d` : String(days);
  const label = phase === "ended" ? "da disputa" : phase === "before" ? "pra começar" : days === 1 ? "dia" : "dias";
  const top3 = ranking.leaders.slice(0, 3);

  return (
    <section className="relative flex min-h-[100svh] flex-col overflow-hidden bg-black">
      {/* Celular e tablet */}
      <div className="absolute left-1/2 top-10 aspect-[9/16] w-[min(100vw,50svh)] -translate-x-1/2 wide:hidden [container-type:inline-size]">
        <img src={mobileImg} alt={`Prêmio: ${ranking.prize}`} className="h-full w-full object-cover" loading="eager" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#000,transparent_12%,transparent_88%,#000),linear-gradient(#0000_45%,#000_74%)]" />
        <WatchFace value={value} label={label} className="left-[49.5%] top-[17.3%] text-[18cqw]" />
      </div>
      {/* Computador */}
      <div className="absolute right-0 top-0 hidden aspect-[16/9] w-[max(100vw,177.8svh)] wide:block [container-type:inline-size]">
        <img src={desktopImg} alt="" className="h-full w-full object-cover" loading="eager" />
        <WatchFace value={value} label={label} className="left-[75.2%] top-[19%] text-[9.4cqw]" />
      </div>

      <div className="container relative z-10 mx-auto flex flex-1 flex-col justify-end px-5 pb-8 pt-[min(98vw,48svh)] wide:justify-center wide:px-8 wide:pb-6 wide:pt-20">
        <h1 className="text-[clamp(2.4rem,min(12.5vw,7.6svh),4.5rem)] font-black uppercase italic leading-[1.02] tracking-tighter text-white [text-shadow:0_2px_18px_#000] wide:text-[clamp(2.4rem,min(7.4vw,14svh),7.5rem)]">
          {phase === "ended" ? (
            <>A disputa<br /><span className="text-primary">acabou.</span></>
          ) : (
            <>Pedale<br />até <span className="text-primary">ele</span><br />ser seu.</>
          )}
        </h1>
        <p className="mt-4 max-w-md text-base leading-snug text-white/90 wide:text-[clamp(1rem,2.6svh,1.25rem)]">
          {phase === "ended"
            ? "Confira a classificação final."
            : <>Cada aula paga vale 1 ponto. Quem tiver mais aulas de {rankingPeriod(ranking)} leva o {ranking.prize}.</>}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {phase !== "ended" && (
            <button
              onClick={onScheduleClick}
              className="min-h-14 rounded-full bg-gradient-primary px-10 text-base font-black uppercase text-primary-foreground shadow-glow transition-transform hover:scale-[1.03] animate-pulse-glow"
            >
              Entrar na disputa
            </button>
          )}
          <Link
            to="/ranking"
            className="flex min-h-12 items-center justify-center rounded-full border border-white/25 bg-black/40 px-8 font-semibold text-white transition-colors hover:border-primary"
          >
            Ver ranking
          </Link>
        </div>
      </div>

      {top3.length > 0 && (
        <Link to="/ranking" className="relative z-10 border-t-2 border-primary bg-black/85">
          <div className="container mx-auto flex flex-col gap-2 px-5 py-4 text-sm wide:flex-row wide:items-center wide:gap-12 wide:px-8 wide:text-base">
            <span className="font-extrabold uppercase text-primary">{phase === "ended" ? "Resultado" : "Agora na frente"}</span>
            {top3.map((l) => (
              <span key={l.pos} className="flex justify-between gap-2 text-white">
                <strong>{l.pos}º {l.name}</strong>
                <span className="text-white/70">{aulas(l.points)}</span>
              </span>
            ))}
          </div>
        </Link>
      )}
    </section>
  );
};

export default RankingHero;
