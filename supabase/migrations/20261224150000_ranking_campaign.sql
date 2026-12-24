-- ============================================================================
-- Campanha de ranking: quem tiver mais aulas PAGAS no período ganha o prêmio.
-- ----------------------------------------------------------------------------
-- Regra: 1 aula com pagamento efetivado = 1 ponto. O ranking é sempre CALCULADO
-- a partir de reservations + payments; não existe contador para dessincronizar.
--   * reserva pendente, expirada ou cancelada  -> não pontua
--   * pagamento estornado (payments.refunded_at) -> deixa de pontuar
--   * vale a data do PAGAMENTO (paid_at), não a data da aula
--   * empate: na frente quem chegou primeiro àquele número de aulas
-- A campanha nasce DESLIGADA (active = false): nada aparece no site até ligar.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ranking_campaigns (
  id         TEXT PRIMARY KEY,
  prize      TEXT NOT NULL,
  starts_at  TIMESTAMPTZ NOT NULL,          -- inclusive
  ends_at    TIMESTAMPTZ NOT NULL,          -- exclusivo
  active     BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ranking_campaigns_period_check CHECK (ends_at > starts_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS ranking_campaigns_one_active
  ON public.ranking_campaigns (active) WHERE active;

ALTER TABLE public.ranking_campaigns ENABLE ROW LEVEL SECURITY;
-- Sem policies: só service_role (edge functions) acessa a tabela diretamente.
REVOKE ALL ON public.ranking_campaigns FROM anon, authenticated;
GRANT ALL ON public.ranking_campaigns TO service_role;

INSERT INTO public.ranking_campaigns (id, prize, starts_at, ends_at, active)
VALUES ('smartwatch-2027', 'smartwatch', '2027-01-01T00:00:00-03:00', '2027-04-01T00:00:00-03:00', false)
ON CONFLICT (id) DO NOTHING;

-- Estorno: gravado pelo webhook. Não mexe na reserva nem na vaga.
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ;

-- ===== Classificação completa (uso interno) =====
CREATE OR REPLACE FUNCTION public.ranking_standings(p_campaign_id text)
RETURNS TABLE(pos integer, person text, name text, phone text, points integer,
              manual_points integer, last_point_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH pts AS (
    SELECT lower(trim(u.email)) AS person, u.name, u.phone, u.created_at AS user_created,
           p.paid_at, p.transaction_id LIKE 'MANUAL-%' AS manual
    FROM ranking_campaigns c
    JOIN payments p ON p.status = 'paid' AND p.refunded_at IS NULL
                   AND p.paid_at >= c.starts_at AND p.paid_at < c.ends_at
    JOIN reservations r ON r.payment_id = p.id AND r.status = 'confirmed'
    JOIN users u ON u.id = r.user_id
    WHERE c.id = p_campaign_id
  ), agg AS (
    SELECT pts.person,
           (array_agg(pts.name  ORDER BY pts.paid_at DESC, pts.user_created DESC))[1] AS name,
           (array_agg(pts.phone ORDER BY pts.paid_at DESC, pts.user_created DESC))[1] AS phone,
           count(*)::int AS points,
           (count(*) FILTER (WHERE pts.manual))::int AS manual_points,
           max(pts.paid_at) AS last_point_at
    FROM pts GROUP BY pts.person
  )
  SELECT (row_number() OVER (ORDER BY points DESC, last_point_at, person))::int,
         person, name, phone, points, manual_points, last_point_at
  FROM agg
  ORDER BY 1;
$function$;

-- "maria da silva" -> "Maria S."
CREATE OR REPLACE FUNCTION public.ranking_public_name(p_name text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  SELECT initcap(left(w[1], 20)) ||
         CASE WHEN cardinality(w) > 1 THEN ' ' || upper(left(w[cardinality(w)], 1)) || '.' ELSE '' END
  FROM (SELECT regexp_split_to_array(trim(COALESCE(p_name, '')), '\s+') AS w) s;
$function$;

-- ===== Ranking público: sem e-mail, telefone ou qualquer id =====
CREATE OR REPLACE FUNCTION public.get_ranking()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'prize', c.prize, 'starts_at', c.starts_at, 'ends_at', c.ends_at,
    'leaders', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('pos', s.pos, 'name', ranking_public_name(s.name), 'points', s.points)
                       ORDER BY s.pos)
      FROM ranking_standings(c.id) s WHERE s.pos <= 10), '[]'::jsonb))
  FROM ranking_campaigns c WHERE c.active;
$function$;

-- ===== Minha posição: identificada pelo id (secreto) de uma reserva da pessoa =====
CREATE OR REPLACE FUNCTION public.get_ranking_position(p_reservation_id uuid)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH c AS (SELECT * FROM ranking_campaigns WHERE active),
  me AS (
    SELECT lower(trim(u.email)) AS person
    FROM reservations r JOIN users u ON u.id = r.user_id
    WHERE r.id = p_reservation_id
  ),
  st AS MATERIALIZED (SELECT s.* FROM c, ranking_standings(c.id) s),
  mine AS (SELECT st.* FROM st JOIN me USING (person)),
  ahead AS (
    SELECT st.* FROM st
    WHERE st.pos = COALESCE((SELECT pos FROM mine) - 1, (SELECT max(pos) FROM st))
  )
  SELECT jsonb_build_object(
    'pos', (SELECT pos FROM mine),
    'points', COALESCE((SELECT points FROM mine), 0),
    'pending', (
      SELECT count(*) FROM reservations r JOIN users u ON u.id = r.user_id
      WHERE lower(trim(u.email)) = me.person AND r.status = 'pending' AND r.expires_at > now()),
    'ahead_name', (SELECT ranking_public_name(name) FROM ahead),
    -- Empate mantém na frente quem chegou primeiro, então passar exige 1 a mais.
    'missing', (SELECT a.points - COALESCE((SELECT points FROM mine), 0) + 1 FROM ahead a))
  FROM c, me;
$function$;

REVOKE ALL ON FUNCTION public.ranking_standings(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ranking_public_name(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_ranking() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_ranking_position(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ranking_standings(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_ranking() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_ranking_position(uuid) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
