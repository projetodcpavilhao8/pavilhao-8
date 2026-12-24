import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface RankingLeader {
  pos: number;
  name: string;
  points: number;
}

export interface Ranking {
  prize: string;
  starts_at: string;
  /** Exclusivo */
  ends_at: string;
  leaders: RankingLeader[];
}

export interface RankingPosition {
  pos: number | null;
  points: number;
  /** Aulas reservadas aguardando pagamento (ainda não pontuam) */
  pending: number;
  ahead_name: string | null;
  missing: number | null;
}

const CACHE_KEY = "p8:ranking";
const RESERVATION_KEY = "p8:minha-reserva";

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* navegação privada: segue sem lembrar */
  }
};

/** Guarda neste aparelho uma reserva da pessoa, para mostrar a posição dela. */
export const rememberReservation = (id: string) => write(RESERVATION_KEY, id);
export const forgetReservation = () => {
  try {
    localStorage.removeItem(RESERVATION_KEY);
  } catch {
    /* idem */
  }
};
export const getRememberedReservation = () => read(RESERVATION_KEY);

/** Campanha ligada + top 10, ou null quando está desligada. */
export function useRanking() {
  return useQuery({
    queryKey: ["ranking"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_ranking");
      if (error) throw error;
      const ranking = (data ?? null) as unknown as Ranking | null;
      write(CACHE_KEY, JSON.stringify(ranking));
      return ranking;
    },
    // Última resposta conhecida: evita trocar a abertura na frente de quem volta.
    placeholderData: () => {
      try {
        return (JSON.parse(read(CACHE_KEY) || "null") as Ranking | null) ?? undefined;
      } catch {
        return undefined;
      }
    },
    refetchInterval: 60_000,
    retry: 1,
  });
}

export function useRankingPosition(reservationId: string | null, enabled = true) {
  return useQuery({
    queryKey: ["ranking-position", reservationId],
    enabled: enabled && !!reservationId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_ranking_position", { p_reservation_id: reservationId! });
      if (error) throw error;
      return (data ?? null) as unknown as RankingPosition | null;
    },
    refetchInterval: 60_000,
    retry: 1,
  });
}
