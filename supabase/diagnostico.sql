begin;

create schema if not exists diagnostico_privado;
revoke all on schema diagnostico_privado from public, anon, authenticated;

create table if not exists diagnostico_privado.config (
  id boolean primary key default true check (id),
  secret_hash text not null check (secret_hash ~ '^[a-f0-9]{64}$')
);

create table if not exists diagnostico_privado.limites (
  chave text not null,
  janela bigint not null,
  tentativas integer not null,
  primary key (chave, janela)
);

alter table diagnostico_privado.config enable row level security;
alter table diagnostico_privado.limites enable row level security;

create or replace function public.registrar_lead_diagnostico(
  p_secret text, p_rate_key text, p_name text, p_company text,
  p_phone text, p_segment text, p_metadata jsonb
) returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  janela_atual bigint := floor(extract(epoch from now()) / 3600)::bigint;
  contagem integer;
begin
  if length(p_secret) is distinct from 64 or not exists (
    select 1 from diagnostico_privado.config
    where id and secret_hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
  ) then
    return 'denied';
  end if;

  if p_rate_key is null or p_rate_key !~ '^[a-f0-9]{64}$' or
     p_phone is null or p_phone !~ '^55[1-9][1-9]9[0-9]{8}$' or
     coalesce(length(p_name), 0) not between 2 and 120 or
     coalesce(length(p_company), 0) > 160 or
     coalesce(length(p_segment), 0) not between 1 and 100 or
     p_metadata is null or octet_length(p_metadata::text) > 7500 or
     (p_metadata #>> '{consentimento,contato_comercial}') is distinct from 'true'
  then
    return 'denied';
  end if;

  delete from diagnostico_privado.limites where janela < janela_atual - 24;
  insert into diagnostico_privado.limites as limites (chave, janela, tentativas)
    values (p_rate_key, janela_atual, 1)
    on conflict (chave, janela) do update set tentativas = limites.tentativas + 1
    returning tentativas into contagem;
  if contagem > 6 then
    return 'rate_limit';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('nuvix-diagnostico:' || p_phone, 0));

  if exists (
    select 1 from public.leads_comerciais
    where origem = 'Diagnóstico Empresarial'
      and contato_telefone = p_phone
      and created_at > now() - interval '24 hours'
  ) then
    return 'duplicate';
  end if;

  insert into public.leads_comerciais (
    nome, contato_nome, contato_telefone, origem, segmento, estagio, observacao
  ) values (
    coalesce(nullif(p_company, ''), p_name), p_name, p_phone,
    'Diagnóstico Empresarial', p_segment, 'novo',
    jsonb_pretty(p_metadata || jsonb_build_object('empresa_informada', nullif(p_company, '')))
  );
  return 'created';
end;
$$;

revoke all on function public.registrar_lead_diagnostico(text,text,text,text,text,text,jsonb)
  from public, anon, authenticated;
grant execute on function public.registrar_lead_diagnostico(text,text,text,text,text,text,jsonb)
  to anon;

commit;
